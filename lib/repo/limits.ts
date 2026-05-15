/* ============================================================================
   Hard ceilings enforced before we spend any LLM tokens. Tunable via env vars
   for the deploy environment.
   ============================================================================ */

export const LIMITS = {
  /** Max entries in the GitHub tree response. Repos larger than this are rejected. */
  maxTreeEntries: Number(process.env.LIMIT_MAX_TREE_ENTRIES ?? 5000),
  /** Max source files we'll fetch + parse. */
  maxParsedFiles: Number(process.env.LIMIT_MAX_PARSED_FILES ?? 2000),
  /** Max bytes per source file we'll parse (skips minified bundles). */
  maxFileBytes: Number(process.env.LIMIT_MAX_FILE_BYTES ?? 200_000),
  /** Max total LOC across all parsed files. */
  maxTotalLoc: Number(process.env.LIMIT_MAX_TOTAL_LOC ?? 500_000),
} as const;

export const SOURCE_EXT = new Set([
  '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.py',
]);

export const COUNTABLE_EXT = new Set([
  '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs',
  '.py',
  '.md', '.json',
]);

export const SKIP_DIRS = new Set([
  'node_modules', '.next', 'dist', 'build', 'out',
  '__pycache__', 'venv', '.venv', 'vendor', 'target',
  '.git', '.idea', '.vscode',
  'coverage', '.turbo',
]);

export function shouldSkipPath(path: string): boolean {
  const segments = path.split('/');
  for (const seg of segments) {
    if (SKIP_DIRS.has(seg)) return true;
  }
  if (path.endsWith('.min.js') || path.endsWith('.min.css')) return true;
  return false;
}

export function extOf(path: string): string {
  const i = path.lastIndexOf('.');
  return i === -1 ? '' : path.slice(i).toLowerCase();
}

export class LimitError extends Error {
  constructor(public readonly code: 'too_large' | 'no_source_files' | 'truncated', message: string) {
    super(message);
    this.name = 'LimitError';
  }
}
