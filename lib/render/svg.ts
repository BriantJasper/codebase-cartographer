import type { Layout, SettlementLayout, RegionLayout, ForeignPort, Road, Position } from '@/lib/repo/schema';
import type { MapNarration, RegionNarration, IconHint, BiomeKey } from '@/lib/ai/schema';
import { BIOMES, PALETTE } from './biomes';
import { iconSymbols, type IconName } from './icons';
import { patternDefs } from './patterns';
import { compassRose, cartouche, scaleBar, mapBorder } from './chrome';
import { escapeXml } from './escape';
import { mulberry32, hashStringToInt } from '@/lib/seed';
import { jitteredGridInPolygon } from './scatter';
import { marginaliaLayer } from './marginalia';

export type RenderInput = {
  layout: Layout;
  narration: MapNarration;
  meta: {
    repoOwner: string;
    repoName: string;
    commitShortSha: string;
    defaultBranch: string;
  };
};

/* ============================================================================
   Compose the final SVG. Layers, back to front:
     1. Parchment background + tea stains + grain
     2. Region polygons with biome patterns
     3. Biome inner detail (scattered glyphs inside hulls)
     4. Roads (internal halo + dashes, external dashes)
     5. Settlements with icons
     6. Foreign ports
     7. Marginalia ornaments in inter-region voids
     8. Region labels (centroids)
     9. Hub city labels
    10. Chrome — compass, scale, cartouche, border
   ============================================================================ */

export function renderMapSvg(input: RenderInput): string {
  const { layout, narration, meta } = input;
  const { width, height } = layout.viewport;
  const rng = mulberry32(hashStringToInt(meta.commitShortSha + meta.repoName));

  const regionByDir = new Map(narration.regions.map((r) => [r.topLevelDir, r]));
  const cityByPath = new Map(narration.hubs.map((h) => [h.filePath, h.cityName]));

  const innerLayers = [
    backgroundLayer(width, height, rng),
    regionsLayer(layout.regions, regionByDir),
    biomeDecorationsLayer(layout.regions, layout.settlements, regionByDir, rng),
    roadsLayer(layout.roads, rng),
    settlementsLayer(layout.settlements, regionByDir, meta.commitShortSha),
    portsLayer(layout.foreignPorts),
    marginaliaLayer(layout.viewport, layout.regions, layout.settlements, layout.foreignPorts, rng),
    regionLabelsLayer(layout.regions, regionByDir),
    hubLabelsLayer(layout.settlements, regionByDir, cityByPath),
    chromeLayer(width, height, narration, meta, rng),
  ].join('\n');

  const title = escapeXml(narration.realmName);
  const desc = escapeXml(narration.cartouche);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-labelledby="map-title map-desc" font-family="'Cardo', 'EB Garamond', serif">
<title id="map-title">${title}</title>
<desc id="map-desc">${desc}</desc>
${defs(rng)}
${innerLayers}
</svg>`;
}

/* ----------------------------------------------------------------------------
   <defs>: filter, patterns, icon symbols, tea-stain gradients
   ---------------------------------------------------------------------------- */

function defs(rng: () => number): string {
  // Seed the fractal noise from the per-render RNG so the parchment grain
  // varies across maps instead of all sharing the same hand-set pattern.
  const grainSeed = Math.floor(rng() * 1000);
  return `<defs>
    <filter id="parchment-grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="${grainSeed}"/>
      <feColorMatrix values="0 0 0 0 0.16  0 0 0 0 0.12  0 0 0 0 0.08  0 0 0 0.18 0"/>
      <feComposite in2="SourceGraphic" operator="in"/>
      <feBlend in="SourceGraphic" in2="grain" mode="multiply"/>
    </filter>
    <radialGradient id="vignette" cx="50%" cy="50%" r="70%">
      <stop offset="60%" stop-color="${PALETTE.parchment}" stop-opacity="0"/>
      <stop offset="100%" stop-color="${PALETTE.ink}" stop-opacity="0.18"/>
    </radialGradient>
    ${teaStainGradients(rng)}
    ${patternDefs()}
    ${iconSymbols()}
  </defs>`;
}

function teaStainGradients(rng: () => number): string {
  return Array.from({ length: 4 }, (_, i) => {
    const hue = ['#a87a3a', '#8a5a2a', '#6a4a20', '#a87a3a'][i];
    return `<radialGradient id="tea-stain-${i}" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="${hue}" stop-opacity="${0.10 + rng() * 0.05}"/>
      <stop offset="60%" stop-color="${hue}" stop-opacity="0.04"/>
      <stop offset="100%" stop-color="${hue}" stop-opacity="0"/>
    </radialGradient>`;
  }).join('');
}

/* ----------------------------------------------------------------------------
   Layers
   ---------------------------------------------------------------------------- */

function backgroundLayer(width: number, height: number, rng: () => number): string {
  const stains = Array.from({ length: 4 }, (_, i) => {
    const cx = rng() * width;
    const cy = rng() * height;
    const r = 80 + rng() * 200;
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#tea-stain-${i})"/>`;
  }).join('');

  return `<g id="background">
    <rect width="${width}" height="${height}" fill="${PALETTE.parchment}"/>
    <rect width="${width}" height="${height}" fill="${PALETTE.parchmentDark}" opacity="0.12" filter="url(#parchment-grain)"/>
    ${stains}
    <rect width="${width}" height="${height}" fill="url(#vignette)"/>
  </g>`;
}

function regionsLayer(
  regions: RegionLayout[],
  byDir: Map<string, RegionNarration>,
): string {
  return `<g id="regions">${regions
    .map((r) => {
      const narration = byDir.get(r.topLevelDir);
      const biome = narration ? BIOMES[narration.biomeKey] : BIOMES.plains;
      // Degenerate hulls (1-2 settlements) can't form a visible polygon —
      // draw a stylized small disc around the centroid so the region still
      // reads as terrain rather than orphan label.
      if (r.hull.length < 3) {
        const cx = r.centroid.x.toFixed(2);
        const cy = r.centroid.y.toFixed(2);
        const radius = 60;
        return `<g>
          <circle cx="${cx}" cy="${cy}" r="${radius}" fill="${biome.fill}" stroke="${PALETTE.ink}" stroke-width="2" opacity="0.92"/>
          <circle cx="${cx}" cy="${cy}" r="${radius}" fill="url(#${biome.pattern})" stroke="none" opacity="0.55"/>
        </g>`;
      }
      const points = r.hull.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
      return `<g>
        <polygon points="${points}" fill="${biome.fill}" stroke="${PALETTE.ink}" stroke-width="2" stroke-linejoin="round" opacity="0.92"/>
        <polygon points="${points}" fill="url(#${biome.pattern})" stroke="none" opacity="0.55"/>
      </g>`;
    })
    .join('')}</g>`;
}

function roadsLayer(roads: Road[], _rng: () => number): string {
  if (roads.length === 0) return '<g id="roads"/>';

  // Split internal roads into "short" (within or near a single region) and
  // "long" (cross-region). Long ones carry the visual story — module talks
  // to module — and stay prominent. Short ones add detail but were drowning
  // the map at 0.78 opacity, so we draw them much lighter.
  const internalAll = roads.filter((r) => r.kind === 'internal');
  const external = roads.filter((r) => r.kind === 'external');
  const CROSS_REGION_DIST = 220;
  const internalLong: Road[] = [];
  const internalShort: Road[] = [];
  for (const r of internalAll) {
    const len = Math.hypot(r.to.x - r.from.x, r.to.y - r.from.y);
    (len >= CROSS_REGION_DIST ? internalLong : internalShort).push(r);
  }

  const shortPaths = internalShort
    .map((r) => `<path d="${curve(r)}" fill="none" stroke="${PALETTE.inkSoft}" stroke-width="0.9" stroke-linecap="round" opacity="0.22"/>`)
    .join('');
  const longHalo = internalLong
    .map((r) => `<path d="${curve(r)}" fill="none" stroke="${PALETTE.inkSoft}" stroke-width="2.2" stroke-linecap="round" opacity="0.10"/>`)
    .join('');
  const longPaths = internalLong
    .map((r) => `<path d="${curve(r)}" fill="none" stroke="${PALETTE.inkSoft}" stroke-width="1.2" stroke-dasharray="5 4" stroke-linecap="round" opacity="0.42"/>`)
    .join('');
  const externalPaths = external
    .map((r) => {
      const path = `<path d="${curve(r)}" fill="none" stroke="${PALETTE.accent}" stroke-width="1" stroke-dasharray="1 5" stroke-linecap="round" opacity="0.45"/>`;
      const ticks = waypointTicks(r);
      return path + ticks;
    })
    .join('');
  return `<g id="roads">${shortPaths}${longHalo}${longPaths}${externalPaths}</g>`;
}

function curve(r: Road): string {
  const mx = (r.from.x + r.to.x) / 2;
  const my = (r.from.y + r.to.y) / 2;
  const dx = r.to.x - r.from.x;
  const dy = r.to.y - r.from.y;
  const len = Math.hypot(dx, dy);
  // Per-road jitter seeded from endpoints so each road gets a distinct curve
  // but renders identically across runs.
  const jitterRng = mulberry32(hashStringToInt(`${r.from.x.toFixed(0)}:${r.from.y.toFixed(0)}:${r.to.x.toFixed(0)}:${r.to.y.toFixed(0)}`));
  const offsetFactor = 0.05 + jitterRng() * 0.08;
  const offset = Math.min(20, len * offsetFactor);
  const sign = jitterRng() < 0.5 ? -1 : 1;
  const nx = -dy / (len || 1);
  const ny = dx / (len || 1);
  const cx = mx + nx * offset * sign;
  const cy = my + ny * offset * sign;
  return `M ${r.from.x.toFixed(2)} ${r.from.y.toFixed(2)} Q ${cx.toFixed(2)} ${cy.toFixed(2)} ${r.to.x.toFixed(2)} ${r.to.y.toFixed(2)}`;
}

// Trade-route waypoint ticks: small perpendicular marks every ~60px along
// long external roads. Transforms abstract dashed lines into "this is a route
// with stops along the way".
function waypointTicks(r: Road): string {
  const dx = r.to.x - r.from.x;
  const dy = r.to.y - r.from.y;
  const len = Math.hypot(dx, dy);
  if (len < 220) return '';
  const nx = -dy / len;
  const ny = dx / len;
  const step = 60;
  const ticks: string[] = [];
  for (let d = step; d < len - 20; d += step) {
    const t = d / len;
    const px = r.from.x + dx * t;
    const py = r.from.y + dy * t;
    const x1 = px + nx * 3, y1 = py + ny * 3;
    const x2 = px - nx * 3, y2 = py - ny * 3;
    ticks.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${PALETTE.accent}" stroke-width="0.8" opacity="0.7"/>`);
  }
  return ticks.join('');
}

/* ----------------------------------------------------------------------------
   Biome inner detail. Inside each region polygon we scatter individual
   decorative glyphs (trees in forests, peaks in mountains, dunes in deserts).
   Density is tied to file count so dense regions feel busier than sparse
   ones, and placement avoids settlements via a forbidden-zone radius.
   ---------------------------------------------------------------------------- */

const BIOME_GLYPH: Record<BiomeKey, string> = {
  forest: 'tree-mark',
  mountain: 'peak-mark',
  marsh: 'reed-mark',
  desert: 'dune-mark',
  tundra: 'snowflake-mark',
  plains: 'tussock-mark',
  coast: 'wave-mark',
  volcanic: 'lava-vent',
  archipelago: 'isle-mark',
  wastes: 'crack-mark',
};

function biomeDecorationsLayer(
  regions: RegionLayout[],
  settlements: SettlementLayout[],
  byDir: Map<string, RegionNarration>,
  rng: () => number,
): string {
  const parts: string[] = [];
  for (const region of regions) {
    const narration = byDir.get(region.topLevelDir);
    if (!narration) continue;
    const glyph = BIOME_GLYPH[narration.biomeKey];
    const targetCount = Math.max(8, Math.min(60, Math.round(region.fileCount * 1.2)));
    const settlementsInRegion = settlements
      .filter((s) => s.region === region.topLevelDir)
      .map((s): Position => s.position);
    const points = jitteredGridInPolygon(
      region.hull,
      targetCount,
      28,
      rng,
      settlementsInRegion,
      28,
    );
    const ink = BIOMES[narration.biomeKey].inkTint;
    for (const p of points) {
      const size = 14 + rng() * 6;
      const rot = (rng() - 0.5) * 36;
      const opacity = 0.55 + rng() * 0.30;
      const x = p.x - size / 2, y = p.y - size / 2;
      parts.push(
        `<g transform="rotate(${rot.toFixed(1)} ${p.x.toFixed(1)} ${p.y.toFixed(1)})" opacity="${opacity.toFixed(2)}" style="color:${ink}">
          <use href="#icon-${glyph}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${size.toFixed(1)}" height="${size.toFixed(1)}"/>
        </g>`,
      );
    }
  }
  return `<g id="biome-decorations">${parts.join('')}</g>`;
}

function settlementsLayer(
  settlements: SettlementLayout[],
  byDir: Map<string, RegionNarration>,
  commitShortSha: string,
): string {
  return `<g id="settlements">${settlements
    .map((s) => {
      const tier = settlementTier(s);
      const narration = byDir.get(s.region);
      const biome = narration?.biomeKey;
      // Per-settlement RNG seeded from file path + commit. Same input always
      // yields the same glyph + jitter; different settlements diverge.
      const sRng = mulberry32(hashStringToInt(`${s.filePath}:${commitShortSha}`));
      const iconName = pickIcon(tier, narration?.iconHint, biome, sRng);
      if (tier === 'dot') {
        return `<circle cx="${s.position.x.toFixed(2)}" cy="${s.position.y.toFixed(2)}" r="${Math.max(2, s.size * 0.55).toFixed(2)}" fill="${PALETTE.ink}" stroke="${PALETTE.parchment}" stroke-width="0.8"/>`;
      }
      const iconSize = tier === 'hub' ? 30 : tier === 'city' ? 26 : tier === 'town' ? 21 : 17;
      // Jitter rotation ±4° and scale ±8% so identical glyphs don't read
      // identically. Both seeded — deterministic per settlement.
      const rot = (sRng() - 0.5) * 8;
      const scale = 0.92 + sRng() * 0.16;
      const ix = s.position.x - iconSize / 2;
      const iy = s.position.y - iconSize / 2;
      return `<g transform="rotate(${rot.toFixed(2)} ${s.position.x.toFixed(2)} ${s.position.y.toFixed(2)})">
        <g transform="translate(${s.position.x.toFixed(2)} ${s.position.y.toFixed(2)}) scale(${scale.toFixed(3)}) translate(${(-s.position.x).toFixed(2)} ${(-s.position.y).toFixed(2)})">
          <use href="#icon-${iconName}" x="${ix.toFixed(2)}" y="${iy.toFixed(2)}" width="${iconSize}" height="${iconSize}"/>
        </g>
      </g>`;
    })
    .join('')}</g>`;
}

type SettlementTier = 'dot' | 'village' | 'town' | 'city' | 'hub';

function settlementTier(s: SettlementLayout): SettlementTier {
  if (s.isHub) return 'hub';
  if (s.loc >= 500) return 'city';
  if (s.loc >= 150) return 'town';
  if (s.loc >= 20) return 'village';
  return 'dot';
}

// Per-(tier, biome) glyph pools. Weights are intentionally uneven so each
// region feels biased toward a few characteristic glyphs but still mixes.
const VILLAGE_POOL_BY_BIOME: Record<BiomeKey, Array<[IconName, number]>> = {
  forest:      [['hamlet', 3], ['farmstead', 2], ['village', 2], ['chapel', 1]],
  mountain:    [['watchpost', 3], ['hamlet', 2], ['chapel', 1], ['village', 1]],
  marsh:       [['hamlet', 3], ['watchpost', 2], ['village', 2], ['shrine', 1]],
  desert:      [['hamlet', 3], ['shrine', 2], ['crossroads', 1], ['village', 1]],
  tundra:      [['hamlet', 3], ['watchpost', 2], ['shrine', 1], ['village', 1]],
  plains:      [['village', 3], ['farmstead', 3], ['windmill', 2], ['hamlet', 2], ['crossroads', 1]],
  coast:       [['hamlet', 2], ['village', 2], ['lighthouse', 1], ['port', 1]],
  volcanic:    [['watchpost', 2], ['shrine', 1], ['hamlet', 1], ['village', 1]],
  archipelago: [['hamlet', 2], ['village', 2], ['port', 1], ['lighthouse', 1]],
  wastes:      [['ruin', 3], ['hamlet', 1], ['watchpost', 1], ['shrine', 1]],
};

const TOWN_POOL_BY_BIOME: Record<BiomeKey, Array<[IconName, number]>> = {
  forest:      [['town', 3], ['chapel', 2], ['fortress', 1]],
  mountain:    [['fortress', 3], ['watchpost', 2], ['town', 2]],
  marsh:       [['town', 3], ['observatory', 1], ['shrine', 1]],
  desert:      [['town', 2], ['fortress', 2], ['shrine', 1]],
  tundra:      [['town', 2], ['fortress', 2], ['observatory', 1]],
  plains:      [['town', 3], ['windmill', 2], ['fortress', 1], ['crossroads', 1]],
  coast:       [['port', 3], ['town', 2], ['lighthouse', 2]],
  volcanic:    [['fortress', 3], ['town', 1], ['tower', 1]],
  archipelago: [['port', 2], ['town', 2], ['lighthouse', 1]],
  wastes:      [['ruin', 3], ['fortress', 1], ['town', 1]],
};

const CITY_POOL_BY_BIOME: Record<BiomeKey, Array<[IconName, number]>> = {
  forest:      [['city', 3], ['castle', 1], ['temple', 1]],
  mountain:    [['castle', 3], ['fortress', 2], ['city', 1]],
  marsh:       [['city', 2], ['observatory', 2], ['temple', 1]],
  desert:      [['city', 2], ['temple', 2], ['fortress', 1]],
  tundra:      [['city', 2], ['observatory', 2], ['crypt', 1]],
  plains:      [['city', 3], ['castle', 2], ['temple', 1]],
  coast:       [['city', 2], ['port', 2], ['lighthouse', 2], ['fortress', 1]],
  volcanic:    [['fortress', 3], ['castle', 2], ['tower', 1]],
  archipelago: [['city', 2], ['port', 2], ['lighthouse', 1]],
  wastes:      [['ruin', 3], ['crypt', 2], ['city', 1]],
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

function pickIcon(
  tier: SettlementTier,
  hint: IconHint | undefined,
  biome: BiomeKey | undefined,
  rng: () => number,
): IconName {
  if (tier === 'hub') return (hint as IconName) ?? 'castle';
  const b: BiomeKey = biome ?? 'plains';
  if (tier === 'city') return pickWeighted(CITY_POOL_BY_BIOME[b], rng);
  if (tier === 'town') return pickWeighted(TOWN_POOL_BY_BIOME[b], rng);
  if (tier === 'village') return pickWeighted(VILLAGE_POOL_BY_BIOME[b], rng);
  return 'village';
}

function portsLayer(ports: ForeignPort[]): string {
  return `<g id="foreign-ports">${ports
    .map((p) => {
      const size = Math.min(34, 18 + p.refCount * 2);
      const x = p.position.x - size / 2;
      const y = p.position.y - size / 2;
      return `<g>
        <use href="#icon-port" x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${size}" height="${size}"/>
        <text x="${p.position.x.toFixed(2)}" y="${(p.position.y + size / 2 + 12).toFixed(2)}" text-anchor="middle" font-family="'EB Garamond', 'Cardo', serif" font-style="italic" font-size="11" fill="${PALETTE.accent}">${escapeXml(p.packageName)}</text>
      </g>`;
    })
    .join('')}</g>`;
}

function regionLabelsLayer(
  regions: RegionLayout[],
  byDir: Map<string, RegionNarration>,
): string {
  return `<g id="region-labels">${regions
    .map((r) => {
      const narration = byDir.get(r.topLevelDir);
      const fantasyName = narration?.fantasyName ?? r.topLevelDir;
      const ink = narration ? BIOMES[narration.biomeKey].inkTint : PALETTE.ink;
      return `<g transform="translate(${r.centroid.x.toFixed(2)},${r.centroid.y.toFixed(2)})" text-anchor="middle">
        <text y="-2" font-family="'Cardo', serif" font-size="22" fill="${ink}" letter-spacing="2" font-weight="600" stroke="${PALETTE.parchment}" stroke-width="3" paint-order="stroke">${escapeXml(fantasyName)}</text>
        <text y="-2" font-family="'Cardo', serif" font-size="22" fill="${ink}" letter-spacing="2" font-weight="600">${escapeXml(fantasyName)}</text>
        <text y="14" font-family="'Cardo', serif" font-size="9" fill="${PALETTE.inkMute}" letter-spacing="3">${escapeXml(r.topLevelDir.toUpperCase())}</text>
      </g>`;
    })
    .join('')}</g>`;
}

function hubLabelsLayer(
  settlements: SettlementLayout[],
  byDir: Map<string, RegionNarration>,
  cityByPath: Map<string, string>,
): string {
  const hubs = settlements.filter((s) => s.isHub);
  return `<g id="hub-labels">${hubs
    .map((h) => {
      const cityName = cityByPath.get(h.filePath);
      if (!cityName) return '';
      const offset = Math.max(18, h.size * 1.4);
      return `<text x="${h.position.x.toFixed(2)}" y="${(h.position.y + offset + 8).toFixed(2)}" text-anchor="middle" font-family="'EB Garamond', 'Cardo', serif" font-style="italic" font-size="13" fill="${PALETTE.ink}" stroke="${PALETTE.parchment}" stroke-width="2.5" paint-order="stroke">${escapeXml(cityName)}</text>`;
    })
    .join('')}</g>`;
}

function chromeLayer(
  width: number,
  height: number,
  narration: MapNarration,
  meta: RenderInput['meta'],
  rng: () => number,
): string {
  const cartoucheW = 360;
  const cartoucheX = width - cartoucheW - 50;
  const cartoucheY = height - 220;
  return `<g id="chrome">
    ${compassRose(width - 90, 110, 96)}
    ${scaleBar(60, height - 80)}
    ${cartouche({
      x: cartoucheX,
      y: cartoucheY,
      width: cartoucheW,
      realmName: narration.realmName,
      text: narration.cartouche,
      repoLine: `${meta.repoOwner}/${meta.repoName} · ${meta.defaultBranch} · ${meta.commitShortSha}`,
    })}
    ${mapBorder(width, height, rng)}
  </g>`;
}
