import path from 'node:path';
import type {
  RepoStructure,
  FileNode,
  ImportEdge,
  ExternalDep,
  DirNode,
  RepoTotals,
} from './schema';
import type { FetchedRepo, FetchedSource } from './fetch';
import { extractTsImports } from './parse-ts';
import { extractPyImports } from './parse-py';

/* ============================================================================
   Build a RepoStructure from a FetchedRepo: parse imports, resolve them to
   file paths or external packages, build the directory tree.
   ============================================================================ */

const TS_EXTS = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'] as const;
const TS_INDEX = ['/index.ts', '/index.tsx', '/index.js', '/index.jsx'] as const;

export function buildStructure(fetched: FetchedRepo, repoUrl: string): RepoStructure {
  const filePathSet = new Set(fetched.files.map((f) => f.path));
  const sourceByPath = new Map(fetched.sources.map((s) => [s.path, s]));

  const tsAliases = normalizeTsAliases(fetched.manifests.tsconfigPaths);

  const edges: ImportEdge[] = [];
  const externalRefs = new Map<string, number>();

  for (const source of fetched.sources) {
    const isPy = source.path.endsWith('.py');
    const rawImports = isPy ? extractPyImports(source.content) : extractTsImports(source.content);

    for (const raw of rawImports) {
      if (isPy) {
        resolvePyImport(source, raw, filePathSet, edges, externalRefs);
      } else {
        resolveTsImport(source, raw, filePathSet, tsAliases, edges, externalRefs);
      }
    }
  }

  const externals = buildExternals(externalRefs, fetched.manifests);
  const tree = buildTree(fetched.files);
  const totals = buildTotals(fetched);

  return {
    repoUrl,
    owner: fetched.resolved.owner,
    name: fetched.resolved.repo,
    commitSha: fetched.resolved.commitSha,
    defaultBranch: fetched.resolved.defaultBranch,
    tree,
    files: fetched.files,
    edges: dedupeEdges(edges),
    externals,
    totals,
  };
}

/* ----------------------------------------------------------------------------
   TS/JS import resolution
   ---------------------------------------------------------------------------- */

function resolveTsImport(
  source: FetchedSource,
  spec: string,
  filePathSet: Set<string>,
  aliases: Array<{ prefix: string; replacements: string[] }>,
  edges: ImportEdge[],
  externalRefs: Map<string, number>,
): void {
  // Path-aliased
  for (const alias of aliases) {
    if (matchesAlias(spec, alias.prefix)) {
      for (const repl of alias.replacements) {
        const candidate = aliasReplace(spec, alias.prefix, repl);
        // Strip a leading "./" but otherwise treat the replacement as
        // repo-rooted. Monorepo escapes (../shared/*) are out of scope —
        // we only resolve within the cloned tree.
        const target = candidate.replace(/^\.?\/+/, '');
        const resolved = resolveTsRelative(target, filePathSet);
        if (resolved) {
          edges.push({ from: source.path, to: resolved, kind: 'internal' });
          return;
        }
      }
      // Matched an alias prefix but no replacement resolved to a known file.
      // Drop it rather than fall through to external — otherwise `@/app/api`
      // would render as a foreign trade route to package "@/app".
      return;
    }
  }

  if (spec.startsWith('.')) {
    const baseDir = path.posix.dirname(source.path);
    const target = path.posix.normalize(path.posix.join(baseDir, spec));
    const resolved = resolveTsRelative(target, filePathSet);
    if (resolved) {
      edges.push({ from: source.path, to: resolved, kind: 'internal' });
    }
    return;
  }

  // External package
  const pkg = topLevelNpmPackage(spec);
  edges.push({ from: source.path, to: 'ext:' + pkg, kind: 'external' });
  externalRefs.set(pkg, (externalRefs.get(pkg) ?? 0) + 1);
}

function resolveTsRelative(target: string, filePathSet: Set<string>): string | null {
  const norm = path.posix.normalize(target).replace(/^\.\//, '').replace(/^\/+/, '');
  if (filePathSet.has(norm)) return norm;
  for (const ext of TS_EXTS) {
    if (filePathSet.has(norm + ext)) return norm + ext;
  }
  for (const idx of TS_INDEX) {
    if (filePathSet.has(norm + idx)) return norm + idx;
  }
  return null;
}

function topLevelNpmPackage(spec: string): string {
  if (spec.startsWith('@')) {
    const parts = spec.split('/');
    return parts.slice(0, 2).join('/');
  }
  const i = spec.indexOf('/');
  return i === -1 ? spec : spec.slice(0, i);
}

function normalizeTsAliases(
  tsconfigPaths: Record<string, string[]> | undefined,
): Array<{ prefix: string; replacements: string[] }> {
  if (!tsconfigPaths) return [];
  const out: Array<{ prefix: string; replacements: string[] }> = [];
  for (const [key, vals] of Object.entries(tsconfigPaths)) {
    out.push({ prefix: key, replacements: vals });
  }
  return out;
}

function matchesAlias(spec: string, prefix: string): boolean {
  if (prefix.endsWith('/*')) {
    return spec.startsWith(prefix.slice(0, -1));
  }
  return spec === prefix;
}

function aliasReplace(spec: string, prefix: string, replacement: string): string {
  if (prefix.endsWith('/*') && replacement.endsWith('/*')) {
    const tail = spec.slice(prefix.length - 1);
    return replacement.slice(0, -1) + tail;
  }
  return replacement;
}

/* ----------------------------------------------------------------------------
   Python import resolution
   ---------------------------------------------------------------------------- */

function resolvePyImport(
  source: FetchedSource,
  spec: string,
  filePathSet: Set<string>,
  edges: ImportEdge[],
  externalRefs: Map<string, number>,
): void {
  if (spec.startsWith('.')) {
    const dotCount = spec.match(/^\.+/)![0].length;
    const remainder = spec.slice(dotCount);
    let baseDir = path.posix.dirname(source.path);
    for (let i = 1; i < dotCount; i++) {
      baseDir = path.posix.dirname(baseDir);
    }
    const target = remainder
      ? path.posix.join(baseDir, remainder.replace(/\./g, '/'))
      : baseDir;
    const candidates = [
      target + '.py',
      target + '/__init__.py',
    ];
    for (const c of candidates) {
      if (filePathSet.has(c)) {
        edges.push({ from: source.path, to: c, kind: 'internal' });
        return;
      }
    }
    return;
  }

  // External: top-level module name only.
  edges.push({ from: source.path, to: 'ext:' + spec, kind: 'external' });
  externalRefs.set(spec, (externalRefs.get(spec) ?? 0) + 1);
}

/* ----------------------------------------------------------------------------
   External deps with version + registry
   ---------------------------------------------------------------------------- */

function buildExternals(
  refs: Map<string, number>,
  manifests: FetchedRepo['manifests'],
): ExternalDep[] {
  const npmDeps = collectNpmDeps(manifests.packageJson);
  const pypiDeps = collectPypiDeps(manifests.requirementsTxt, manifests.pyprojectToml);

  const out: ExternalDep[] = [];
  for (const [name, refCount] of refs.entries()) {
    if (npmDeps.has(name)) {
      out.push({ name, version: npmDeps.get(name), registry: 'npm', refCount });
    } else if (pypiDeps.has(name)) {
      out.push({ name, version: pypiDeps.get(name), registry: 'pypi', refCount });
    } else if (looksLikeNpm(name)) {
      out.push({ name, registry: 'npm', refCount });
    } else {
      out.push({ name, registry: 'unknown', refCount });
    }
  }
  out.sort((a, b) => b.refCount - a.refCount);
  return out;
}

function collectNpmDeps(pkg: Record<string, unknown> | undefined): Map<string, string> {
  const map = new Map<string, string>();
  if (!pkg) return map;
  for (const key of ['dependencies', 'devDependencies', 'peerDependencies'] as const) {
    const block = pkg[key];
    if (block && typeof block === 'object') {
      for (const [k, v] of Object.entries(block as Record<string, unknown>)) {
        if (typeof v === 'string') map.set(k, v);
      }
    }
  }
  return map;
}

function collectPypiDeps(req: string | undefined, pyproject: string | undefined): Map<string, string> {
  const map = new Map<string, string>();
  if (req) {
    for (const line of req.split(/\r?\n/)) {
      const m = line.match(/^\s*([a-zA-Z0-9_\-]+)\s*([<>=!~].*)?$/);
      if (m) map.set(m[1], (m[2] ?? '').trim());
    }
  }
  if (pyproject) {
    // Extremely loose grep — full TOML parsing is overkill for v1.
    for (const m of pyproject.matchAll(/^\s*([a-zA-Z0-9_\-]+)\s*=\s*"([^"]+)"/gm)) {
      map.set(m[1], m[2]);
    }
  }
  return map;
}

function looksLikeNpm(name: string): boolean {
  return name.startsWith('@') || /^[a-z][\w.-]*$/i.test(name);
}

/* ----------------------------------------------------------------------------
   Tree + totals
   ---------------------------------------------------------------------------- */

function buildTree(files: FileNode[]): DirNode {
  const root: DirNode = {
    path: '',
    name: '',
    fileCount: 0,
    loc: 0,
    children: [],
  };
  const dirs = new Map<string, DirNode>();
  dirs.set('', root);

  for (const file of files) {
    const segments = file.path.split('/');
    let parentPath = '';
    let parent = root;

    for (let i = 0; i < segments.length - 1; i++) {
      const seg = segments[i];
      const dirPath = parentPath ? `${parentPath}/${seg}` : seg;
      let dir = dirs.get(dirPath);
      if (!dir) {
        dir = { path: dirPath, name: seg, fileCount: 0, loc: 0, children: [] };
        dirs.set(dirPath, dir);
        parent.children.push(dir);
      }
      parent = dir;
      parentPath = dirPath;
    }

    parent.children.push(file);
  }

  // Roll up file count + LOC bottom-up.
  rollup(root);
  return root;
}

function rollup(node: DirNode): { fileCount: number; loc: number } {
  let fileCount = 0;
  let loc = 0;
  for (const child of node.children) {
    if ('children' in child) {
      const sub = rollup(child);
      fileCount += sub.fileCount;
      loc += sub.loc;
    } else {
      fileCount += 1;
      loc += child.loc;
    }
  }
  node.fileCount = fileCount;
  node.loc = loc;
  return { fileCount, loc };
}

function buildTotals(fetched: FetchedRepo): RepoTotals {
  const fileCount = fetched.files.length;
  const loc = fetched.files.reduce((acc, f) => acc + f.loc, 0);
  return {
    fileCount,
    loc,
    parsedFiles: fetched.sources.length,
    skippedFiles: fileCount - fetched.sources.length,
  };
}

function dedupeEdges(edges: ImportEdge[]): ImportEdge[] {
  const seen = new Set<string>();
  const out: ImportEdge[] = [];
  for (const e of edges) {
    const k = `${e.from}\0${e.to}`;
    if (!seen.has(k)) {
      seen.add(k);
      out.push(e);
    }
  }
  return out;
}

/* ----------------------------------------------------------------------------
   Aggregations consumed by layout + narration
   ---------------------------------------------------------------------------- */

export function inDegrees(structure: RepoStructure): Map<string, number> {
  const map = new Map<string, number>();
  for (const file of structure.files) map.set(file.path, 0);
  for (const edge of structure.edges) {
    if (edge.kind === 'internal') {
      map.set(edge.to, (map.get(edge.to) ?? 0) + 1);
    }
  }
  return map;
}

export function topLevelDirOf(filePath: string): string {
  const i = filePath.indexOf('/');
  return i === -1 ? '' : filePath.slice(0, i);
}

export function groupByTopLevelDir(structure: RepoStructure): Map<string, FileNode[]> {
  const out = new Map<string, FileNode[]>();
  for (const file of structure.files) {
    const dir = topLevelDirOf(file.path) || '(root)';
    let bucket = out.get(dir);
    if (!bucket) {
      bucket = [];
      out.set(dir, bucket);
    }
    bucket.push(file);
  }
  return out;
}

export function hubFiles(structure: RepoStructure, n = 8): Array<{ path: string; inDegree: number }> {
  const degrees = inDegrees(structure);
  return [...degrees.entries()]
    .filter(([, d]) => d > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([path, inDegree]) => ({ path, inDegree }));
}
