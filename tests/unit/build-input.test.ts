import { describe, expect, it } from 'vitest';
import { buildNarrationInput, inferPurposeHint } from '@/lib/ai/build-input';
import type { RepoStructure, FileNode, ImportEdge } from '@/lib/repo/schema';

function file(path: string, loc = 50): FileNode {
  return { path, loc, language: 'ts' };
}

function structure(opts: {
  files: FileNode[];
  edges?: ImportEdge[];
  externals?: RepoStructure['externals'];
}): RepoStructure {
  const files = opts.files;
  return {
    repoUrl: 'https://github.com/acme/demo',
    owner: 'acme',
    name: 'demo',
    commitSha: 'a'.repeat(40),
    defaultBranch: 'main',
    tree: { path: '', name: '', fileCount: 0, loc: 0, children: [] },
    files,
    edges: opts.edges ?? [],
    externals: opts.externals ?? [],
    totals: {
      fileCount: files.length,
      loc: files.reduce((s, f) => s + f.loc, 0),
      parsedFiles: files.length,
      skippedFiles: 0,
    },
  };
}

describe('inferPurposeHint', () => {
  it('returns canonical hints for known dir names', () => {
    expect(inferPurposeHint('tests')).toBe('tests');
    expect(inferPurposeHint('__tests__')).toBe('tests');
    expect(inferPurposeHint('src')).toBe('core');
    expect(inferPurposeHint('lib')).toBe('core');
    expect(inferPurposeHint('scripts')).toBe('scripts');
    expect(inferPurposeHint('migrations')).toBe('migrations');
    expect(inferPurposeHint('api')).toBe('web');
    expect(inferPurposeHint('public')).toBe('assets');
    expect(inferPurposeHint('docs')).toBe('docs');
  });

  it('is case-insensitive', () => {
    expect(inferPurposeHint('Tests')).toBe('tests');
    expect(inferPurposeHint('SRC')).toBe('core');
  });

  it('returns null for unknown names', () => {
    expect(inferPurposeHint('payments')).toBeNull();
    expect(inferPurposeHint('mystery')).toBeNull();
  });
});

describe('buildNarrationInput', () => {
  it('aggregates per-dir totals and sorts by LOC desc', () => {
    const s = structure({
      files: [
        file('src/a.ts', 100),
        file('src/b.ts', 100),
        file('tests/a.test.ts', 50),
        file('docs/intro.md', 10),
      ],
    });
    const input = buildNarrationInput(s);
    expect(input.topLevelDirs.map((d) => d.name)).toEqual(['src', 'tests', 'docs']);
    expect(input.topLevelDirs[0]).toMatchObject({ name: 'src', fileCount: 2, loc: 200 });
  });

  it('attaches purposeHint to each dir', () => {
    const s = structure({
      files: [file('src/a.ts'), file('tests/b.ts'), file('payments/c.ts')],
    });
    const input = buildNarrationInput(s);
    const byName = new Map(input.topLevelDirs.map((d) => [d.name, d.purposeHint]));
    expect(byName.get('src')).toBe('core');
    expect(byName.get('tests')).toBe('tests');
    expect(byName.get('payments')).toBeNull();
  });

  it('strips dir prefix from sample file names', () => {
    const s = structure({
      files: [file('src/auth/session.ts'), file('src/auth/token.ts')],
    });
    const input = buildNarrationInput(s);
    const src = input.topLevelDirs.find((d) => d.name === 'src')!;
    expect(src.sampleFiles).toEqual(['auth/session.ts', 'auth/token.ts']);
  });

  it('prioritizes high-in-degree files in samples', () => {
    const files = [
      file('src/a.ts'),
      file('src/b.ts'),
      file('src/hub.ts'),
      file('src/c.ts'),
      file('src/d.ts'),
      file('src/e.ts'),
      file('src/f.ts'),
      file('src/g.ts'),
    ];
    const edges: ImportEdge[] = [
      { from: 'src/a.ts', to: 'src/hub.ts', kind: 'internal' },
      { from: 'src/b.ts', to: 'src/hub.ts', kind: 'internal' },
      { from: 'src/c.ts', to: 'src/hub.ts', kind: 'internal' },
    ];
    const s = structure({ files, edges });
    const input = buildNarrationInput(s);
    const samples = input.topLevelDirs.find((d) => d.name === 'src')!.sampleFiles;
    expect(samples[0]).toBe('hub.ts');
    expect(samples).toHaveLength(6);
  });

  it('caps top externals at 8', () => {
    const externals = Array.from({ length: 12 }, (_, i) => ({
      name: `pkg-${i}`,
      registry: 'npm' as const,
      refCount: 12 - i,
    }));
    const s = structure({ files: [file('a.ts')], externals });
    const input = buildNarrationInput(s);
    expect(input.topExternals).toHaveLength(8);
    expect(input.topExternals[0]).toBe('pkg-0');
  });

  it('puts root files under the "(root)" bucket', () => {
    const s = structure({ files: [file('README.md', 1), file('package.json', 1)] });
    const input = buildNarrationInput(s);
    const root = input.topLevelDirs.find((d) => d.name === '(root)');
    expect(root).toBeDefined();
    expect(root!.fileCount).toBe(2);
  });
});
