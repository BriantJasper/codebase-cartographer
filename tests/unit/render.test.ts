import { describe, expect, it } from 'vitest';
import { renderMapSvg } from '@/lib/render/svg';
import type { Layout } from '@/lib/repo/schema';
import type { MapNarration } from '@/lib/ai/schema';

const sampleLayout: Layout = {
  viewport: { width: 1600, height: 1000 },
  regions: [
    {
      topLevelDir: 'src',
      hull: [
        { x: 200, y: 200 }, { x: 600, y: 200 },
        { x: 600, y: 600 }, { x: 200, y: 600 },
      ],
      centroid: { x: 400, y: 400 },
      fileCount: 3,
      loc: 300,
    },
    {
      topLevelDir: 'tests',
      hull: [
        { x: 900, y: 300 }, { x: 1300, y: 300 },
        { x: 1300, y: 700 }, { x: 900, y: 700 },
      ],
      centroid: { x: 1100, y: 500 },
      fileCount: 2,
      loc: 100,
    },
  ],
  settlements: [
    { filePath: 'src/auth/session.ts', region: 'src', position: { x: 350, y: 380 }, size: 16, isHub: true, inDegree: 5, loc: 220 },
    { filePath: 'src/auth/login.ts',   region: 'src', position: { x: 450, y: 420 }, size: 8,  isHub: false, inDegree: 0, loc: 80 },
    { filePath: 'src/api/users.ts',    region: 'src', position: { x: 500, y: 360 }, size: 6,  isHub: false, inDegree: 0, loc: 30 },
    { filePath: 'tests/a.test.ts',     region: 'tests', position: { x: 1000, y: 480 }, size: 9, isHub: false, inDegree: 0, loc: 90 },
    { filePath: 'tests/b.test.ts',     region: 'tests', position: { x: 1200, y: 520 }, size: 9, isHub: false, inDegree: 0, loc: 90 },
  ],
  foreignPorts: [
    { packageName: 'react', position: { x: 100, y: 200 }, refCount: 3 },
    { packageName: 'zod',   position: { x: 1500, y: 800 }, refCount: 2 },
  ],
  roads: [
    { from: { x: 350, y: 380 }, to: { x: 450, y: 420 }, kind: 'internal' },
    // Cross-region long road exercises the dashed-line styling.
    { from: { x: 350, y: 380 }, to: { x: 1100, y: 500 }, kind: 'internal' },
    { from: { x: 350, y: 380 }, to: { x: 100, y: 200 }, kind: 'external' },
  ],
};

const sampleNarration: MapNarration = {
  realmName: 'The Lands of Demo',
  cartouche:
    'A speculative survey of the realm, drawn after the Compact of Branch in the year of the third release.',
  regions: [
    {
      topLevelDir: 'src',
      biomeKey: 'mountain',
      fantasyName: 'The Citadel of Keys',
      flavor: 'Walls of weathered stone, cut by hand from the bedrock and pierced only by the keepers who hold the realm together.',
      iconHint: 'castle',
    },
    {
      topLevelDir: 'tests',
      biomeKey: 'marsh',
      fantasyName: "The Verifier's Marsh",
      flavor: 'A boggy expanse where every traveler must demonstrate their footing before passing on into the highlands beyond.',
      iconHint: 'observatory',
    },
  ],
  hubs: [{ filePath: 'src/auth/session.ts', cityName: 'Keep of Tokens' }],
};

const meta = {
  repoOwner: 'acme',
  repoName: 'demo',
  defaultBranch: 'main',
  commitShortSha: 'a3f1b2c',
};

describe('renderMapSvg', () => {
  it('produces a non-empty SVG string with viewBox and namespace', () => {
    const svg = renderMapSvg({ layout: sampleLayout, narration: sampleNarration, meta });
    expect(svg).toMatch(/^<svg /);
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toContain('viewBox="0 0 1600 1000"');
    expect(svg.trim().endsWith('</svg>')).toBe(true);
  });

  it('embeds biome pattern fills for each region', () => {
    const svg = renderMapSvg({ layout: sampleLayout, narration: sampleNarration, meta });
    expect(svg).toContain('url(#biome-peaks)');     // mountain
    expect(svg).toContain('url(#biome-reeds)');     // marsh
  });

  it('renders region fantasy names', () => {
    const svg = renderMapSvg({ layout: sampleLayout, narration: sampleNarration, meta });
    expect(svg).toContain('The Citadel of Keys');
    expect(svg).toContain('The Verifier&apos;s Marsh');
  });

  it('renders hub city names', () => {
    const svg = renderMapSvg({ layout: sampleLayout, narration: sampleNarration, meta });
    expect(svg).toContain('Keep of Tokens');
  });

  it('renders the cartouche with realm name and repo line', () => {
    const svg = renderMapSvg({ layout: sampleLayout, narration: sampleNarration, meta });
    expect(svg).toContain('The Lands of Demo');
    expect(svg).toContain('acme/demo');
    expect(svg).toContain('a3f1b2c');
  });

  it('renders foreign port labels', () => {
    const svg = renderMapSvg({ layout: sampleLayout, narration: sampleNarration, meta });
    expect(svg).toContain('>react<');
    expect(svg).toContain('>zod<');
  });

  it('renders all 14 icon symbols in defs', () => {
    const svg = renderMapSvg({ layout: sampleLayout, narration: sampleNarration, meta });
    for (const name of [
      'village', 'town', 'city', 'castle', 'tower', 'temple', 'ruin',
      'lighthouse', 'fortress', 'observatory', 'crypt', 'shrine',
      'port', 'compass-rose',
    ]) {
      expect(svg).toContain(`id="icon-${name}"`);
    }
  });

  it('escapes XML-special characters in user/LLM strings', () => {
    const dangerous: MapNarration = {
      ...sampleNarration,
      realmName: 'The <Lands> of "Demo" & Co.',
    };
    const svg = renderMapSvg({ layout: sampleLayout, narration: dangerous, meta });
    expect(svg).not.toContain('<Lands>');
    expect(svg).toContain('&lt;Lands&gt;');
    expect(svg).toContain('&quot;Demo&quot;');
    expect(svg).toContain('&amp; Co.');
  });

  it('is deterministic for a given (layout, narration, meta)', () => {
    const a = renderMapSvg({ layout: sampleLayout, narration: sampleNarration, meta });
    const b = renderMapSvg({ layout: sampleLayout, narration: sampleNarration, meta });
    expect(a).toBe(b);
  });

  it('produces internal and external roads with different stroke styles', () => {
    const svg = renderMapSvg({ layout: sampleLayout, narration: sampleNarration, meta });
    // Internal long-distance roads: medium dashes
    expect(svg).toMatch(/stroke-dasharray="5 4"/);
    // External: sparse dots
    expect(svg).toMatch(/stroke-dasharray="1 5"/);
  });

  it('renders the biome decorations layer', () => {
    const svg = renderMapSvg({ layout: sampleLayout, narration: sampleNarration, meta });
    expect(svg).toContain('id="biome-decorations"');
  });

  it('renders the marginalia layer', () => {
    const svg = renderMapSvg({ layout: sampleLayout, narration: sampleNarration, meta });
    expect(svg).toContain('id="marginalia"');
  });
});
