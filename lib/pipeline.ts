import { eq, and, sql } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { db } from '@/lib/db/client';
import { maps } from '@/lib/db/schema';
import { fetchRepo, parseRepoInput, resolveRepo } from '@/lib/repo/fetch';
import { buildStructure } from '@/lib/repo/graph';
import { computeLayout } from '@/lib/repo/layout';
import { LimitError } from '@/lib/repo/limits';
import { buildNarrationInput } from '@/lib/ai/build-input';
import { generateMapNarration } from '@/lib/ai/router';
import { renderMapSvg } from '@/lib/render/svg';

/* ============================================================================
   Inline pipeline: input string → rendered map row.

   Runs synchronously inside the POST handler. Caller awaits the final id.
   SSE / progress streaming is not in this slice; if it takes 5–15s, the POST
   takes 5–15s.

   Cache key: (repoUrl, commitSha). A row that's already 'rendered' for the
   resolved commit is returned without re-fetching, re-parsing, or calling
   the LLM. A 'pending' row is treated as stale and overwritten — pending
   only exists if a previous run crashed mid-pipeline (no concurrent runs in
   this slice).
   ============================================================================ */

export type RunResult =
  | { kind: 'rendered'; id: string; cached: boolean }
  | { kind: 'rejected'; reason: string; code?: string };

export async function runPipeline(rawInput: string): Promise<RunResult> {
  let parsed;
  try {
    parsed = parseRepoInput(rawInput);
  } catch (e) {
    return { kind: 'rejected', reason: (e as Error).message };
  }

  let resolved;
  try {
    resolved = await resolveRepo(parsed);
  } catch (e) {
    return { kind: 'rejected', reason: friendlyGithubError(e), code: 'github' };
  }

  const repoUrl = `https://github.com/${resolved.owner}/${resolved.repo}`;

  // Atomic claim against the (repoUrl, commitSha) unique index. The previous
  // select-then-insert pattern raced under concurrent POSTs for the same
  // repo: two readers would both see no row, both nanoid(), and the second
  // insert would throw on the unique index. onConflictDoNothing lets the
  // database arbitrate. If our insert wins, we own the pending row. If it
  // loses, we re-select to find out who won and either return the cached
  // result or join their pending run.
  const id = nanoid(12);
  const inserted = await db
    .insert(maps)
    .values({
      id,
      status: 'pending',
      repoUrl,
      repoOwner: resolved.owner,
      repoName: resolved.repo,
      commitSha: resolved.commitSha,
      defaultBranch: resolved.defaultBranch,
    })
    .onConflictDoNothing({ target: [maps.repoUrl, maps.commitSha] })
    .returning({ id: maps.id });

  let ownedId: string;
  if (inserted.length > 0) {
    ownedId = inserted[0]!.id;
  } else {
    const existing = await db
      .select()
      .from(maps)
      .where(and(eq(maps.repoUrl, repoUrl), eq(maps.commitSha, resolved.commitSha)))
      .limit(1);
    const row = existing[0];
    if (!row) {
      return { kind: 'rejected', reason: 'Concurrent write conflict; retry.' };
    }
    if (row.status === 'rendered') {
      await db
        .update(maps)
        .set({ hits: sql`${maps.hits} + 1` })
        .where(eq(maps.id, row.id));
      return { kind: 'rendered', id: row.id, cached: true };
    }
    // Existing pending/failed row: take it over (a previous run crashed mid-
    // pipeline) and rerun. Concurrent runs of the same repo at the same SHA
    // are not coordinated in this slice — they each re-render and overwrite.
    ownedId = row.id;
    await db
      .update(maps)
      .set({ status: 'pending', errorMessage: null })
      .where(eq(maps.id, ownedId));
  }
  const claimedId = ownedId;

  try {
    const fetched = await fetchRepo(parsed);
    const structure = buildStructure(fetched, repoUrl);
    const layout = computeLayout(structure);
    const narrationInput = buildNarrationInput(structure);
    const narrationResult = await generateMapNarration(narrationInput);
    const svg = renderMapSvg({
      layout,
      narration: narrationResult.narration,
      meta: {
        repoOwner: resolved.owner,
        repoName: resolved.repo,
        commitShortSha: resolved.commitSha.slice(0, 7),
        defaultBranch: resolved.defaultBranch,
      },
    });

    await db
      .update(maps)
      .set({
        status: 'rendered',
        structureJson: structure,
        layoutJson: layout,
        narrationJson: narrationResult.narration,
        svg,
        provider: narrationResult.provider,
        model: narrationResult.model,
        degraded: narrationResult.degraded,
        fileCount: structure.totals.fileCount,
        loc: structure.totals.loc,
        renderedAt: new Date(),
      })
      .where(eq(maps.id, claimedId));

    return { kind: 'rendered', id: claimedId, cached: false };
  } catch (e) {
    console.error('[pipeline] render failed', e);
    const reason = e instanceof LimitError ? e.message : e instanceof Error ? e.message : String(e);
    const code = e instanceof LimitError ? e.code : 'pipeline';
    await db
      .update(maps)
      .set({ status: 'failed', errorMessage: reason })
      .where(eq(maps.id, claimedId));
    return { kind: 'rejected', reason, code };
  }
}

function friendlyGithubError(e: unknown): string {
  const status = (e as { status?: number })?.status;
  if (status === 404) return 'Repository not found, or it is private.';
  if (status === 403) return 'GitHub rate limit hit. Try again in a few minutes.';
  return (e as Error).message ?? 'Could not reach GitHub.';
}
