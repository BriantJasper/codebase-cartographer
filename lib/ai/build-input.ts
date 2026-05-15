import type { RepoStructure } from '@/lib/repo/schema';
import { groupByTopLevelDir, hubFiles, inDegrees, topLevelDirOf } from '@/lib/repo/graph';
import type { NarrationInput, PurposeHint } from './schema';

/* ============================================================================
   Compress a RepoStructure into the NarrationInput payload sent to the LLM.

   We strip everything except the signal the model actually needs to assign
   biomes and names: per-dir totals, sample files, hub list, top externals.
   This keeps the input prompt under ~2KB even for 2,000-file repos.
   ============================================================================ */

const PURPOSE_HINT_MAP: Record<string, PurposeHint> = {
  tests: 'tests',
  test: 'tests',
  __tests__: 'tests',
  spec: 'tests',
  specs: 'tests',
  e2e: 'tests',

  docs: 'docs',
  doc: 'docs',
  documentation: 'docs',

  scripts: 'scripts',
  bin: 'scripts',
  tools: 'scripts',

  migrations: 'migrations',
  migrate: 'migrations',

  api: 'web',
  routes: 'web',
  app: 'web',
  pages: 'web',
  server: 'web',

  lib: 'core',
  src: 'core',
  core: 'core',
  packages: 'core',

  assets: 'assets',
  static: 'assets',
  public: 'assets',
  resources: 'assets',
};

export function inferPurposeHint(dirName: string): PurposeHint | null {
  return PURPOSE_HINT_MAP[dirName.toLowerCase()] ?? null;
}

export function buildNarrationInput(structure: RepoStructure): NarrationInput {
  const grouped = groupByTopLevelDir(structure);
  const degrees = inDegrees(structure);

  const topLevelDirs = [...grouped.entries()]
    .map(([name, files]) => {
      const totalLoc = files.reduce((s, f) => s + f.loc, 0);
      const sampleFiles = pickSampleFiles(files.map((f) => f.path), name, degrees);
      return {
        name,
        fileCount: files.length,
        loc: totalLoc,
        sampleFiles,
        purposeHint: inferPurposeHint(name),
      };
    })
    .sort((a, b) => b.loc - a.loc);

  return {
    repoOwner: structure.owner,
    repoName: structure.name,
    defaultBranch: structure.defaultBranch,
    totals: { fileCount: structure.totals.fileCount, loc: structure.totals.loc },
    topLevelDirs,
    hubFiles: hubFiles(structure, 8),
    topExternals: structure.externals.slice(0, 8).map((e) => e.name),
  };
}

function pickSampleFiles(paths: string[], dirName: string, degrees: Map<string, number>): string[] {
  // Prefer the highest-in-degree files first, then fall back to lexicographic.
  // Strip the dir prefix so the LLM sees relative names.
  const prefix = dirName === '(root)' ? '' : `${dirName}/`;
  return paths
    .slice()
    .sort((a, b) => {
      const da = degrees.get(a) ?? 0;
      const db = degrees.get(b) ?? 0;
      if (da !== db) return db - da;
      return a.localeCompare(b);
    })
    .slice(0, 6)
    .map((p) => (prefix && p.startsWith(prefix) ? p.slice(prefix.length) : p));
}

// Re-exported for tests.
export { topLevelDirOf };
