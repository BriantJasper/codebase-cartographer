import { Octokit } from '@octokit/rest';
import pLimit from 'p-limit';
import { LIMITS, LimitError, SOURCE_EXT, COUNTABLE_EXT, extOf, shouldSkipPath } from './limits';
import type { FileNode, Language } from './schema';

/* ============================================================================
   GitHub fetching.

   Strategy:
   1. Resolve owner/repo + ref → concrete commit SHA (so cache key is stable).
   2. GET /git/trees/{sha}?recursive=1 — full tree in one call.
   3. Filter the tree (skip dirs, size guards, ext allowlist).
   4. Concurrent fetch of parsable file contents (8 in-flight).

   Auth: GITHUB_TOKEN required. Without it, unauth limit (60/hr) burns through
   on a single mid-sized repo. With auth: 5,000/hr.
   ============================================================================ */

const octokit = new Octokit({
  auth: process.env.GITHUB_TOKEN,
  userAgent: 'codebase-cartographer',
});

export type ResolvedRepo = {
  owner: string;
  repo: string;
  commitSha: string;
  defaultBranch: string;
  htmlUrl: string;
};

export type FetchedSource = {
  path: string;
  size: number;
  content: string;
};

export type FetchedRepo = {
  resolved: ResolvedRepo;
  files: FileNode[];           // every retained tree entry (parsed or not)
  sources: FetchedSource[];    // parsed-language files with bodies
  manifests: {
    packageJson?: Record<string, unknown>;
    requirementsTxt?: string;
    pyprojectToml?: string;
    tsconfigPaths?: Record<string, string[]>;
  };
};

/* ----------------------------------------------------------------------------
   Input parsing
   ---------------------------------------------------------------------------- */

export type ParsedRepoInput = { owner: string; repo: string; ref?: string };

// Capture the full ref after /tree|commit|blob/ — branch names can contain
// slashes (`release/v2`, `dependabot/npm/x`). Strip a trailing slash but not
// internal ones. We strip any trailing path component for `blob/<ref>/file`
// when resolving the ref later — for now keep the full tail.
const GITHUB_HOST_RE = /^(?:https?:\/\/)?(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:\/(?:tree|commit|blob)\/(.+?))?\/?$/i;
const SHORT_RE = /^([\w.-]+)\/([\w.-]+?)(?:@([^@]+))?$/;

export function parseRepoInput(raw: string): ParsedRepoInput {
  const trimmed = raw.trim();
  const ghMatch = trimmed.match(GITHUB_HOST_RE);
  if (ghMatch) {
    return {
      owner: ghMatch[1],
      repo: ghMatch[2],
      ref: ghMatch[3] ? decodeURIComponent(ghMatch[3]) : undefined,
    };
  }
  const short = trimmed.match(SHORT_RE);
  if (short) {
    return { owner: short[1], repo: short[2], ref: short[3] };
  }
  throw new Error(`Could not parse "${raw}" as a GitHub repo. Try owner/repo or a github.com URL.`);
}

/* ----------------------------------------------------------------------------
   Step 1: resolve to commit SHA
   ---------------------------------------------------------------------------- */

export async function resolveRepo(input: ParsedRepoInput): Promise<ResolvedRepo> {
  const repoMeta = await octokit.repos.get({ owner: input.owner, repo: input.repo });
  const ref = input.ref ?? repoMeta.data.default_branch;
  const commit = await octokit.repos.getCommit({
    owner: input.owner,
    repo: input.repo,
    ref,
  });
  return {
    owner: repoMeta.data.owner.login,
    repo: repoMeta.data.name,
    commitSha: commit.data.sha,
    defaultBranch: repoMeta.data.default_branch,
    htmlUrl: repoMeta.data.html_url,
  };
}

/* ----------------------------------------------------------------------------
   Step 2: fetch the full tree
   ---------------------------------------------------------------------------- */

type TreeEntry = { path: string; type: string; size?: number; sha: string };

async function fetchTree(resolved: ResolvedRepo): Promise<TreeEntry[]> {
  const res = await octokit.git.getTree({
    owner: resolved.owner,
    repo: resolved.repo,
    tree_sha: resolved.commitSha,
    recursive: 'true',
  });
  if (res.data.truncated) {
    throw new LimitError(
      'truncated',
      'GitHub returned a truncated tree (repo too large for a single recursive fetch).',
    );
  }
  if (res.data.tree.length > LIMITS.maxTreeEntries) {
    throw new LimitError(
      'too_large',
      `Repository has ${res.data.tree.length} files; limit is ${LIMITS.maxTreeEntries}.`,
    );
  }
  return res.data.tree
    .filter((t): t is TreeEntry => t.type === 'blob' && typeof t.path === 'string')
    .map((t) => ({ path: t.path!, type: t.type!, size: t.size, sha: t.sha! }));
}

/* ----------------------------------------------------------------------------
   Step 3: classify entries, pick what to fetch
   ---------------------------------------------------------------------------- */

function languageOf(path: string): Language {
  const e = extOf(path);
  switch (e) {
    case '.ts': return 'ts';
    case '.tsx': return 'tsx';
    case '.js': return 'js';
    case '.jsx': return 'jsx';
    case '.mjs': return 'mjs';
    case '.cjs': return 'cjs';
    case '.py': return 'py';
    case '.md': return 'md';
    case '.json': return 'json';
    default: return 'other';
  }
}

function selectFilesToFetch(entries: TreeEntry[]): { kept: TreeEntry[]; toFetch: TreeEntry[] } {
  const kept = entries.filter((e) => !shouldSkipPath(e.path));
  const candidates = kept.filter((e) => {
    const ext = extOf(e.path);
    return SOURCE_EXT.has(ext) && (e.size ?? 0) < LIMITS.maxFileBytes;
  });
  candidates.sort((a, b) => {
    const ad = a.path.split('/').length;
    const bd = b.path.split('/').length;
    if (ad !== bd) return ad - bd;
    return a.path.localeCompare(b.path);
  });
  const toFetch = candidates.slice(0, LIMITS.maxParsedFiles);
  return { kept, toFetch };
}

/* ----------------------------------------------------------------------------
   Step 4: fetch source bodies in parallel (capped concurrency)
   ---------------------------------------------------------------------------- */

async function fetchBlob(resolved: ResolvedRepo, entry: TreeEntry): Promise<string> {
  const res = await octokit.git.getBlob({
    owner: resolved.owner,
    repo: resolved.repo,
    file_sha: entry.sha,
  });
  // GitHub returns base64 with newlines; normalize.
  return Buffer.from(res.data.content, 'base64').toString('utf8');
}

function countLines(content: string): number {
  if (content.length === 0) return 0;
  let n = 1;
  for (let i = 0; i < content.length; i++) {
    if (content.charCodeAt(i) === 10) n++;
  }
  return n;
}

/* ----------------------------------------------------------------------------
   Manifests (best-effort, missing files are fine)
   ---------------------------------------------------------------------------- */

async function fetchManifest(resolved: ResolvedRepo, path: string): Promise<string | null> {
  try {
    const res = await octokit.repos.getContent({
      owner: resolved.owner,
      repo: resolved.repo,
      path,
      ref: resolved.commitSha,
    });
    const data = res.data as { content?: string; encoding?: string };
    if (typeof data.content === 'string') {
      return Buffer.from(data.content, data.encoding === 'base64' ? 'base64' : 'utf8').toString('utf8');
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchManifests(resolved: ResolvedRepo): Promise<FetchedRepo['manifests']> {
  const [pkg, req, pyproject, tsconfig] = await Promise.all([
    fetchManifest(resolved, 'package.json'),
    fetchManifest(resolved, 'requirements.txt'),
    fetchManifest(resolved, 'pyproject.toml'),
    fetchManifest(resolved, 'tsconfig.json'),
  ]);

  const out: FetchedRepo['manifests'] = {};
  if (pkg) {
    try { out.packageJson = JSON.parse(pkg); } catch { /* ignore */ }
  }
  if (req) out.requirementsTxt = req;
  if (pyproject) out.pyprojectToml = pyproject;
  if (tsconfig) {
    try {
      const parsed = JSON.parse(stripJsonComments(tsconfig));
      if (parsed?.compilerOptions?.paths) {
        out.tsconfigPaths = parsed.compilerOptions.paths;
      }
    } catch { /* ignore */ }
  }
  return out;
}

function stripJsonComments(s: string): string {
  return s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

/* ----------------------------------------------------------------------------
   Top-level entry point
   ---------------------------------------------------------------------------- */

export async function fetchRepo(input: ParsedRepoInput): Promise<FetchedRepo> {
  const resolved = await resolveRepo(input);
  const entries = await fetchTree(resolved);
  const { kept, toFetch } = selectFilesToFetch(entries);

  if (toFetch.length === 0) {
    throw new LimitError(
      'no_source_files',
      'No supported source files (.ts/.tsx/.js/.jsx/.py) found.',
    );
  }

  const limit = pLimit(8);

  // p-limit resolves callbacks in non-deterministic order, so push order into
  // a shared array would jitter `files`/`sources` ordering across runs and
  // violate the (repoUrl, commitSha) determinism guarantee. Collect by index
  // and sort by path before continuing.
  const sourcesByIndex: FetchedSource[] = new Array(toFetch.length);
  let totalLoc = 0;
  await Promise.all(
    toFetch.map((entry, i) =>
      limit(async () => {
        const content = await fetchBlob(resolved, entry);
        const loc = countLines(content);
        totalLoc += loc;
        sourcesByIndex[i] = { path: entry.path, size: entry.size ?? content.length, content };
      }),
    ),
  );
  const sources: FetchedSource[] = sourcesByIndex.sort((a, b) => a.path.localeCompare(b.path));

  if (totalLoc > LIMITS.maxTotalLoc) {
    throw new LimitError(
      'too_large',
      `Source LOC ${totalLoc} exceeds ${LIMITS.maxTotalLoc} limit.`,
    );
  }

  // Build FileNode list across all kept entries (parsable + non-parsable
  // alike). For non-parsed files we estimate LOC as size/40 (rough, fine for
  // visual sizing).
  const sourceLocByPath = new Map<string, number>();
  for (const s of sources) sourceLocByPath.set(s.path, countLines(s.content));

  const files: FileNode[] = kept
    .filter((e) => COUNTABLE_EXT.has(extOf(e.path)) || sourceLocByPath.has(e.path))
    .map((e) => ({
      path: e.path,
      loc: sourceLocByPath.get(e.path) ?? Math.max(1, Math.round((e.size ?? 0) / 40)),
      language: languageOf(e.path),
    }));

  const manifests = await fetchManifests(resolved);

  return { resolved, files, sources, manifests };
}
