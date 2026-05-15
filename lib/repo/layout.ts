import {
  forceSimulation,
  forceLink,
  forceManyBody,
  forceCollide,
  forceX,
  forceY,
  type SimulationNodeDatum,
  type SimulationLinkDatum,
} from 'd3-force';
import type {
  RepoStructure,
  Layout,
  SettlementLayout,
  RegionLayout,
  ForeignPort,
  Road,
  Position,
} from './schema';
import { inDegrees, topLevelDirOf } from './graph';
import { mulberry32, hashStringToInt } from '../seed';

/* ============================================================================
   Layout: turn a RepoStructure into 2-D positions for every settlement,
   region hull, and foreign port. Deterministic given (structure, commitSha):
   d3-force's internal LCG is already deterministic, and we pre-seed initial
   positions from a mulberry32 PRNG keyed on the commit SHA so two runs of the
   same input produce byte-identical output.
   ============================================================================ */

export const VIEWPORT = { width: 1600, height: 1000 } as const;
const PADDING = 80;
const TICKS = 300;

interface Node extends SimulationNodeDatum {
  filePath: string;
  region: string;
  loc: number;
  size: number;
  inDegree: number;
  isHub: boolean;
  anchorX: number;
  anchorY: number;
}

interface Link extends SimulationLinkDatum<Node> {
  source: string | Node;
  target: string | Node;
}

export function computeLayout(structure: RepoStructure): Layout {
  if (structure.files.length === 0) {
    return { viewport: VIEWPORT, regions: [], settlements: [], foreignPorts: [], roads: [] };
  }

  const rng = mulberry32(hashStringToInt(structure.commitSha));
  const degrees = inDegrees(structure);
  const dirAgg = aggregateByDir(structure);
  const anchors = regionAnchors([...dirAgg.keys()]);
  const hubCutoff = hubThreshold(degrees, structure.files.length);

  const fileToNode = new Map<string, Node>();
  const nodes: Node[] = structure.files.map((f) => {
    const region = topLevelDirOf(f.path) || '(root)';
    const anchor = anchors.get(region)!;
    const jitter = 60;
    const inDegree = degrees.get(f.path) ?? 0;
    const isHub = inDegree >= hubCutoff && inDegree > 0;
    const baseSize = settlementSize(f.loc);
    const size = isHub ? Math.max(baseSize, 14) : baseSize;
    const node: Node = {
      filePath: f.path,
      region,
      loc: f.loc,
      size,
      inDegree,
      isHub,
      anchorX: anchor.x,
      anchorY: anchor.y,
      x: anchor.x + (rng() - 0.5) * jitter,
      y: anchor.y + (rng() - 0.5) * jitter,
    };
    fileToNode.set(f.path, node);
    return node;
  });

  const links: Link[] = [];
  for (const e of structure.edges) {
    if (e.kind !== 'internal') continue;
    const source = fileToNode.get(e.from);
    const target = fileToNode.get(e.to);
    if (!source || !target) continue;
    links.push({ source, target });
  }

  const sim = forceSimulation<Node>(nodes)
    .force(
      'link',
      forceLink<Node, Link>(links)
        .strength(0.4)
        .distance((l) => 60 / ((l.target as Node).inDegree + 1) + 30),
    )
    .force('charge', forceManyBody<Node>().strength(-30))
    .force('collide', forceCollide<Node>((d) => d.size + 4))
    .force('x', forceX<Node>((d) => d.anchorX).strength(0.08))
    .force('y', forceY<Node>((d) => d.anchorY).strength(0.08))
    .stop();

  for (let i = 0; i < TICKS; i++) sim.tick();

  scaleToViewport(nodes);

  const settlements: SettlementLayout[] = nodes.map((n) => ({
    filePath: n.filePath,
    region: n.region,
    position: { x: n.x!, y: n.y! },
    size: n.size,
    isHub: n.isHub,
    inDegree: n.inDegree,
    loc: n.loc,
  }));

  const regions = buildRegionLayouts(nodes, dirAgg);
  const foreignPorts = placeForeignPorts(structure);
  const roads = buildRoads(structure, fileToNode, foreignPorts);

  return { viewport: VIEWPORT, regions, settlements, foreignPorts, roads };
}

/* ----------------------------------------------------------------------------
   Helpers
   ---------------------------------------------------------------------------- */

function settlementSize(loc: number): number {
  return Math.max(3, Math.min(28, Math.sqrt(Math.max(0, loc)) * 0.7));
}

function hubThreshold(degrees: Map<string, number>, fileCount: number): number {
  const sorted = [...degrees.values()].filter((d) => d > 0).sort((a, b) => b - a);
  if (sorted.length === 0) return Infinity;
  const slot = Math.max(1, Math.min(8, Math.ceil(fileCount * 0.05)));
  return sorted[Math.min(slot - 1, sorted.length - 1)];
}

function aggregateByDir(structure: RepoStructure): Map<string, { fileCount: number; loc: number }> {
  const out = new Map<string, { fileCount: number; loc: number }>();
  for (const f of structure.files) {
    const d = topLevelDirOf(f.path) || '(root)';
    const cur = out.get(d) ?? { fileCount: 0, loc: 0 };
    cur.fileCount += 1;
    cur.loc += f.loc;
    out.set(d, cur);
  }
  return out;
}

function regionAnchors(dirNames: string[]): Map<string, Position> {
  // Place region anchors on evenly spaced slots around a circle. Previously
  // each angle was hashed directly from the dir name, which often clustered
  // two regions on nearly the same angle and made hulls overlap. Now: sort
  // deterministically by hash, assign slot i/N of 2π, then add a per-repo
  // phase so the layout still varies between repos.
  const cx = VIEWPORT.width / 2;
  const cy = VIEWPORT.height / 2;
  const n = dirNames.length;
  const radius = Math.min(VIEWPORT.width, VIEWPORT.height) * (n <= 3 ? 0.22 : 0.32);
  const sorted = [...dirNames].sort(
    (a, b) => hashStringToInt(a) - hashStringToInt(b),
  );
  const phase = n === 0 ? 0 : (hashStringToInt(sorted.join('|')) / 0xffffffff) * Math.PI * 2;
  const map = new Map<string, Position>();
  sorted.forEach((name, i) => {
    const angle = phase + (i / Math.max(1, n)) * Math.PI * 2;
    map.set(name, { x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius });
  });
  return map;
}

function scaleToViewport(nodes: Node[]): void {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const n of nodes) {
    minX = Math.min(minX, n.x! - n.size);
    maxX = Math.max(maxX, n.x! + n.size);
    minY = Math.min(minY, n.y! - n.size);
    maxY = Math.max(maxY, n.y! + n.size);
  }
  const w = Math.max(1, maxX - minX);
  const h = Math.max(1, maxY - minY);
  const innerW = VIEWPORT.width - PADDING * 2;
  const innerH = VIEWPORT.height - PADDING * 2;
  const scale = Math.min(innerW / w, innerH / h);
  const offsetX = PADDING + (innerW - w * scale) / 2 - minX * scale;
  const offsetY = PADDING + (innerH - h * scale) / 2 - minY * scale;
  for (const n of nodes) {
    n.x = n.x! * scale + offsetX;
    n.y = n.y! * scale + offsetY;
    n.size *= scale;
  }
}

function buildRegionLayouts(
  nodes: Node[],
  dirAgg: Map<string, { fileCount: number; loc: number }>,
): RegionLayout[] {
  const byRegion = new Map<string, Node[]>();
  for (const n of nodes) {
    let bucket = byRegion.get(n.region);
    if (!bucket) {
      bucket = [];
      byRegion.set(n.region, bucket);
    }
    bucket.push(n);
  }
  const out: RegionLayout[] = [];
  for (const [name, members] of byRegion) {
    const positions = members.map((m) => ({ x: m.x!, y: m.y! }));
    const hull = padHull(convexHull(positions), 30);
    const centroid = mean(positions);
    const info = dirAgg.get(name)!;
    out.push({ topLevelDir: name, hull, centroid, fileCount: info.fileCount, loc: info.loc });
  }
  return out;
}

function placeForeignPorts(structure: RepoStructure): ForeignPort[] {
  const externals = structure.externals;
  if (externals.length === 0) return [];
  const top = externals.slice(0, 16);
  const cx = VIEWPORT.width / 2;
  const cy = VIEWPORT.height / 2;
  const rx = VIEWPORT.width / 2 - 30;
  const ry = VIEWPORT.height / 2 - 30;
  return top.map((dep, i) => {
    const angle = (i / top.length) * Math.PI * 2 - Math.PI / 2;
    return {
      packageName: dep.name,
      position: { x: cx + Math.cos(angle) * rx, y: cy + Math.sin(angle) * ry },
      refCount: dep.refCount,
    };
  });
}

function buildRoads(
  structure: RepoStructure,
  fileToNode: Map<string, Node>,
  ports: ForeignPort[],
): Road[] {
  const portByName = new Map(ports.map((p) => [p.packageName, p]));
  const roads: Road[] = [];
  for (const e of structure.edges) {
    const fromN = fileToNode.get(e.from);
    if (!fromN) continue;
    if (e.kind === 'internal') {
      const toN = fileToNode.get(e.to);
      if (!toN) continue;
      roads.push({
        from: { x: fromN.x!, y: fromN.y! },
        to: { x: toN.x!, y: toN.y! },
        kind: 'internal',
      });
    } else {
      const portName = e.to.startsWith('ext:') ? e.to.slice(4) : e.to;
      const port = portByName.get(portName);
      if (!port) continue;
      roads.push({
        from: { x: fromN.x!, y: fromN.y! },
        to: port.position,
        kind: 'external',
      });
    }
  }
  return roads;
}

/* ----------------------------------------------------------------------------
   Geometry
   ---------------------------------------------------------------------------- */

function convexHull(points: Position[]): Position[] {
  if (points.length <= 2) return points.slice();
  const pts = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o: Position, a: Position, b: Position) =>
    (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: Position[] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }
  const upper: Position[] = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }
  upper.pop();
  lower.pop();
  return lower.concat(upper);
}

function padHull(hull: Position[], pad: number): Position[] {
  if (hull.length === 0) return hull;
  const c = mean(hull);
  return hull.map((p) => {
    const dx = p.x - c.x;
    const dy = p.y - c.y;
    const len = Math.hypot(dx, dy);
    if (len === 0) return p;
    return { x: p.x + (dx / len) * pad, y: p.y + (dy / len) * pad };
  });
}

function mean(points: Position[]): Position {
  if (points.length === 0) return { x: 0, y: 0 };
  let x = 0, y = 0;
  for (const p of points) {
    x += p.x;
    y += p.y;
  }
  return { x: x / points.length, y: y / points.length };
}
