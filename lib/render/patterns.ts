import { BIOMES, PALETTE } from './biomes';

/* ============================================================================
   SVG <pattern> definitions for each biome. Each pattern is a small tile that
   tiles across the region polygon to give the biome its texture.
   ============================================================================ */

export function patternDefs(): string {
  return [
    treeCluster(),
    peaks(),
    reeds(),
    dunes(),
    snowflakes(),
    grass(),
    waves(),
    lava(),
    isles(),
    cracks(),
  ].join('');
}

const inkSoft = PALETTE.inkSoft;

/* Each pattern: 40x40 tile, hand-drawn-feeling marks. Stroke 1.2px round. */

function treeCluster() {
  const fill = BIOMES.forest.fill;
  return `<pattern id="biome-tree-cluster" patternUnits="userSpaceOnUse" width="44" height="44">
    <rect width="44" height="44" fill="${fill}"/>
    <g stroke="${inkSoft}" stroke-width="1.1" stroke-linecap="round" fill="none">
      <path d="M10 24 L10 30 M6 26 L10 22 L14 26 Z" fill="${inkSoft}" fill-opacity="0.18"/>
      <path d="M28 14 L28 20 M24 16 L28 12 L32 16 Z" fill="${inkSoft}" fill-opacity="0.18"/>
      <path d="M34 32 L34 38 M30 34 L34 30 L38 34 Z" fill="${inkSoft}" fill-opacity="0.18"/>
      <path d="M16 38 L16 42 M13 39 L16 36 L19 39 Z" fill="${inkSoft}" fill-opacity="0.15"/>
    </g>
  </pattern>`;
}

function peaks() {
  const fill = BIOMES.mountain.fill;
  return `<pattern id="biome-peaks" patternUnits="userSpaceOnUse" width="56" height="40">
    <rect width="56" height="40" fill="${fill}"/>
    <g stroke="${inkSoft}" stroke-width="1.1" stroke-linecap="round" fill="none">
      <path d="M4 28 L14 14 L22 22 L30 12 L42 28"/>
      <path d="M16 18 L19 22 M27 16 L30 20"/>
      <path d="M32 36 L40 28 L48 36"/>
    </g>
  </pattern>`;
}

function reeds() {
  const fill = BIOMES.marsh.fill;
  return `<pattern id="biome-reeds" patternUnits="userSpaceOnUse" width="36" height="36">
    <rect width="36" height="36" fill="${fill}"/>
    <g stroke="${inkSoft}" stroke-width="1" stroke-linecap="round" fill="none" opacity="0.7">
      <path d="M8 30 Q8 22 9 16"/>
      <path d="M11 30 Q11 24 12 18"/>
      <path d="M22 32 Q22 24 23 19"/>
      <path d="M25 32 Q25 26 26 21"/>
      <path d="M30 24 Q31 18 31 13"/>
    </g>
  </pattern>`;
}

function dunes() {
  const fill = BIOMES.desert.fill;
  return `<pattern id="biome-dunes" patternUnits="userSpaceOnUse" width="60" height="36">
    <rect width="60" height="36" fill="${fill}"/>
    <g stroke="${inkSoft}" stroke-width="1" stroke-linecap="round" fill="none" opacity="0.55">
      <path d="M0 16 Q15 8 30 16 T60 16"/>
      <path d="M0 28 Q15 22 30 28 T60 28"/>
    </g>
  </pattern>`;
}

function snowflakes() {
  const fill = BIOMES.tundra.fill;
  return `<pattern id="biome-snowflakes" patternUnits="userSpaceOnUse" width="36" height="36">
    <rect width="36" height="36" fill="${fill}"/>
    <g stroke="${inkSoft}" stroke-width="0.9" stroke-linecap="round" opacity="0.55">
      <path d="M10 10 L14 14 M14 10 L10 14"/>
      <path d="M26 22 L30 26 M30 22 L26 26"/>
      <path d="M14 28 L17 31 M17 28 L14 31"/>
    </g>
  </pattern>`;
}

function grass() {
  const fill = BIOMES.plains.fill;
  return `<pattern id="biome-grass" patternUnits="userSpaceOnUse" width="32" height="32">
    <rect width="32" height="32" fill="${fill}"/>
    <g stroke="${inkSoft}" stroke-width="0.9" stroke-linecap="round" fill="none" opacity="0.45">
      <path d="M6 22 L7 18 M9 22 L9 17 M12 22 L11 18"/>
      <path d="M22 28 L23 24 M25 28 L25 23 M28 28 L27 24"/>
    </g>
  </pattern>`;
}

function waves() {
  const fill = BIOMES.coast.fill;
  return `<pattern id="biome-waves" patternUnits="userSpaceOnUse" width="48" height="28">
    <rect width="48" height="28" fill="${fill}"/>
    <g stroke="${PALETTE.water}" stroke-width="1" stroke-linecap="round" fill="none" opacity="0.55">
      <path d="M0 10 Q12 4 24 10 T48 10"/>
      <path d="M0 22 Q12 16 24 22 T48 22"/>
    </g>
  </pattern>`;
}

function lava() {
  const fill = BIOMES.volcanic.fill;
  return `<pattern id="biome-lava" patternUnits="userSpaceOnUse" width="44" height="44">
    <rect width="44" height="44" fill="${fill}"/>
    <g stroke="${PALETTE.ink}" stroke-width="1.1" stroke-linecap="round" fill="none" opacity="0.55">
      <path d="M6 8 L14 18 L10 26 L20 32"/>
      <path d="M28 6 L30 16 L36 22"/>
      <path d="M22 36 L26 28"/>
    </g>
  </pattern>`;
}

function isles() {
  const fill = BIOMES.archipelago.fill;
  return `<pattern id="biome-isles" patternUnits="userSpaceOnUse" width="48" height="32">
    <rect width="48" height="32" fill="${fill}"/>
    <g stroke="${inkSoft}" stroke-width="1" stroke-linecap="round" fill="${inkSoft}" fill-opacity="0.12" opacity="0.7">
      <ellipse cx="12" cy="12" rx="6" ry="3"/>
      <ellipse cx="34" cy="22" rx="7" ry="3.5"/>
      <ellipse cx="22" cy="6" rx="4" ry="2"/>
    </g>
  </pattern>`;
}

function cracks() {
  const fill = BIOMES.wastes.fill;
  return `<pattern id="biome-cracks" patternUnits="userSpaceOnUse" width="44" height="44">
    <rect width="44" height="44" fill="${fill}"/>
    <g stroke="${inkSoft}" stroke-width="0.9" stroke-linecap="round" fill="none" opacity="0.6">
      <path d="M4 12 L12 18 L18 14 L26 22 L36 18"/>
      <path d="M8 30 L18 32 L24 38"/>
    </g>
  </pattern>`;
}
