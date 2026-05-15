/* ============================================================================
   Python import extraction.

   We skip a real AST (would require a Python interpreter or a tree-sitter
   binding) and use a tolerant regex pass. Captures top-level module of:
     - import foo
     - import foo.bar
     - import foo as f
     - from foo.bar import x
     - from . import x  →  '.'
     - from .foo import x  →  '.foo'

   Misses dynamic importlib, eval-based imports, and conditional imports
   inside functions — fine for v1.
   ============================================================================ */

// `import a, b as c, d` is valid Python — capture the full RHS up to a comment
// or end-of-line, then split on commas. Trailing `as alias` clauses are
// stripped per-segment.
const IMPORT_RE = /^[ \t]*import[ \t]+([\w. ,\t]+)(?:#.*)?$/gm;
const FROM_RE = /^[ \t]*from[ \t]+(\.+[\w.]*|[a-zA-Z_][\w.]*)[ \t]+import/gm;

export function extractPyImports(code: string): string[] {
  const out = new Set<string>();

  for (const m of code.matchAll(IMPORT_RE)) {
    for (const raw of m[1].split(',')) {
      const stripped = raw.trim().replace(/\s+as\s+\w+\s*$/, '');
      if (/^[a-zA-Z_][\w.]*$/.test(stripped)) {
        out.add(topLevelModule(stripped));
      }
    }
  }
  for (const m of code.matchAll(FROM_RE)) {
    out.add(m[1].startsWith('.') ? m[1] : topLevelModule(m[1]));
  }

  return [...out];
}

function topLevelModule(spec: string): string {
  const i = spec.indexOf('.');
  return i === -1 ? spec : spec.slice(0, i);
}
