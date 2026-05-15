import type { Position, RegionLayout, SettlementLayout, ForeignPort } from '@/lib/repo/schema';
import { pointInPolygon } from './scatter';

/* ============================================================================
   Inter-region marginalia layer.

   Fills the empty parchment between regions with antique-cartography
   ornaments — sea creatures near the viewport edge (the "ocean"), lone
   mountains/trees near region borders, ink blots and curlicues in interior
   voids. Placement is seeded so the same map always shows the same
   ornaments.

   Approach:
   1. Build a coarse occupancy grid: each cell is occupied if its center is
      inside a region hull, OR within R px of any settlement / foreign port.
   2. For each unoccupied cell, with seeded probability p, place one ornament
      drawn from a position-weighted pool (edge cells favor sea creatures,
      cells touching occupied cells favor lone-tree/lone-mountain, interior
      cells favor curlicues + ink blots).
   ============================================================================ */

const GRID_COLS = 28;
const GRID_ROWS = 18;
const SETTLEMENT_R = 90;
const PORT_R = 80;
const REGION_CENTROID_R = 110;        // keep ornaments away from region labels
const DEGENERATE_REGION_R = 80;       // tiny regions still claim some space
const ORNAMENT_PROB = 0.22;           // chance per unoccupied cell
const TARGET_MAX_ORNAMENTS = 24;

type OrnamentName =
  | 'sea-serpent' | 'kraken' | 'whale' | 'tall-ship'
  | 'lone-mountain' | 'lone-tree' | 'tiny-island'
  | 'ink-blot' | 'curlicue' | 'fleur-de-lis';

const EDGE_POOL: Array<[OrnamentName, number]> = [
  ['sea-serpent', 3], ['whale', 2], ['tall-ship', 3], ['kraken', 1], ['tiny-island', 2],
];
const BORDER_POOL: Array<[OrnamentName, number]> = [
  ['lone-mountain', 3], ['lone-tree', 3], ['ink-blot', 1], ['tiny-island', 1],
];
const INTERIOR_POOL: Array<[OrnamentName, number]> = [
  ['curlicue', 2], ['fleur-de-lis', 1], ['ink-blot', 2],
];

const ORNAMENT_BASE_SIZE: Record<OrnamentName, number> = {
  'sea-serpent': 60,
  kraken: 52,
  whale: 56,
  'tall-ship': 50,
  'lone-mountain': 46,
  'lone-tree': 38,
  'tiny-island': 44,
  'ink-blot': 30,
  curlicue: 44,
  'fleur-de-lis': 32,
};

function pickWeighted<T>(pool: Array<[T, number]>, rng: () => number): T {
  const total = pool.reduce((s, [, w]) => s + w, 0);
  let r = rng() * total;
  for (const [item, w] of pool) {
    r -= w;
    if (r <= 0) return item;
  }
  return pool[pool.length - 1]![0];
}

export function marginaliaLayer(
  viewport: { width: number; height: number },
  regions: RegionLayout[],
  settlements: SettlementLayout[],
  ports: ForeignPort[],
  rng: () => number,
): string {
  const { width, height } = viewport;
  const cellW = width / GRID_COLS;
  const cellH = height / GRID_ROWS;
  const edgeBand = Math.min(width, height) * 0.10;

  // Mark each cell occupied by region/settlement/port/centroid.
  const occupied: boolean[][] = Array.from({ length: GRID_ROWS }, () =>
    Array.from({ length: GRID_COLS }, () => false),
  );
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const cx = (c + 0.5) * cellW;
      const cy = (r + 0.5) * cellH;
      let blocked = false;
      for (const region of regions) {
        // Polygons with 3+ points use proper inside-test; degenerate regions
        // (1-2 settlements) still claim a small disc so their floating label
        // and small-disc renderer don't get crowded by ornaments.
        if (region.hull.length >= 3) {
          if (pointInPolygon({ x: cx, y: cy }, region.hull)) { blocked = true; break; }
        } else {
          const dx = region.centroid.x - cx, dy = region.centroid.y - cy;
          if (dx * dx + dy * dy < DEGENERATE_REGION_R * DEGENERATE_REGION_R) { blocked = true; break; }
        }
        // Always keep a buffer around the centroid so the region label has
        // breathing room.
        const dxc = region.centroid.x - cx, dyc = region.centroid.y - cy;
        if (dxc * dxc + dyc * dyc < REGION_CENTROID_R * REGION_CENTROID_R) {
          blocked = true; break;
        }
      }
      if (!blocked) {
        for (const s of settlements) {
          const dx = s.position.x - cx, dy = s.position.y - cy;
          if (dx * dx + dy * dy < SETTLEMENT_R * SETTLEMENT_R) { blocked = true; break; }
        }
      }
      if (!blocked) {
        for (const p of ports) {
          const dx = p.position.x - cx, dy = p.position.y - cy;
          if (dx * dx + dy * dy < PORT_R * PORT_R) { blocked = true; break; }
        }
      }
      occupied[r]![c] = blocked;
    }
  }

  type Placement = { name: OrnamentName; x: number; y: number; size: number; rot: number; opacity: number };
  const placements: Placement[] = [];

  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (occupied[r]![c]) continue;
      if (placements.length >= TARGET_MAX_ORNAMENTS) break;
      if (rng() > ORNAMENT_PROB) continue;

      const cx = (c + 0.5) * cellW + (rng() - 0.5) * cellW * 0.6;
      const cy = (r + 0.5) * cellH + (rng() - 0.5) * cellH * 0.6;

      // Position class
      const nearEdge =
        cx < edgeBand || cy < edgeBand || cx > width - edgeBand || cy > height - edgeBand;
      const touchesOccupied =
        (r > 0 && occupied[r - 1]![c]) ||
        (r < GRID_ROWS - 1 && occupied[r + 1]![c]) ||
        (c > 0 && occupied[r]![c - 1]) ||
        (c < GRID_COLS - 1 && occupied[r]![c + 1]);

      const pool = nearEdge ? EDGE_POOL : touchesOccupied ? BORDER_POOL : INTERIOR_POOL;
      const name = pickWeighted(pool, rng);
      const baseSize = ORNAMENT_BASE_SIZE[name];
      const size = baseSize * (0.7 + rng() * 0.5);
      const rot = (rng() - 0.5) * 30;
      const opacity = 0.45 + rng() * 0.35;
      placements.push({ name, x: cx, y: cy, size, rot, opacity });
    }
  }

  return `<g id="marginalia">${placements
    .map((p) => {
      const x = p.x - p.size / 2;
      const y = p.y - p.size / 2;
      return `<g transform="rotate(${p.rot.toFixed(1)} ${p.x.toFixed(1)} ${p.y.toFixed(1)})" opacity="${p.opacity.toFixed(2)}">
        <use href="#icon-${p.name}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${p.size.toFixed(1)}" height="${p.size.toFixed(1)}"/>
      </g>`;
    })
    .join('')}</g>`;
}
