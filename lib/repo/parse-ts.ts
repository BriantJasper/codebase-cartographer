import { parse } from '@babel/parser';

/* ============================================================================
   TS/JS import extraction.

   Walks the AST manually (no @babel/traverse) to keep the dep surface small.
   We collect import sources from:
     - import 'x' / import x from 'x' / import { y } from 'x'
     - export { y } from 'x' / export * from 'x'
     - require('x') CallExpression
     - import('x') CallExpression
   ============================================================================ */

export function extractTsImports(code: string): string[] {
  let ast: ReturnType<typeof parse>;
  try {
    ast = parse(code, {
      sourceType: 'module',
      allowImportExportEverywhere: true,
      allowAwaitOutsideFunction: true,
      allowReturnOutsideFunction: true,
      allowSuperOutsideMethod: true,
      errorRecovery: true,
      plugins: [
        'typescript',
        'jsx',
        'decorators-legacy',
        'classProperties',
        'topLevelAwait',
        'importAttributes',
      ],
    });
  } catch {
    return [];
  }

  const sources = new Set<string>();
  walk(ast, sources);
  return [...sources];
}

type Node = { type: string; [key: string]: unknown };

function walk(node: unknown, sources: Set<string>): void {
  if (node === null || typeof node !== 'object') return;

  if (Array.isArray(node)) {
    for (const item of node) walk(item, sources);
    return;
  }

  const n = node as Node;
  switch (n.type) {
    case 'ImportDeclaration':
    case 'ExportNamedDeclaration':
    case 'ExportAllDeclaration': {
      const src = n.source as { value?: string } | null | undefined;
      if (src && typeof src.value === 'string') sources.add(src.value);
      break;
    }
    case 'CallExpression': {
      const callee = n.callee as Node | undefined;
      const args = n.arguments as Array<{ type: string; value?: unknown }> | undefined;
      const firstArg = args?.[0];
      const firstArgVal = firstArg && firstArg.type === 'StringLiteral' ? firstArg.value : null;

      if (
        callee &&
        ((callee.type === 'Identifier' && callee.name === 'require') ||
          callee.type === 'Import')
      ) {
        if (typeof firstArgVal === 'string') sources.add(firstArgVal);
      }
      break;
    }
  }

  // Recurse over object properties.
  for (const key of Object.keys(n)) {
    if (key === 'loc' || key === 'range' || key === 'start' || key === 'end' || key === 'tokens' || key === 'comments') {
      continue;
    }
    walk(n[key], sources);
  }
}
