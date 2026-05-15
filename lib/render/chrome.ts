import { PALETTE } from './biomes';
import { escapeXml } from './escape';

/* ============================================================================
   Decorative chrome around the map: compass rose, cartouche, scale bar,
   and the double-line border with corner motifs.
   ============================================================================ */

export function compassRose(x: number, y: number, size = 96): string {
  return `<g transform="translate(${x - size / 2},${y - size / 2})">
    <use href="#icon-compass-rose" width="${size}" height="${size}"/>
  </g>`;
}

export function cartouche(opts: {
  x: number;
  y: number;
  width: number;
  realmName: string;
  text: string;
  repoLine: string;
}): string {
  const { x, y, width, realmName, text, repoLine } = opts;
  const padding = 18;
  const titleSize = 26;
  const lineHeight = 16;
  const wrapped = wrapText(text, Math.floor((width - padding * 2) / 7), 4);
  const height = padding * 2 + titleSize + 14 + wrapped.length * lineHeight + 14;

  const lines = wrapped
    .map(
      (line, i) =>
        `<text x="${x + width / 2}" y="${y + padding + titleSize + 28 + i * lineHeight}" text-anchor="middle" font-family="'EB Garamond', 'Cardo', serif" font-style="italic" font-size="14" fill="${PALETTE.inkSoft}">${escapeXml(line)}</text>`,
    )
    .join('');

  const titleY = y + padding + titleSize;
  const ribbonY = titleY - titleSize / 2 + 2;
  const ribbonLen = 20;
  const ribbonLeftX = x + 14;
  const ribbonRightX = x + width - 14;

  return `<g>
    <rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${PALETTE.parchment}" stroke="${PALETTE.ink}" stroke-width="1.6" rx="4"/>
    <rect x="${x + 4}" y="${y + 4}" width="${width - 8}" height="${height - 8}" fill="none" stroke="${PALETTE.ink}" stroke-width="0.6"/>
    <path d="M ${ribbonLeftX} ${ribbonY} l ${ribbonLen} -4 l -4 4 l 4 4 z" fill="${PALETTE.accent}" stroke="${PALETTE.ink}" stroke-width="0.6" opacity="0.85"/>
    <path d="M ${ribbonRightX} ${ribbonY} l ${-ribbonLen} -4 l 4 4 l -4 4 z" fill="${PALETTE.accent}" stroke="${PALETTE.ink}" stroke-width="0.6" opacity="0.85"/>
    <text x="${x + width / 2}" y="${titleY}" text-anchor="middle" font-family="'Cardo', serif" font-size="${titleSize}" fill="${PALETTE.ink}" letter-spacing="2">${escapeXml(realmName)}</text>
    ${lines}
    <text x="${x + width / 2}" y="${y + height - padding}" text-anchor="middle" font-family="'Cardo', serif" font-size="10" fill="${PALETTE.inkMute}" letter-spacing="1.5">${escapeXml(repoLine)}</text>
  </g>`;
}

export function scaleBar(x: number, y: number): string {
  // Five 30-px segments alternating ink/parchment, "100 LOC = 1 league"
  const segW = 30;
  const segments: string[] = [];
  for (let i = 0; i < 5; i++) {
    const fill = i % 2 === 0 ? PALETTE.ink : PALETTE.parchment;
    segments.push(
      `<rect x="${x + i * segW}" y="${y}" width="${segW}" height="6" fill="${fill}" stroke="${PALETTE.ink}" stroke-width="0.8"/>`,
    );
  }
  return `<g>
    ${segments.join('')}
    <text x="${x}" y="${y - 4}" font-family="'Cardo', serif" font-size="10" fill="${PALETTE.inkSoft}" letter-spacing="1">0</text>
    <text x="${x + segW * 5}" y="${y - 4}" text-anchor="end" font-family="'Cardo', serif" font-size="10" fill="${PALETTE.inkSoft}" letter-spacing="1">500 LOC</text>
    <text x="${x + (segW * 5) / 2}" y="${y + 22}" text-anchor="middle" font-family="'EB Garamond', 'Cardo', serif" font-style="italic" font-size="10" fill="${PALETTE.inkMute}">— five leagues —</text>
  </g>`;
}

const BOTTOM_MARGINALIA_PHRASES = [
  'TERRA INCOGNITA · ORBIS NOVUS',
  'HIC SVNT DRACONES',
  'MUNDUS NOVUS · TABULA RASA',
  'MARE TENEBROSUM · SOLE INVICTO',
  'AB ORIENTE LUX · AD OCCASUM PAX',
  'NON PLVS VLTRA',
] as const;

const CORNER_GLYPHS = ['corner-compass', 'corner-fleur', 'corner-ouroboros', 'corner-knot'] as const;

export function mapBorder(
  width: number,
  height: number,
  rng: () => number,
  inset = 22,
): string {
  const cornerSize = 18;
  const cornerOff = inset + 22;

  const cornerGlyph = (cx: number, cy: number, name: string) =>
    `<g transform="translate(${cx - cornerSize / 2},${cy - cornerSize / 2})">
      <use href="#icon-${name}" width="${cornerSize}" height="${cornerSize}"/>
    </g>`;

  const phrase = BOTTOM_MARGINALIA_PHRASES[
    Math.floor(rng() * BOTTOM_MARGINALIA_PHRASES.length)
  ] as string;

  return `<g fill="none" stroke="${PALETTE.ink}">
    <rect x="${inset}" y="${inset}" width="${width - inset * 2}" height="${height - inset * 2}" stroke-width="1.6"/>
    <rect x="${inset + 4}" y="${inset + 4}" width="${width - (inset + 4) * 2}" height="${height - (inset + 4) * 2}" stroke-width="0.5"/>
    <rect x="${inset + 9}" y="${inset + 9}" width="${width - (inset + 9) * 2}" height="${height - (inset + 9) * 2}" stroke-width="0.4" stroke-dasharray="2 4" opacity="0.7"/>
    ${cornerGlyph(cornerOff, cornerOff, CORNER_GLYPHS[0])}
    ${cornerGlyph(width - cornerOff, cornerOff, CORNER_GLYPHS[1])}
    ${cornerGlyph(cornerOff, height - cornerOff, CORNER_GLYPHS[3])}
    ${cornerGlyph(width - cornerOff, height - cornerOff, CORNER_GLYPHS[2])}
    <text x="${width / 2}" y="${height - inset / 2 + 4}" text-anchor="middle" font-family="'Cardo', serif" font-size="9" letter-spacing="6" fill="${PALETTE.inkMute}" stroke="none">${escapeXml(phrase)}</text>
  </g>`;
}

/* ----------------------------------------------------------------------------
   Word-wrap for cartouche body. Naive — splits on whitespace, packs words
   until each line ≤ targetCharsPerLine. Caps total lines.
   ---------------------------------------------------------------------------- */

function wrapText(text: string, charsPerLine: number, maxLines: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if (!current) {
      current = w;
      continue;
    }
    if (current.length + 1 + w.length <= charsPerLine) {
      current += ' ' + w;
    } else {
      lines.push(current);
      if (lines.length === maxLines) return lines;
      current = w;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}
