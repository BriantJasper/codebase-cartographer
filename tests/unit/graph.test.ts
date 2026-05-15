import { describe, expect, it } from 'vitest';
import {
  buildStructure,
  inDegrees,
  hubFiles,
  groupByTopLevelDir,
  topLevelDirOf,
} from '@/lib/repo/graph';
import type { FetchedRepo, FetchedSource } from '@/lib/repo/fetch';
import type { FileNode } from '@/lib/repo/schema';

function fileNode(path: string, loc = 10): FileNode {
  const ext = path.slice(path.lastIndexOf('.'));
  const lang =
    ext === '.ts' ? 'ts' :
    ext === '.tsx' ? 'tsx' :
    ext === '.js' ? 'js' :
    ext === '.py' ? 'py' :
    'other';
  return { path, loc, language: lang };
}

function source(path: string, content: string): FetchedSource {
  return { path, content, size: content.length };
}

function makeRepo(opts: {
  files: FileNode[];
  sources: FetchedSource[];
  manifests?: FetchedRepo['manifests'];
}): FetchedRepo {
  return {
    resolved: {
      owner: 'acme',
      repo: 'demo',
      commitSha: 'a'.repeat(40),
      defaultBranch: 'main',
      htmlUrl: 'https://github.com/acme/demo',
    },
    files: opts.files,
    sources: opts.sources,
    manifests: opts.manifests ?? {},
  };
}

describe('buildStructure — TS/JS', () => {
  it('resolves relative imports with implicit extensions', () => {
    const files = [
      fileNode('src/a.ts'),
      fileNode('src/b.ts'),
      fileNode('src/c.tsx'),
    ];
    const sources = [
      source('src/a.ts', `import { b } from './b'; import { c } from './c';`),
      source('src/b.ts', ''),
      source('src/c.tsx', ''),
    ];
    const s = buildStructure(makeRepo({ files, sources }), 'https://github.com/acme/demo');
    const internal = s.edges.filter((e) => e.kind === 'internal');
    expect(internal).toEqual(
      expect.arrayContaining([
        { from: 'src/a.ts', to: 'src/b.ts', kind: 'internal' },
        { from: 'src/a.ts', to: 'src/c.tsx', kind: 'internal' },
      ]),
    );
  });

  it('resolves /index.ts when importing a directory', () => {
    const files = [fileNode('src/a.ts'), fileNode('src/lib/index.ts')];
    const sources = [
      source('src/a.ts', `import { x } from './lib';`),
      source('src/lib/index.ts', ''),
    ];
    const s = buildStructure(makeRepo({ files, sources }), 'https://github.com/acme/demo');
    expect(s.edges).toContainEqual({
      from: 'src/a.ts',
      to: 'src/lib/index.ts',
      kind: 'internal',
    });
  });

  it('classifies bare specifiers as external and strips subpaths', () => {
    const files = [fileNode('src/a.ts')];
    const sources = [
      source('src/a.ts', `
        import x from 'lodash/get';
        import y from '@scope/pkg/foo/bar';
        import z from 'react';
      `),
    ];
    const s = buildStructure(makeRepo({ files, sources }), 'https://github.com/acme/demo');
    const externals = s.edges.filter((e) => e.kind === 'external').map((e) => e.to);
    expect(new Set(externals)).toEqual(
      new Set(['ext:lodash', 'ext:@scope/pkg', 'ext:react']),
    );
  });

  it('honors tsconfig.json path aliases', () => {
    const files = [fileNode('src/a.ts'), fileNode('src/lib/util.ts')];
    const sources = [
      source('src/a.ts', `import { u } from '@/lib/util';`),
      source('src/lib/util.ts', ''),
    ];
    const s = buildStructure(
      makeRepo({
        files,
        sources,
        manifests: {
          tsconfigPaths: { '@/*': ['./src/*'] },
        },
      }),
      'https://github.com/acme/demo',
    );
    expect(s.edges).toContainEqual({
      from: 'src/a.ts',
      to: 'src/lib/util.ts',
      kind: 'internal',
    });
  });

  it('drops unresolved relative imports silently', () => {
    const files = [fileNode('src/a.ts')];
    const sources = [source('src/a.ts', `import x from './nonexistent';`)];
    const s = buildStructure(makeRepo({ files, sources }), 'https://github.com/acme/demo');
    expect(s.edges).toEqual([]);
  });

  it('deduplicates parallel edges', () => {
    const files = [fileNode('src/a.ts'), fileNode('src/b.ts')];
    const sources = [
      source(
        'src/a.ts',
        `import x from './b'; import y from './b'; const z = require('./b');`,
      ),
      source('src/b.ts', ''),
    ];
    const s = buildStructure(makeRepo({ files, sources }), 'https://github.com/acme/demo');
    const aToB = s.edges.filter((e) => e.from === 'src/a.ts' && e.to === 'src/b.ts');
    expect(aToB).toHaveLength(1);
  });
});

describe('buildStructure — Python', () => {
  it('resolves relative imports walking up by dot count', () => {
    const files = [
      fileNode('pkg/sub/a.py'),
      fileNode('pkg/sub/b.py'),
      fileNode('pkg/c.py'),
    ];
    const sources = [
      source('pkg/sub/a.py', `from .b import thing\nfrom ..c import other\n`),
      source('pkg/sub/b.py', ''),
      source('pkg/c.py', ''),
    ];
    const s = buildStructure(makeRepo({ files, sources }), 'https://github.com/acme/demo');
    const internal = s.edges.filter((e) => e.kind === 'internal');
    expect(internal).toEqual(
      expect.arrayContaining([
        { from: 'pkg/sub/a.py', to: 'pkg/sub/b.py', kind: 'internal' },
        { from: 'pkg/sub/a.py', to: 'pkg/c.py', kind: 'internal' },
      ]),
    );
  });

  it('resolves __init__.py for directory imports', () => {
    const files = [fileNode('pkg/a.py'), fileNode('pkg/sub/__init__.py')];
    const sources = [
      source('pkg/a.py', `from .sub import x\n`),
      source('pkg/sub/__init__.py', ''),
    ];
    const s = buildStructure(makeRepo({ files, sources }), 'https://github.com/acme/demo');
    expect(s.edges).toContainEqual({
      from: 'pkg/a.py',
      to: 'pkg/sub/__init__.py',
      kind: 'internal',
    });
  });

  it('classifies absolute imports as external', () => {
    const files = [fileNode('pkg/a.py')];
    const sources = [source('pkg/a.py', `import requests\nfrom flask import Flask\n`)];
    const s = buildStructure(makeRepo({ files, sources }), 'https://github.com/acme/demo');
    const externals = s.edges.filter((e) => e.kind === 'external').map((e) => e.to);
    expect(new Set(externals)).toEqual(new Set(['ext:requests', 'ext:flask']));
  });
});

describe('externals enrichment', () => {
  it('attaches versions from package.json', () => {
    const files = [fileNode('src/a.ts')];
    const sources = [source('src/a.ts', `import 'react'; import 'lodash';`)];
    const s = buildStructure(
      makeRepo({
        files,
        sources,
        manifests: {
          packageJson: {
            dependencies: { react: '^19.0.0' },
            devDependencies: { lodash: '^4.17.0' },
          },
        },
      }),
      'https://github.com/acme/demo',
    );
    const byName = new Map(s.externals.map((e) => [e.name, e]));
    expect(byName.get('react')).toMatchObject({ version: '^19.0.0', registry: 'npm' });
    expect(byName.get('lodash')).toMatchObject({ version: '^4.17.0', registry: 'npm' });
  });

  it('attaches versions from requirements.txt', () => {
    const files = [fileNode('a.py')];
    const sources = [source('a.py', `import requests\n`)];
    const s = buildStructure(
      makeRepo({
        files,
        sources,
        manifests: { requirementsTxt: 'requests==2.31.0\nflask>=3\n' },
      }),
      'https://github.com/acme/demo',
    );
    const requests = s.externals.find((e) => e.name === 'requests');
    expect(requests?.registry).toBe('pypi');
    expect(requests?.version).toBe('==2.31.0');
  });

  it('sorts externals by refCount desc', () => {
    const files = [fileNode('a.ts'), fileNode('b.ts'), fileNode('c.ts')];
    const sources = [
      source('a.ts', `import 'react';`),
      source('b.ts', `import 'react';`),
      source('c.ts', `import 'lodash';`),
    ];
    const s = buildStructure(makeRepo({ files, sources }), 'https://github.com/acme/demo');
    expect(s.externals[0].name).toBe('react');
    expect(s.externals[0].refCount).toBe(2);
  });
});

describe('aggregations', () => {
  it('computes in-degree across internal edges only', () => {
    const files = [fileNode('a.ts'), fileNode('b.ts'), fileNode('c.ts')];
    const sources = [
      source('a.ts', `import './c'; import 'react';`),
      source('b.ts', `import './c';`),
      source('c.ts', ''),
    ];
    const s = buildStructure(makeRepo({ files, sources }), 'https://github.com/acme/demo');
    const deg = inDegrees(s);
    expect(deg.get('c.ts')).toBe(2);
    expect(deg.get('a.ts')).toBe(0);
    expect(deg.get('b.ts')).toBe(0);
  });

  it('hubFiles returns top-N by in-degree, descending', () => {
    const files = [
      fileNode('hub.ts'),
      fileNode('mid.ts'),
      fileNode('cold.ts'),
      fileNode('a.ts'),
      fileNode('b.ts'),
      fileNode('c.ts'),
    ];
    const sources = [
      source('a.ts', `import './hub'; import './mid';`),
      source('b.ts', `import './hub'; import './mid';`),
      source('c.ts', `import './hub';`),
      source('hub.ts', ''),
      source('mid.ts', ''),
      source('cold.ts', ''),
    ];
    const s = buildStructure(makeRepo({ files, sources }), 'https://github.com/acme/demo');
    const hubs = hubFiles(s, 2);
    expect(hubs[0]).toEqual({ path: 'hub.ts', inDegree: 3 });
    expect(hubs[1]).toEqual({ path: 'mid.ts', inDegree: 2 });
    expect(hubs).toHaveLength(2);
  });

  it('groupByTopLevelDir buckets root-level files under "(root)"', () => {
    const files = [
      fileNode('rootfile.ts'),
      fileNode('src/a.ts'),
      fileNode('src/b.ts'),
      fileNode('tests/a.test.ts'),
    ];
    const sources = files.map((f) => source(f.path, ''));
    const s = buildStructure(makeRepo({ files, sources }), 'https://github.com/acme/demo');
    const grouped = groupByTopLevelDir(s);
    expect(grouped.get('(root)')?.map((f) => f.path)).toEqual(['rootfile.ts']);
    expect(grouped.get('src')).toHaveLength(2);
    expect(grouped.get('tests')).toHaveLength(1);
  });

  it('topLevelDirOf returns "" for root files', () => {
    expect(topLevelDirOf('foo.ts')).toBe('');
    expect(topLevelDirOf('src/foo.ts')).toBe('src');
    expect(topLevelDirOf('a/b/c.ts')).toBe('a');
  });
});

describe('tree + totals', () => {
  it('builds nested DirNode tree with rolled-up fileCount and loc', () => {
    const files = [
      fileNode('src/a.ts', 5),
      fileNode('src/lib/b.ts', 10),
      fileNode('src/lib/c.ts', 20),
      fileNode('tests/x.ts', 3),
    ];
    const sources = files.map((f) => source(f.path, ''));
    const s = buildStructure(makeRepo({ files, sources }), 'https://github.com/acme/demo');

    expect(s.tree.fileCount).toBe(4);
    expect(s.tree.loc).toBe(38);

    const src = s.tree.children.find((c) => 'children' in c && c.name === 'src') as
      | (typeof s.tree)
      | undefined;
    expect(src?.fileCount).toBe(3);
    expect(src?.loc).toBe(35);

    const lib = src?.children.find((c) => 'children' in c && c.name === 'lib') as
      | (typeof s.tree)
      | undefined;
    expect(lib?.fileCount).toBe(2);
    expect(lib?.loc).toBe(30);
  });

  it('totals reflect parsed vs skipped split', () => {
    const files = [fileNode('a.ts'), fileNode('b.md')];
    const sources = [source('a.ts', '')]; // only a.ts has a body
    const s = buildStructure(makeRepo({ files, sources }), 'https://github.com/acme/demo');
    expect(s.totals.fileCount).toBe(2);
    expect(s.totals.parsedFiles).toBe(1);
    expect(s.totals.skippedFiles).toBe(1);
  });
});
