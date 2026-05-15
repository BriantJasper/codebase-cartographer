import type { BiomeKey } from '@/lib/ai/schema';

/* ============================================================================
   Biome → fill colors + pattern id + ink tint for region labels.
   Palette pulled from real cartographic sources (Ortelius, Mercator) — all
   muted, parchment-friendly, no saturated digital colors.
   ============================================================================ */

export type BiomeConfig = {
  fill: string;
  pattern: string;     // matches a pattern id in patterns.ts
  inkTint: string;
};

export const BIOMES: Record<BiomeKey, BiomeConfig> = {
  forest:      { fill: '#8aa67a', pattern: 'biome-tree-cluster', inkTint: '#3b5a2a' },
  mountain:    { fill: '#9c9388', pattern: 'biome-peaks',        inkTint: '#3a322b' },
  marsh:       { fill: '#8d9a82', pattern: 'biome-reeds',        inkTint: '#2f3a2a' },
  desert:      { fill: '#dac38f', pattern: 'biome-dunes',        inkTint: '#7a5a20' },
  tundra:      { fill: '#cdd2d4', pattern: 'biome-snowflakes',   inkTint: '#3a4045' },
  plains:      { fill: '#cdb978', pattern: 'biome-grass',        inkTint: '#5a4a20' },
  coast:       { fill: '#9bb6c0', pattern: 'biome-waves',        inkTint: '#264a55' },
  volcanic:    { fill: '#9c5a4a', pattern: 'biome-lava',         inkTint: '#2a0e08' },
  archipelago: { fill: '#a8c4b8', pattern: 'biome-isles',        inkTint: '#1f4a3a' },
  wastes:      { fill: '#a89c84', pattern: 'biome-cracks',       inkTint: '#3a322b' },
};

export const PALETTE = {
  parchment: '#f4ecd6',
  parchmentDark: '#e8dcb6',
  parchmentEdge: '#c9b87f',
  ink: '#2a1f14',
  inkSoft: '#5c4a36',
  inkMute: '#7a6a52',
  accent: '#7a3320',
  water: '#5a7c92',
} as const;
