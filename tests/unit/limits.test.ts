import { describe, expect, it } from 'vitest';
import {
  LIMITS,
  LimitError,
  SOURCE_EXT,
  COUNTABLE_EXT,
  SKIP_DIRS,
  shouldSkipPath,
  extOf,
} from '@/lib/repo/limits';

describe('extOf', () => {
  it('returns the extension with leading dot, lowercased', () => {
    expect(extOf('foo/bar.TS')).toBe('.ts');
    expect(extOf('a/b/c.tsx')).toBe('.tsx');
    expect(extOf('script.JSON')).toBe('.json');
  });

  it('returns empty string for files with no extension', () => {
    expect(extOf('Makefile')).toBe('');
    expect(extOf('src/LICENSE')).toBe('');
  });

  it('returns only the last extension for multi-dotted names', () => {
    expect(extOf('component.test.tsx')).toBe('.tsx');
    expect(extOf('archive.tar.gz')).toBe('.gz');
  });

  it('treats a leading-dot filename like .env as the extension itself', () => {
    // lastIndexOf('.') is 0, so the slice returns the whole string.
    expect(extOf('.env')).toBe('.env');
  });
});

describe('shouldSkipPath', () => {
  it('skips paths that have a skip dir as any segment', () => {
    for (const dir of SKIP_DIRS) {
      expect(shouldSkipPath(`${dir}/foo.ts`)).toBe(true);
      expect(shouldSkipPath(`src/${dir}/foo.ts`)).toBe(true);
    }
  });

  it('does not skip when a skip-dir name appears as a substring of a segment', () => {
    expect(shouldSkipPath('my-node_modules-helper/foo.ts')).toBe(false);
    expect(shouldSkipPath('src/distance.ts')).toBe(false);
  });

  it('skips .min.js and .min.css regardless of path', () => {
    expect(shouldSkipPath('public/jquery.min.js')).toBe(true);
    expect(shouldSkipPath('assets/main.min.css')).toBe(true);
  });

  it('does not skip ordinary source files', () => {
    expect(shouldSkipPath('src/lib/foo.ts')).toBe(false);
    expect(shouldSkipPath('app/page.tsx')).toBe(false);
  });
});

describe('extension sets', () => {
  it('includes the documented source extensions', () => {
    for (const e of ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.py']) {
      expect(SOURCE_EXT.has(e)).toBe(true);
    }
  });

  it('counts md and json as countable but not source', () => {
    expect(COUNTABLE_EXT.has('.md')).toBe(true);
    expect(COUNTABLE_EXT.has('.json')).toBe(true);
    expect(SOURCE_EXT.has('.md')).toBe(false);
    expect(SOURCE_EXT.has('.json')).toBe(false);
  });

  it('SOURCE_EXT is a subset of COUNTABLE_EXT', () => {
    for (const e of SOURCE_EXT) {
      expect(COUNTABLE_EXT.has(e)).toBe(true);
    }
  });
});

describe('LIMITS', () => {
  it('exposes positive numeric ceilings', () => {
    expect(LIMITS.maxTreeEntries).toBeGreaterThan(0);
    expect(LIMITS.maxParsedFiles).toBeGreaterThan(0);
    expect(LIMITS.maxFileBytes).toBeGreaterThan(0);
    expect(LIMITS.maxTotalLoc).toBeGreaterThan(0);
  });

  it('keeps parsedFiles <= treeEntries (you can never parse more than you see)', () => {
    expect(LIMITS.maxParsedFiles).toBeLessThanOrEqual(LIMITS.maxTreeEntries);
  });
});

describe('LimitError', () => {
  it('carries the documented code and message', () => {
    const err = new LimitError('too_large', 'repo is too big');
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(LimitError);
    expect(err.code).toBe('too_large');
    expect(err.message).toBe('repo is too big');
    expect(err.name).toBe('LimitError');
  });

  it('supports all three documented codes', () => {
    for (const code of ['too_large', 'no_source_files', 'truncated'] as const) {
      const err = new LimitError(code, 'x');
      expect(err.code).toBe(code);
    }
  });
});
