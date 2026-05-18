import { describe, expect, it } from 'vitest';
import { hashStringToInt, mulberry32, seedFromCommit } from '@/lib/seed';

describe('hashStringToInt', () => {
  it('returns a non-negative 32-bit integer', () => {
    const h = hashStringToInt('hello');
    expect(Number.isInteger(h)).toBe(true);
    expect(h).toBeGreaterThanOrEqual(0);
    expect(h).toBeLessThan(2 ** 32);
  });

  it('is deterministic for the same input', () => {
    expect(hashStringToInt('codebase-cartographer'))
      .toBe(hashStringToInt('codebase-cartographer'));
  });

  it('distinguishes single-character differences', () => {
    expect(hashStringToInt('abc')).not.toBe(hashStringToInt('abd'));
  });

  it('hashes the empty string to the FNV-1a offset basis', () => {
    expect(hashStringToInt('')).toBe(0x811c9dc5);
  });

  it('handles unicode without throwing', () => {
    expect(() => hashStringToInt('🗺️ 大陸')).not.toThrow();
    expect(hashStringToInt('🗺️ 大陸')).toBeGreaterThanOrEqual(0);
  });
});

describe('mulberry32', () => {
  it('returns numbers in [0, 1)', () => {
    const rng = mulberry32(42);
    for (let i = 0; i < 1000; i++) {
      const x = rng();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });

  it('produces identical sequences for the same seed', () => {
    const a = mulberry32(12345);
    const b = mulberry32(12345);
    for (let i = 0; i < 10; i++) {
      expect(a()).toBe(b());
    }
  });

  it('produces different sequences for different seeds', () => {
    const a = mulberry32(1);
    const b = mulberry32(2);
    const seqA = Array.from({ length: 10 }, () => a());
    const seqB = Array.from({ length: 10 }, () => b());
    expect(seqA).not.toEqual(seqB);
  });

  it('has reasonable distribution across quartiles', () => {
    const rng = mulberry32(7);
    const buckets = [0, 0, 0, 0];
    const N = 4000;
    for (let i = 0; i < N; i++) {
      buckets[Math.min(3, Math.floor(rng() * 4))]++;
    }
    // Each bucket should land in 15%–35% — generous slack but catches a stuck PRNG.
    for (const b of buckets) {
      expect(b / N).toBeGreaterThan(0.15);
      expect(b / N).toBeLessThan(0.35);
    }
  });
});

describe('seedFromCommit', () => {
  it('produces the same stream for the same commit sha', () => {
    const sha = 'a'.repeat(40);
    const a = seedFromCommit(sha);
    const b = seedFromCommit(sha);
    for (let i = 0; i < 5; i++) {
      expect(a()).toBe(b());
    }
  });

  it('produces different streams for different commit shas', () => {
    const a = seedFromCommit('a'.repeat(40));
    const b = seedFromCommit('b'.repeat(40));
    expect(a()).not.toBe(b());
  });
});
