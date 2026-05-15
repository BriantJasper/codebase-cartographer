import { PALETTE } from './biomes';

/* ============================================================================
   Hand-drawn-feeling inline SVG icon symbols. Each is referenced via
   <use href="#icon-{name}"> and rendered at viewBox 0 0 32 32. Stroke 1.4px
   round, parchment fill, ink stroke — coherent set across all biomes.

   Three categories:
   - Settlements: village/town/city/hub glyphs placed at file positions.
   - Biome marks: ~12-unit decorative glyphs scattered inside region hulls.
   - Marginalia: ornaments scattered in the empty parchment between regions.
   - Chrome: corner motifs and other border ornaments.
   ============================================================================ */

export type IconName =
  // Settlements
  | 'village' | 'town' | 'city'
  | 'castle' | 'tower' | 'temple' | 'ruin'
  | 'lighthouse' | 'fortress' | 'observatory'
  | 'crypt' | 'shrine'
  | 'hamlet' | 'farmstead' | 'watchpost' | 'chapel' | 'windmill' | 'crossroads'
  | 'port' | 'compass-rose'
  // Biome marks (small decorative glyphs)
  | 'tree-mark' | 'peak-mark' | 'reed-mark' | 'dune-mark' | 'snowflake-mark'
  | 'tussock-mark' | 'wave-mark' | 'lava-vent' | 'isle-mark' | 'crack-mark'
  // Marginalia ornaments
  | 'sea-serpent' | 'kraken' | 'whale' | 'tall-ship'
  | 'lone-mountain' | 'lone-tree' | 'tiny-island'
  | 'ink-blot' | 'curlicue' | 'fleur-de-lis'
  // Chrome corners
  | 'corner-compass' | 'corner-fleur' | 'corner-knot' | 'corner-ouroboros';

const ALL_ICONS: IconName[] = [
  'village', 'town', 'city',
  'castle', 'tower', 'temple', 'ruin',
  'lighthouse', 'fortress', 'observatory',
  'crypt', 'shrine',
  'hamlet', 'farmstead', 'watchpost', 'chapel', 'windmill', 'crossroads',
  'port', 'compass-rose',
  'tree-mark', 'peak-mark', 'reed-mark', 'dune-mark', 'snowflake-mark',
  'tussock-mark', 'wave-mark', 'lava-vent', 'isle-mark', 'crack-mark',
  'sea-serpent', 'kraken', 'whale', 'tall-ship',
  'lone-mountain', 'lone-tree', 'tiny-island',
  'ink-blot', 'curlicue', 'fleur-de-lis',
  'corner-compass', 'corner-fleur', 'corner-knot', 'corner-ouroboros',
];

export function iconSymbols(): string {
  return ALL_ICONS.map(renderIcon).join('');
}

const stroke = PALETTE.ink;
const fill = PALETTE.parchment;
const accent = PALETTE.accent;
const inkSoft = PALETTE.inkSoft;

function renderIcon(name: IconName): string {
  const body = ICON_BODY[name];
  return `<symbol id="icon-${name}" viewBox="0 0 32 32" overflow="visible">${body}</symbol>`;
}

const baseStroke = `stroke="${stroke}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"`;
const thinStroke = `stroke="${stroke}" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"`;
const softStroke = `stroke="${inkSoft}" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round"`;

// Exported so site UI components (components/ornaments/icon.tsx) can embed
// the same SVG bodies as the map artifact. Shape coupling: if you change
// ICON_BODY's value type, the Icon wrapper needs updating too.
export const ICON_BODY: Record<IconName, string> = {
  village: `
    <g ${baseStroke} fill="${fill}">
      <rect x="9" y="18" width="14" height="10"/>
      <path d="M6 19 L16 9 L26 19 Z"/>
      <rect x="14" y="22" width="4" height="6" fill="${stroke}" fill-opacity="0.7"/>
    </g>`,

  town: `
    <g ${baseStroke} fill="${fill}">
      <rect x="3" y="20" width="9" height="8"/>
      <path d="M2 20 L7.5 14 L13 20 Z"/>
      <rect x="14" y="16" width="11" height="12"/>
      <path d="M13 16 L19.5 9 L26 16 Z"/>
      <rect x="26" y="22" width="4" height="6"/>
      <path d="M25 22 L28 18 L31 22 Z"/>
    </g>`,

  city: `
    <g ${baseStroke} fill="${fill}">
      <path d="M3 28 L3 18 L7 18 L7 14 L11 14 L11 18 L15 18 L15 12 L19 12 L19 18 L23 18 L23 14 L27 14 L27 18 L29 18 L29 28 Z"/>
      <rect x="13" y="22" width="3" height="6" fill="${stroke}" fill-opacity="0.7"/>
      <rect x="20" y="22" width="2" height="3" fill="${stroke}" fill-opacity="0.5"/>
      <rect x="6" y="22" width="2" height="2" fill="${stroke}" fill-opacity="0.5"/>
    </g>`,

  castle: `
    <g ${baseStroke} fill="${fill}">
      <path d="M5 28 L5 14 L8 14 L8 11 L11 11 L11 14 L14 14 L14 11 L18 11 L18 14 L21 14 L21 11 L24 11 L24 14 L27 14 L27 28 Z"/>
      <rect x="14" y="20" width="4" height="8" fill="${stroke}" fill-opacity="0.7"/>
      <line x1="11" y1="6" x2="11" y2="11"/>
      <path d="M11 6 L17 8 L11 9 Z" fill="${accent}" stroke="${accent}"/>
    </g>`,

  tower: `
    <g ${baseStroke} fill="${fill}">
      <path d="M11 28 L11 9 L13 9 L13 7 L15 7 L15 9 L17 9 L17 7 L19 7 L19 9 L21 9 L21 28 Z"/>
      <rect x="14" y="14" width="4" height="3" fill="${stroke}" fill-opacity="0.6"/>
      <rect x="14" y="22" width="4" height="6" fill="${stroke}" fill-opacity="0.7"/>
    </g>`,

  temple: `
    <g ${baseStroke} fill="${fill}">
      <path d="M4 13 L16 5 L28 13 Z"/>
      <rect x="6" y="13" width="20" height="3"/>
      <line x1="9" y1="16" x2="9" y2="26"/>
      <line x1="14" y1="16" x2="14" y2="26"/>
      <line x1="18" y1="16" x2="18" y2="26"/>
      <line x1="23" y1="16" x2="23" y2="26"/>
      <rect x="4" y="26" width="24" height="3"/>
    </g>`,

  ruin: `
    <g ${baseStroke} fill="${fill}">
      <path d="M6 28 L6 14 Q6 8 12 8 L13 8" />
      <path d="M19 28 L19 14"/>
      <path d="M19 14 Q19 10 22 9"/>
      <line x1="9" y1="18" x2="13" y2="18"/>
      <rect x="22" y="24" width="4" height="4" fill="${stroke}" fill-opacity="0.4"/>
      <rect x="14" y="26" width="3" height="2" fill="${stroke}" fill-opacity="0.3"/>
    </g>`,

  lighthouse: `
    <g ${baseStroke} fill="${fill}">
      <path d="M12 28 L13 12 L19 12 L20 28 Z"/>
      <rect x="11" y="9" width="10" height="3"/>
      <path d="M14 9 L14 4 L18 4 L18 9"/>
      <circle cx="16" cy="6.5" r="1.4" fill="${accent}" stroke="${accent}"/>
      <line x1="11" y1="2" x2="14" y2="5" stroke="${accent}" stroke-width="0.8"/>
      <line x1="21" y1="2" x2="18" y2="5" stroke="${accent}" stroke-width="0.8"/>
    </g>`,

  fortress: `
    <g ${baseStroke} fill="${fill}">
      <rect x="5" y="10" width="22" height="18"/>
      <rect x="3" y="8" width="5" height="6"/>
      <rect x="24" y="8" width="5" height="6"/>
      <line x1="3" y1="8" x2="3.0001" y2="6"/>
      <line x1="6" y1="8" x2="6.0001" y2="6"/>
      <line x1="24" y1="8" x2="24.0001" y2="6"/>
      <line x1="27" y1="8" x2="27.0001" y2="6"/>
      <rect x="14" y="18" width="4" height="10" fill="${stroke}" fill-opacity="0.7"/>
    </g>`,

  observatory: `
    <g ${baseStroke} fill="${fill}">
      <rect x="6" y="20" width="20" height="8"/>
      <path d="M8 20 Q8 10 16 10 Q24 10 24 20 Z"/>
      <line x1="14" y1="13" x2="22" y2="6" stroke-width="1.6"/>
      <circle cx="22" cy="6" r="1.6" fill="${stroke}"/>
    </g>`,

  crypt: `
    <g ${baseStroke} fill="${fill}">
      <path d="M6 28 L6 14 Q6 6 16 6 Q26 6 26 14 L26 28 Z"/>
      <path d="M11 28 L11 18 Q11 12 16 12 Q21 12 21 18 L21 28" fill="${stroke}" fill-opacity="0.45"/>
      <line x1="16" y1="2" x2="16" y2="6"/>
      <line x1="13" y1="4" x2="19" y2="4"/>
    </g>`,

  shrine: `
    <g ${baseStroke} fill="${fill}">
      <path d="M10 28 L10 14 L16 9 L22 14 L22 28 Z"/>
      <line x1="16" y1="3" x2="16" y2="9"/>
      <line x1="13" y1="6" x2="19" y2="6"/>
      <rect x="14" y="20" width="4" height="8" fill="${stroke}" fill-opacity="0.55"/>
    </g>`,

  hamlet: `
    <g ${baseStroke} fill="${fill}">
      <rect x="6" y="20" width="7" height="8"/>
      <path d="M5 20 L9.5 15 L14 20 Z"/>
      <rect x="16" y="22" width="6" height="6"/>
      <path d="M15 22 L19 18 L23 22 Z"/>
      <rect x="9" y="24" width="2" height="4" fill="${stroke}" fill-opacity="0.6"/>
    </g>`,

  farmstead: `
    <g ${baseStroke} fill="${fill}">
      <rect x="6" y="18" width="11" height="10"/>
      <path d="M5 18 L11.5 11 L18 18 Z"/>
      <rect x="11" y="22" width="3" height="6" fill="${stroke}" fill-opacity="0.6"/>
      <line x1="20" y1="28" x2="20" y2="20"/>
      <line x1="20" y1="20" x2="26" y2="20"/>
      <line x1="22" y1="22" x2="22" y2="26"/>
      <line x1="24" y1="22" x2="24" y2="26"/>
    </g>`,

  watchpost: `
    <g ${baseStroke} fill="${fill}">
      <path d="M12 28 L9 28 L13 12 L19 12 L23 28 L20 28"/>
      <rect x="12" y="12" width="8" height="2"/>
      <rect x="13" y="6" width="6" height="6"/>
      <line x1="14" y1="9" x2="18" y2="9"/>
      <path d="M13 6 L16 3 L19 6"/>
    </g>`,

  chapel: `
    <g ${baseStroke} fill="${fill}">
      <rect x="9" y="16" width="14" height="12"/>
      <path d="M8 16 L16 9 L24 16 Z"/>
      <line x1="16" y1="3" x2="16" y2="9"/>
      <line x1="13" y1="6" x2="19" y2="6"/>
      <rect x="14" y="20" width="4" height="8" fill="${stroke}" fill-opacity="0.6"/>
    </g>`,

  windmill: `
    <g ${baseStroke} fill="${fill}">
      <path d="M12 28 L13 14 L19 14 L20 28 Z"/>
      <circle cx="16" cy="13" r="1.6" fill="${stroke}"/>
      <line x1="16" y1="13" x2="6" y2="6" stroke-width="1.2"/>
      <line x1="16" y1="13" x2="26" y2="6" stroke-width="1.2"/>
      <line x1="16" y1="13" x2="6" y2="20" stroke-width="1.2"/>
      <line x1="16" y1="13" x2="26" y2="20" stroke-width="1.2"/>
    </g>`,

  crossroads: `
    <g ${baseStroke} fill="${fill}">
      <line x1="3" y1="16" x2="29" y2="16" stroke-dasharray="3 2"/>
      <line x1="16" y1="3" x2="16" y2="29" stroke-dasharray="3 2"/>
      <circle cx="16" cy="16" r="3" fill="${fill}"/>
      <rect x="22" y="9" width="6" height="3"/>
      <line x1="22" y1="10.5" x2="20" y2="10.5"/>
    </g>`,

  port: `
    <g ${baseStroke} fill="${fill}">
      <path d="M4 22 L28 22 L24 28 L8 28 Z"/>
      <line x1="16" y1="6" x2="16" y2="22"/>
      <path d="M11 11 L21 11"/>
      <path d="M13 8 L16 5 L19 8"/>
      <path d="M9 22 L8 18 L24 18 L23 22"/>
    </g>`,

  'compass-rose': `
    <g ${baseStroke} fill="${fill}">
      <circle cx="16" cy="16" r="13"/>
      <path d="M16 3 L18 16 L16 29 L14 16 Z" fill="${stroke}" fill-opacity="0.85"/>
      <path d="M3 16 L16 14 L29 16 L16 18 Z" fill="${stroke}" fill-opacity="0.55"/>
      <path d="M16 3 L14 16 L16 29 L18 16 Z" fill="${fill}"/>
      <path d="M3 16 L16 18 L29 16 L16 14 Z" fill="${fill}"/>
      <text x="16" y="2" text-anchor="middle" font-size="3.5" fill="${stroke}" font-family="serif" font-weight="bold">N</text>
    </g>`,

  /* ----- Biome marks (small, sparse glyphs scattered inside region hulls).
     Use currentColor so a wrapper's `color` style tints them to match the
     region's biome ink. ----- */

  'tree-mark': `
    <g stroke="currentColor" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <path d="M16 28 L16 18"/>
      <path d="M10 18 Q16 10 22 18"/>
      <path d="M11 22 Q16 16 21 22"/>
    </g>`,

  'peak-mark': `
    <g stroke="currentColor" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <path d="M5 24 L13 12 L17 18 L21 14 L27 24"/>
      <path d="M11 16 L13 14 L15 16"/>
    </g>`,

  'reed-mark': `
    <g stroke="currentColor" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <line x1="10" y1="28" x2="10" y2="14"/>
      <line x1="14" y1="28" x2="14" y2="11"/>
      <line x1="18" y1="28" x2="18" y2="13"/>
      <line x1="22" y1="28" x2="22" y2="15"/>
      <path d="M9 14 Q10 12 11 14"/>
      <path d="M13 11 Q14 9 15 11"/>
    </g>`,

  'dune-mark': `
    <g stroke="currentColor" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <path d="M3 22 Q10 12 18 18 Q24 22 29 16"/>
      <path d="M5 26 Q12 22 22 24"/>
    </g>`,

  'snowflake-mark': `
    <g stroke="currentColor" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <line x1="16" y1="8" x2="16" y2="24"/>
      <line x1="9" y1="12" x2="23" y2="20"/>
      <line x1="9" y1="20" x2="23" y2="12"/>
    </g>`,

  'tussock-mark': `
    <g stroke="currentColor" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <path d="M8 26 L11 18"/>
      <path d="M11 26 L13 16"/>
      <path d="M14 26 L15 18"/>
      <path d="M18 26 L20 17"/>
      <path d="M22 26 L23 19"/>
    </g>`,

  'wave-mark': `
    <g stroke="currentColor" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <path d="M3 18 Q8 14 13 18 Q18 22 23 18 Q28 14 31 18"/>
      <path d="M6 22 Q11 18 16 22 Q21 26 26 22"/>
    </g>`,

  'lava-vent': `
    <g stroke="currentColor" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <path d="M16 26 L13 18 L19 22 L15 14"/>
      <path d="M14 28 L18 28"/>
    </g>`,

  'isle-mark': `
    <g stroke="currentColor" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <ellipse cx="11" cy="20" rx="6" ry="2.5"/>
      <ellipse cx="22" cy="14" rx="4" ry="1.8"/>
      <path d="M9 17 L13 17"/>
    </g>`,

  'crack-mark': `
    <g stroke="currentColor" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" fill="none">
      <path d="M5 14 L14 18 L11 24 L20 22 L17 28"/>
      <path d="M22 6 L24 12"/>
    </g>`,

  /* ----- Marginalia ornaments (parchment voids between regions) ----- */

  'sea-serpent': `
    <g ${thinStroke} fill="none">
      <path d="M2 22 Q6 14 10 22 Q14 30 18 22 Q22 14 26 22"/>
      <path d="M26 22 L29 19 L29 25 Z" fill="${stroke}"/>
      <circle cx="6" cy="19" r="0.8" fill="${stroke}"/>
      <path d="M3 23 L4.5 21"/>
    </g>`,

  kraken: `
    <g ${thinStroke} fill="none">
      <ellipse cx="16" cy="14" rx="5" ry="4" fill="${fill}"/>
      <circle cx="14" cy="13" r="0.8" fill="${stroke}"/>
      <circle cx="18" cy="13" r="0.8" fill="${stroke}"/>
      <path d="M11 17 Q8 22 4 22"/>
      <path d="M14 18 Q12 24 8 26"/>
      <path d="M18 18 Q20 24 24 26"/>
      <path d="M21 17 Q24 22 28 22"/>
      <path d="M16 18 Q16 26 14 28"/>
    </g>`,

  whale: `
    <g ${thinStroke} fill="${fill}">
      <path d="M3 20 Q10 12 22 14 Q28 15 28 20 Q28 24 22 24 Q10 25 3 20 Z"/>
      <path d="M28 20 L31 16 L31 24 Z"/>
      <circle cx="22" cy="18" r="0.7" fill="${stroke}"/>
      <path d="M16 12 Q16 9 18 9" fill="none"/>
    </g>`,

  'tall-ship': `
    <g ${thinStroke} fill="none">
      <path d="M5 22 L27 22 L24 27 L8 27 Z" fill="${fill}"/>
      <line x1="11" y1="22" x2="11" y2="6"/>
      <line x1="21" y1="22" x2="21" y2="9"/>
      <path d="M11 8 L18 11 L11 14 Z" fill="${fill}"/>
      <path d="M21 11 L26 13 L21 15 Z" fill="${fill}"/>
      <path d="M9 22 L8 19 L24 19 L23 22"/>
    </g>`,

  'lone-mountain': `
    <g ${thinStroke} fill="${fill}">
      <path d="M4 26 L13 10 L18 18 L22 14 L28 26 Z"/>
      <path d="M11 14 L13 12 L15 14"/>
    </g>`,

  'lone-tree': `
    <g ${thinStroke} fill="none">
      <line x1="16" y1="28" x2="16" y2="18"/>
      <path d="M9 18 Q16 6 23 18 Q19 22 16 22 Q13 22 9 18 Z" fill="${fill}"/>
    </g>`,

  'tiny-island': `
    <g ${thinStroke} fill="${fill}">
      <ellipse cx="16" cy="20" rx="11" ry="3.5"/>
      <line x1="14" y1="17" x2="14" y2="13"/>
      <path d="M11 14 L17 14 L17 11"/>
    </g>`,

  'ink-blot': `
    <g fill="${stroke}" fill-opacity="0.55" stroke="none">
      <path d="M14 9 Q19 8 21 13 Q26 14 24 19 Q26 24 21 24 Q18 28 14 25 Q9 26 9 21 Q5 18 8 14 Q9 9 14 9 Z"/>
      <circle cx="22" cy="9" r="0.9"/>
      <circle cx="6" cy="22" r="0.7"/>
    </g>`,

  curlicue: `
    <g ${thinStroke} fill="none">
      <path d="M4 16 Q10 10 16 16 Q22 22 28 16"/>
      <path d="M16 16 Q18 12 22 14"/>
      <circle cx="4" cy="16" r="1" fill="${stroke}"/>
      <circle cx="28" cy="16" r="1" fill="${stroke}"/>
    </g>`,

  'fleur-de-lis': `
    <g ${thinStroke} fill="${fill}">
      <path d="M16 4 Q12 10 12 16 L16 14 L20 16 Q20 10 16 4 Z"/>
      <path d="M8 14 Q10 18 16 18 Q22 18 24 14 Q22 20 16 22 Q10 20 8 14 Z"/>
      <line x1="6" y1="20" x2="26" y2="20" stroke-width="1.2"/>
      <path d="M16 22 L16 28"/>
    </g>`,

  /* ----- Chrome corners ----- */

  'corner-compass': `
    <g ${thinStroke} fill="${fill}">
      <circle cx="16" cy="16" r="9"/>
      <path d="M16 7 L18 16 L16 25 L14 16 Z" fill="${stroke}"/>
      <path d="M7 16 L16 14 L25 16 L16 18 Z" fill="${stroke}" fill-opacity="0.6"/>
      <circle cx="16" cy="16" r="1.4" fill="${stroke}"/>
    </g>`,

  'corner-fleur': `
    <g ${thinStroke} fill="${fill}">
      <path d="M16 6 Q12 11 12 16 L16 14 L20 16 Q20 11 16 6 Z"/>
      <path d="M9 14 Q11 19 16 19 Q21 19 23 14 Q21 21 16 23 Q11 21 9 14 Z"/>
      <line x1="8" y1="22" x2="24" y2="22"/>
    </g>`,

  'corner-knot': `
    <g ${thinStroke} fill="none">
      <path d="M8 8 Q16 4 24 8 Q28 16 24 24 Q16 28 8 24 Q4 16 8 8 Z"/>
      <path d="M11 11 Q16 8 21 11 Q24 16 21 21 Q16 24 11 21 Q8 16 11 11 Z"/>
      <line x1="9" y1="9" x2="23" y2="23"/>
      <line x1="23" y1="9" x2="9" y2="23"/>
    </g>`,

  'corner-ouroboros': `
    <g ${thinStroke} fill="none">
      <circle cx="16" cy="16" r="9"/>
      <path d="M22 12 Q26 16 22 20 L20 18 L24 17 Z" fill="${stroke}"/>
      <path d="M10 12 Q12 10 14 11"/>
      <path d="M10 20 Q12 22 14 21"/>
    </g>`,
};
