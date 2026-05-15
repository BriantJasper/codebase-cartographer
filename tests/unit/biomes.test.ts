import { describe, expect, it } from 'vitest';
import { BIOMES } from '@/lib/render/biomes';
import { BiomeKey } from '@/lib/ai/schema';
import { patternDefs } from '@/lib/render/patterns';
import { iconSymbols } from '@/lib/render/icons';
import { escapeXml } from '@/lib/render/escape';

describe('BIOMES', () => {
  it('has a config for every BiomeKey enum member', () => {
    for (const key of BiomeKey.options) {
      const cfg = BIOMES[key];
      expect(cfg).toBeDefined();
      expect(cfg.fill).toMatch(/^#[0-9a-fA-F]{6}$/);
      expect(cfg.pattern).toMatch(/^biome-/);
      expect(cfg.inkTint).toMatch(/^#[0-9a-fA-F]{6}$/);
    }
  });

  it('uses unique pattern ids across biomes', () => {
    const ids = Object.values(BIOMES).map((c) => c.pattern);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('patternDefs', () => {
  it('emits a <pattern> element for every BIOMES.pattern id', () => {
    const defs = patternDefs();
    for (const cfg of Object.values(BIOMES)) {
      expect(defs).toContain(`id="${cfg.pattern}"`);
    }
  });
});

describe('iconSymbols', () => {
  it('emits all 14 named icons', () => {
    const symbols = iconSymbols();
    const expected = [
      'village', 'town', 'city',
      'castle', 'tower', 'temple', 'ruin',
      'lighthouse', 'fortress', 'observatory',
      'crypt', 'shrine',
      'port', 'compass-rose',
    ];
    for (const name of expected) {
      expect(symbols).toContain(`id="icon-${name}"`);
    }
  });
});

describe('escapeXml', () => {
  it('escapes the five XML predefined entities', () => {
    expect(escapeXml('a & b')).toBe('a &amp; b');
    expect(escapeXml('<x>')).toBe('&lt;x&gt;');
    expect(escapeXml('he said "hi"')).toBe('he said &quot;hi&quot;');
    expect(escapeXml("it's")).toBe('it&apos;s');
  });

  it('is idempotent on already-escaped text in the sense that & gets re-escaped (string in, string out)', () => {
    // Document the (correct) behavior: escape once at the boundary; never twice.
    expect(escapeXml('&amp;')).toBe('&amp;amp;');
  });
});
