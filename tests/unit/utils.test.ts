import { describe, expect, it } from 'vitest';
import { shortSha, pluralize } from '@/lib/utils';

describe('shortSha', () => {
  it('truncates a 40-char sha to 7 chars', () => {
    const sha = 'a1b2c3d4e5f6789012345678901234567890abcd';
    expect(shortSha(sha)).toBe('a1b2c3d');
    expect(shortSha(sha)).toHaveLength(7);
  });

  it('returns the input unchanged when shorter than 7 chars', () => {
    expect(shortSha('abc')).toBe('abc');
  });

  it('returns empty string for empty input', () => {
    expect(shortSha('')).toBe('');
  });

  it('handles exactly 7 chars', () => {
    expect(shortSha('1234567')).toBe('1234567');
  });
});

describe('pluralize', () => {
  it('uses the singular form for n=1', () => {
    expect(pluralize(1, 'file')).toBe('1 file');
  });

  it('appends s to singular for n != 1', () => {
    expect(pluralize(0, 'file')).toBe('0 files');
    expect(pluralize(2, 'file')).toBe('2 files');
    expect(pluralize(42, 'file')).toBe('42 files');
  });

  it('uses the explicit plural when provided', () => {
    expect(pluralize(3, 'mouse', 'mice')).toBe('3 mice');
    expect(pluralize(1, 'mouse', 'mice')).toBe('1 mouse');
  });

  it('handles negative numbers as plural (n != 1)', () => {
    expect(pluralize(-1, 'item')).toBe('-1 items');
  });
});
