import { describe, expect, it } from 'vitest';
import { MapNarration, BiomeKey, IconHint } from '@/lib/ai/schema';
import { buildFallbackNarration } from '@/lib/ai/fallback';
import { narrateMapToolSchema } from '@/lib/ai/tool-schema';
import type { NarrationInput } from '@/lib/ai/schema';

const validRegion = {
  topLevelDir: 'src',
  biomeKey: 'mountain',
  fantasyName: 'The Citadel of Keys',
  flavor:
    'Walls of weathered stone, cut by hand from the bedrock and pierced only by the keepers who hold the realm together.',
  iconHint: 'castle',
};

const validNarration = {
  realmName: 'The Lands of Ky',
  cartouche:
    'A speculative survey of the realm, drawn after the Compact of Branch, in the year of the third release.',
  regions: [validRegion],
  hubs: [{ filePath: 'src/auth/session.ts', cityName: 'Keep of Tokens' }],
};

describe('MapNarration zod parsing', () => {
  it('accepts a well-formed narration', () => {
    const result = MapNarration.safeParse(validNarration);
    expect(result.success).toBe(true);
  });

  it('rejects a region with too-short flavor', () => {
    const bad = {
      ...validNarration,
      regions: [{ ...validRegion, flavor: 'too short' }],
    };
    const result = MapNarration.safeParse(bad);
    expect(result.success).toBe(false);
  });

  it('rejects an unknown biomeKey', () => {
    const bad = {
      ...validNarration,
      regions: [{ ...validRegion, biomeKey: 'not-a-biome' }],
    };
    expect(MapNarration.safeParse(bad).success).toBe(false);
  });

  it('rejects an empty regions array', () => {
    const bad = { ...validNarration, regions: [] };
    expect(MapNarration.safeParse(bad).success).toBe(false);
  });

  it('rejects more than 8 hubs', () => {
    const bad = {
      ...validNarration,
      hubs: Array.from({ length: 9 }, (_, i) => ({
        filePath: `f${i}.ts`,
        cityName: `City ${i}`,
      })),
    };
    expect(MapNarration.safeParse(bad).success).toBe(false);
  });

  it('defaults hubs to [] when absent', () => {
    const { hubs: _hubs, ...rest } = validNarration;
    const result = MapNarration.safeParse(rest);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.hubs).toEqual([]);
  });
});

describe('tool schema enums match Zod enums', () => {
  it('biome enum lists agree', () => {
    const enums = (narrateMapToolSchema.properties.regions.items.properties.biomeKey as {
      enum: readonly string[];
    }).enum;
    expect(new Set(enums)).toEqual(new Set(BiomeKey.options));
  });

  it('icon enum lists agree', () => {
    const enums = (narrateMapToolSchema.properties.regions.items.properties.iconHint as {
      enum: readonly string[];
    }).enum;
    expect(new Set(enums)).toEqual(new Set(IconHint.options));
  });
});

describe('buildFallbackNarration', () => {
  function input(dirs: Array<{ name: string; purposeHint?: NarrationInput['topLevelDirs'][number]['purposeHint'] }>): NarrationInput {
    return {
      repoOwner: 'acme',
      repoName: 'demo',
      defaultBranch: 'main',
      totals: { fileCount: 10, loc: 200 },
      topLevelDirs: dirs.map((d) => ({
        name: d.name,
        fileCount: 1,
        loc: 50,
        sampleFiles: [],
        purposeHint: d.purposeHint ?? null,
      })),
      hubFiles: [],
      topExternals: [],
    };
  }

  it('produces a Zod-valid narration covering every input dir', () => {
    const narr = buildFallbackNarration(
      input([
        { name: 'src', purposeHint: 'core' },
        { name: 'tests', purposeHint: 'tests' },
        { name: 'mystery' },
      ]),
    );
    const result = MapNarration.safeParse(narr);
    expect(result.success).toBe(true);
    expect(narr.regions.map((r) => r.topLevelDir)).toEqual(['src', 'tests', 'mystery']);
  });

  it('maps known purpose hints to specific biomes', () => {
    const narr = buildFallbackNarration(
      input([
        { name: 'src', purposeHint: 'core' },
        { name: 'tests', purposeHint: 'tests' },
        { name: 'scripts', purposeHint: 'scripts' },
      ]),
    );
    const byDir = new Map(narr.regions.map((r) => [r.topLevelDir, r.biomeKey]));
    expect(byDir.get('src')).toBe('mountain');
    expect(byDir.get('tests')).toBe('marsh');
    expect(byDir.get('scripts')).toBe('volcanic');
  });

  it('assigns a valid biome and the default icon for unknown dirs', () => {
    // Old contract defaulted everything unhinted to plains; new contract
    // hashes to one of the 10 biomes so unhinted regions don't all look the
    // same. Verify it's deterministic and within the enum.
    const narr = buildFallbackNarration(input([{ name: 'mystery' }]));
    expect(BiomeKey.options).toContain(narr.regions[0]!.biomeKey);
    expect(narr.regions[0]!.iconHint).toBe('village');
    // Determinism: same input → same biome.
    const again = buildFallbackNarration(input([{ name: 'mystery' }]));
    expect(again.regions[0]!.biomeKey).toBe(narr.regions[0]!.biomeKey);
  });

  it('embeds the repo name in the realm name', () => {
    const narr = buildFallbackNarration(input([{ name: 'src', purposeHint: 'core' }]));
    expect(narr.realmName).toContain('Demo');
  });
});
