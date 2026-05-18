import { describe, expect, it } from 'vitest';
import { escapeXml } from '@/lib/render/escape';

describe('escapeXml', () => {
  it('escapes the five XML special characters', () => {
    expect(escapeXml('&')).toBe('&amp;');
    expect(escapeXml('<')).toBe('&lt;');
    expect(escapeXml('>')).toBe('&gt;');
    expect(escapeXml('"')).toBe('&quot;');
    expect(escapeXml("'")).toBe('&apos;');
  });

  it('escapes the ampersand first so existing entities are preserved literally', () => {
    expect(escapeXml('&amp;')).toBe('&amp;amp;');
  });

  it('escapes a payload that would close an SVG text tag', () => {
    expect(escapeXml('</text><script>alert(1)</script>'))
      .toBe('&lt;/text&gt;&lt;script&gt;alert(1)&lt;/script&gt;');
  });

  it('escapes attribute injection attempts', () => {
    expect(escapeXml('" onload="x'))
      .toBe('&quot; onload=&quot;x');
  });

  it('returns plain text unchanged', () => {
    expect(escapeXml('The Quiet Hold of Verdance'))
      .toBe('The Quiet Hold of Verdance');
  });

  it('preserves unicode while escaping XML chars', () => {
    expect(escapeXml('🗺️ <continent>')).toBe('🗺️ &lt;continent&gt;');
  });

  it('returns empty string unchanged', () => {
    expect(escapeXml('')).toBe('');
  });

  it('escapes every special char in a long mixed string', () => {
    const input = `a&b<c>d"e'f`;
    expect(escapeXml(input)).toBe(`a&amp;b&lt;c&gt;d&quot;e&apos;f`);
  });
});
