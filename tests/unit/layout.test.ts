import { describe, expect, it } from 'vitest';
import { computeLayout, VIEWPORT } from '@/lib/repo/layout';
import type { RepoStructure, FileNode, ImportEdge, ExternalDep } from '@/lib/repo/schema';

function file(path: string, loc = 50): FileNode {
  return { path, loc, language: 'ts' };
}

function edge(from: string, to: string, kind: 'internal' | 'external' = 'internal'): ImportEdge {
  return { from, to, kind };
}

function ext(name: string, refCount = 1): ExternalDep {
  return { name, refCount, registry: 'npm' };
}

function makeStructure(opts: {
  files: FileNode[];
  edges?: ImportEdge[];
  externals?: ExternalDep[];
  commitSha?: string;
}): RepoStructure {
  const files = opts.files;
  return {
    repoUrl: 'https://github.com/acme/demo',
    owner: 'acme',
    name: 'demo',
    commitSha: opts.commitSha ?? 'a'.repeat(40),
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

const sampleStructure = makeStructure({
  files: [
    file('src/auth/session.ts', 220),
    file('src/auth/token.ts', 90),
    file('src/auth/login.ts', 60),
    file('src/api/users.ts', 140),
    file('src/api/posts.ts', 130),
    file('src/api/comments.ts', 110),
    file('tests/auth.test.ts', 50),
    file('tests/api.test.ts', 70),
    file('scripts/build.ts', 30),
  ],
  edges: [
    edge('src/auth/login.ts', 'src/auth/session.ts'),
    edge('src/auth/login.ts', 'src/auth/token.ts'),
    edge('src/api/users.ts', 'src/auth/session.ts'),
    edge('src/api/posts.ts', 'src/auth/session.ts'),
    edge('src/api/comments.ts', 'src/auth/session.ts'),
    edge('tests/auth.test.ts', 'src/auth/session.ts'),
    edge('tests/api.test.ts', 'src/api/users.ts'),
    edge('src/auth/session.ts', 'ext:zod', 'external'),
    edge('src/api/users.ts', 'ext:react', 'external'),
  ],
  externals: [ext('zod', 1), ext('react', 1)],
});

describe('computeLayout — determinism', () => {
  it('produces identical output for two runs of the same structure', () => {
    const a = computeLayout(sampleStructure);
    const b = computeLayout(sampleStructure);
    expect(a).toEqual(b);
  });

  it('a different commitSha produces different positions', () => {
    const a = computeLayout(sampleStructure);
    const b = computeLayout(makeStructure({
      files: sampleStructure.files,
      edges: sampleStructure.edges,
      externals: sampleStructure.externals,
      commitSha: 'b'.repeat(40),
    }));
    const aPos = a.settlements.map((s) => `${s.position.x},${s.position.y}`);
    const bPos = b.settlements.map((s) => `${s.position.x},${s.position.y}`);
    expect(aPos).not.toEqual(bPos);
  });
});

describe('computeLayout — viewport bounds', () => {
  it('positions all settlements inside the viewport', () => {
    const layout = computeLayout(sampleStructure);
    for (const s of layout.settlements) {
      expect(s.position.x).toBeGreaterThanOrEqual(0);
      expect(s.position.x).toBeLessThanOrEqual(VIEWPORT.width);
      expect(s.position.y).toBeGreaterThanOrEqual(0);
      expect(s.position.y).toBeLessThanOrEqual(VIEWPORT.height);
    }
  });

  it('positions all foreign ports inside the viewport', () => {
    const layout = computeLayout(sampleStructure);
    for (const p of layout.foreignPorts) {
      expect(p.position.x).toBeGreaterThanOrEqual(0);
      expect(p.position.x).toBeLessThanOrEqual(VIEWPORT.width);
      expect(p.position.y).toBeGreaterThanOrEqual(0);
      expect(p.position.y).toBeLessThanOrEqual(VIEWPORT.height);
    }
  });
});

describe('computeLayout — collision', () => {
  it('keeps settlements at least mostly non-overlapping', () => {
    const layout = computeLayout(sampleStructure);
    let overlaps = 0;
    for (let i = 0; i < layout.settlements.length; i++) {
      for (let j = i + 1; j < layout.settlements.length; j++) {
        const a = layout.settlements[i];
        const b = layout.settlements[j];
        const dx = a.position.x - b.position.x;
        const dy = a.position.y - b.position.y;
        const dist = Math.hypot(dx, dy);
        if (dist < a.size + b.size) overlaps++;
      }
    }
    // d3-force collide is best-effort; allow small tolerance for tight packings
    expect(overlaps).toBeLessThanOrEqual(1);
  });
});

describe('computeLayout — regions', () => {
  it('emits one region per top-level dir', () => {
    const layout = computeLayout(sampleStructure);
    const dirs = new Set(layout.regions.map((r) => r.topLevelDir));
    expect(dirs).toEqual(new Set(['src', 'tests', 'scripts']));
  });

  it('aggregates fileCount and loc per region', () => {
    const layout = computeLayout(sampleStructure);
    const src = layout.regions.find((r) => r.topLevelDir === 'src')!;
    expect(src.fileCount).toBe(6);
    expect(src.loc).toBe(220 + 90 + 60 + 140 + 130 + 110);
  });

  it('clusters same-region settlements closer than cross-region pairs on average', () => {
    const layout = computeLayout(sampleStructure);
    const settlements = layout.settlements;
    const same: number[] = [];
    const cross: number[] = [];
    for (let i = 0; i < settlements.length; i++) {
      for (let j = i + 1; j < settlements.length; j++) {
        const a = settlements[i];
        const b = settlements[j];
        const d = Math.hypot(a.position.x - b.position.x, a.position.y - b.position.y);
        (a.region === b.region ? same : cross).push(d);
      }
    }
    const avg = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;
    expect(avg(same)).toBeLessThan(avg(cross));
  });
});

describe('computeLayout — hubs', () => {
  it('flags top in-degree files as hubs', () => {
    const layout = computeLayout(sampleStructure);
    const hub = layout.settlements.find((s) => s.filePath === 'src/auth/session.ts')!;
    expect(hub.isHub).toBe(true);
    expect(hub.inDegree).toBeGreaterThan(0);
  });

  it('does not flag isolated files as hubs', () => {
    const layout = computeLayout(sampleStructure);
    const lonely = layout.settlements.find((s) => s.filePath === 'scripts/build.ts')!;
    expect(lonely.isHub).toBe(false);
  });
});

describe('computeLayout — foreign ports & roads', () => {
  it('places one foreign port per top-16 external dep', () => {
    const layout = computeLayout(sampleStructure);
    expect(layout.foreignPorts.map((p) => p.packageName).sort()).toEqual(['react', 'zod']);
  });

  it('produces a road for every internal edge plus every external edge with a known port', () => {
    const layout = computeLayout(sampleStructure);
    const internal = sampleStructure.edges.filter((e) => e.kind === 'internal').length;
    const external = sampleStructure.edges.filter((e) => e.kind === 'external').length;
    expect(layout.roads.filter((r) => r.kind === 'internal')).toHaveLength(internal);
    expect(layout.roads.filter((r) => r.kind === 'external')).toHaveLength(external);
  });
});

describe('computeLayout — edge cases', () => {
  it('handles a structure with zero files', () => {
    const layout = computeLayout(makeStructure({ files: [] }));
    expect(layout.settlements).toEqual([]);
    expect(layout.regions).toEqual([]);
    expect(layout.roads).toEqual([]);
  });

  it('handles a structure with no edges', () => {
    const layout = computeLayout(makeStructure({
      files: [file('a.ts'), file('b.ts'), file('c.ts')],
    }));
    expect(layout.settlements).toHaveLength(3);
    expect(layout.roads).toEqual([]);
  });
});
