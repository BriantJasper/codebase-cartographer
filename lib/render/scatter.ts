import type { Position } from '@/lib/repo/schema';

/* ============================================================================
   Seeded scatter sampling for biome inner detail and marginalia.

   Every visual decision must be deterministic from the same root PRNG that
   the rest of the renderer uses (mulberry32 seeded from commit SHA), so the
   same (repoUrl, commitSha) always produces the same SVG.

   Two helpers:
   - pointInPolygon: standard ray-cast.
   - jitteredGridInPolygon: sample a coarse grid over the polygon's bounding
     box, jitter each cell center, keep points that fall inside the polygon
     and aren't too close to existing points. Bridson-style Poisson disk is
     overkill for this density; jittered grid + rejection is deterministic
     via the passed RNG and visually close enough to organic.
   ============================================================================ */

export function pointInPolygon(p: Position, polygon: Position[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i]!.x;
    const yi = polygon[i]!.y;
    const xj = polygon[j]!.x;
    const yj = polygon[j]!.y;
    const intersect =
      yi > p.y !== yj > p.y &&
      p.x < ((xj - xi) * (p.y - yi)) / (yj - yi || 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function polygonBounds(polygon: Position[]): { minX: number; minY: number; maxX: number; maxY: number } {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of polygon) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, minY, maxX, maxY };
}

export function jitteredGridInPolygon(
  polygon: Position[],
  targetCount: number,
  minDist: number,
  rng: () => number,
  forbidden: Position[] = [],
  forbiddenRadius = 24,
): Position[] {
  if (targetCount <= 0 || polygon.length < 3) return [];
  const { minX, minY, maxX, maxY } = polygonBounds(polygon);
  const w = maxX - minX;
  const h = maxY - minY;
  if (w <= 0 || h <= 0) return [];

  // Grid sized so we'd fit ~2x targetCount cells, then accept ~half via jitter.
  const cell = Math.max(minDist, Math.sqrt((w * h) / Math.max(targetCount * 2, 1)));
  const cols = Math.max(1, Math.floor(w / cell));
  const rows = Math.max(1, Math.floor(h / cell));

  const points: Position[] = [];
  const minDistSq = minDist * minDist;
  const forbidSq = forbiddenRadius * forbiddenRadius;

  // Iterate in a consistent (row-major) order; cell-jitter is the only
  // randomness, so the output is deterministic given rng.
  for (let r = 0; r < rows && points.length < targetCount; r++) {
    for (let c = 0; c < cols && points.length < targetCount; c++) {
      const jx = (rng() * 0.9 + 0.05) * cell;
      const jy = (rng() * 0.9 + 0.05) * cell;
      const x = minX + c * cell + jx;
      const y = minY + r * cell + jy;
      const p = { x, y };
      if (!pointInPolygon(p, polygon)) continue;

      let tooClose = false;
      for (const q of points) {
        const dx = q.x - x, dy = q.y - y;
        if (dx * dx + dy * dy < minDistSq) { tooClose = true; break; }
      }
      if (tooClose) continue;
      for (const q of forbidden) {
        const dx = q.x - x, dy = q.y - y;
        if (dx * dx + dy * dy < forbidSq) { tooClose = true; break; }
      }
      if (tooClose) continue;
      points.push(p);
    }
  }
  return points;
}
