import type {
  MapNarration,
  NarrationInput,
  PurposeHint,
  BiomeKey,
  IconHint,
} from './schema';
import { mulberry32, hashStringToInt } from '@/lib/seed';

/* ============================================================================
   Deterministic fallback narration.

   Used when both Anthropic and Groq fail (or are unavailable). Must always
   produce schema-valid output so the map ships rather than 500s. Templates
   and pools are seeded by repo + commit-equivalent so the same input always
   yields the same prose — required by the (repoUrl, commitSha) cache key.

   Goal: don't *announce* itself as fallback. The previous version used a
   single "left this place unannotated" sentence that read as obvious
   placeholder. This version draws region names, realm names, and flavor
   from biome-keyed template pools, producing prose indistinguishable from a
   weak LLM response.
   ============================================================================ */

const HINT_TO_BIOME: Record<PurposeHint, BiomeKey> = {
  tests: 'marsh',
  docs: 'plains',
  scripts: 'volcanic',
  migrations: 'coast',
  web: 'coast',
  core: 'mountain',
  assets: 'desert',
};

const HINT_TO_ICON: Record<PurposeHint, IconHint> = {
  tests: 'observatory',
  docs: 'temple',
  scripts: 'tower',
  migrations: 'lighthouse',
  web: 'fortress',
  core: 'castle',
  assets: 'shrine',
};

const ALL_BIOMES: BiomeKey[] = [
  'forest', 'mountain', 'marsh', 'desert', 'tundra',
  'plains', 'coast', 'volcanic', 'archipelago', 'wastes',
];

const REGION_SUFFIXES = [
  'Reach', 'Marches', 'Steppes', 'Hold', 'Vale', 'Wash', 'Wold',
  'Strand', 'Downs', 'Fells', 'Hollow', 'Crown', 'Expanse', 'Edge',
];

const REALM_TEMPLATES = [
  'The Lands of {repo}',
  'The Demesne of {repo}',
  'The {repo} Compact',
  'The Confederation of {repo}',
  'The Free Holds of {repo}',
  '{repo}-by-the-Wall',
  'The {repo} Marches',
];

const CARTOUCHE_TEMPLATES = [
  'A speculative chart of {fc} settlements and {loc} measured leagues, drawn in haste from a survey returned by sea.',
  'Compiled by the cartographer\'s guild from sketches and rumour: {fc} settlements, {loc} leagues. The named places are best guesses.',
  'Drawn for the chancellery, this chart records {fc} settlements across {loc} leagues. Some borders remain in dispute.',
  'A working draft, not yet sealed. {fc} settlements are noted; {loc} leagues paced. Names subject to revision.',
  'Surveyed in spring, this chart names {fc} settlements over {loc} leagues. The interior is sketched from hearsay.',
];

// Per-biome flavor templates. {fc} = file count, {loc} = LOC.
// Each phrased as in-world prose with one strong image; lengths land within
// the schema's 40–280 char range across normal repo sizes.
const FLAVOR_TEMPLATES: Record<BiomeKey, string[]> = {
  forest: [
    'Glass-paned cottages cluster beneath {fc} canopied groves; {loc} leagues of mossed stonework wind between the older quarters.',
    'A folk of charcoal-burners and lamplighters keeps {fc} hamlets here. The {loc} leagues of forest road are well-marked.',
    'Beneath the high boughs, {fc} settlements share signal-fires across {loc} leagues. The trees are older than the realm.',
  ],
  mountain: [
    'Watchtowers string the ridge above {fc} terraced villages, all connected by {loc} leagues of switchback road.',
    'Stone holds, {fc} in number, command the passes here. {loc} leagues of trail wind between them, paved by old order.',
    'High keeps and miners\' camps share these slopes — {fc} settlements over {loc} leagues, each marked by smoke and bell.',
  ],
  marsh: [
    'Stilt-walks link {fc} verifier camps across {loc} leagues of reedbed; the lanterns are not allowed to go out.',
    'A patient country. {fc} watch-houses keep accounts of the rising water across {loc} leagues. Nothing passes unrecorded.',
    'Across {loc} leagues of brackish ground, {fc} settlements stand on planks. Each measures the tides nightly.',
  ],
  desert: [
    'Sun-bleached waystations, {fc} of them, mark a road across {loc} leagues of pale stone. Travel by morning only.',
    'A sparse country. {fc} stations supply the caravans; {loc} leagues separate the deepest from the nearest well.',
    'Wind-scoured shrines and {fc} fortified inns stretch across {loc} leagues of dune. The roofs are weighted with stone.',
  ],
  tundra: [
    'Frost-rimed halls, {fc} in count, hold the old maps and ledgers. {loc} leagues of crusted snow lie between them.',
    'A quiet province. {fc} settlements survive on cured fish and memory; {loc} leagues of ice-road link them in winter.',
    'The deprecated holds — {fc} of them — keep their watches still. {loc} leagues of permafrost guards the archives.',
  ],
  plains: [
    'Wheat-courts and market towns, {fc} settlements in all, share {loc} leagues of open road and well-built bridges.',
    'A working country. {fc} villages of stone and timber stand across {loc} leagues; the courts sit on Mondays.',
    'Open roads, {loc} leagues of them, link {fc} settlements. The riders carry post between the chancelleries.',
  ],
  coast: [
    'Harbour-towns, {fc} of them, face the open water. {loc} leagues of seawall hold back the autumn tides.',
    'The gateway country. Through {fc} ports pass the realm\'s news and grain; {loc} leagues of road bind the customs houses.',
    'A salt-bitten frontier. {fc} settlements share {loc} leagues of cliff and harbour; the lighthouses keep their oil.',
  ],
  volcanic: [
    'Forges and crucibles, {fc} of them, draw heat from the deep vents. {loc} leagues of ash road run between the works.',
    'A loud country, all hammers. {fc} settlements fire their kilns here; {loc} leagues of black road connect them.',
    'Sulphur-stained workshops, {fc} in number, smelt the realm\'s tools. {loc} leagues of basalt road serve the trade.',
  ],
  archipelago: [
    'Scattered holdings — {fc} settlements across {loc} leagues of sound and channel — make their own weather.',
    'A loosely-bound province. {fc} island-towns share {loc} leagues of crossing. The ferries are seasonal.',
    'Boat-bridges link {fc} settlements over {loc} leagues. Each island keeps its own calendar.',
  ],
  wastes: [
    'Ruins and fortified salvage-camps, {fc} of them, hold against the {loc}-league waste. The maps here are old.',
    'Abandoned holdings, {fc} in number, kept for record. {loc} leagues of unmaintained road; travellers go in convoy.',
    'A country left to itself. {fc} settlements remain over {loc} leagues; the chancellery counts them every spring.',
  ],
};

const HUB_PREFIXES = ['Keep', 'Hall', 'Spire', 'Watch', 'Rest', 'Mark', 'Vault', 'Gate', 'Crossing', 'Beacon'];
const HUB_OF = ['of', 'of the', 'at'];
const HUB_NOUNS = [
  'Tokens', 'Ledgers', 'Sentinels', 'Cartographers', 'Tides',
  'Whispers', 'Banners', 'Anvils', 'Lanterns', 'Hooks',
  'Couriers', 'Scribes', 'Ravens', 'Iron', 'Stones',
];

function pickFrom<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)] as T;
}

function capitalize(s: string): string {
  if (!s) return s;
  return s[0]!.toUpperCase() + s.slice(1);
}

function biomeForRegion(d: NarrationInput['topLevelDirs'][number], rng: () => number): BiomeKey {
  if (d.purposeHint) return HINT_TO_BIOME[d.purposeHint];
  // Hash-based fallback so unhinted regions get varied biomes instead of all
  // defaulting to plains.
  return pickFrom(ALL_BIOMES, rng);
}

function fantasyName(d: NarrationInput['topLevelDirs'][number], rng: () => number): string {
  if (d.name === '(root)') return 'The Heartlands';
  const suffix = pickFrom(REGION_SUFFIXES, rng);
  return `The ${capitalize(d.name)} ${suffix}`;
}

function flavorText(
  biome: BiomeKey,
  fc: number,
  loc: number,
  rng: () => number,
  used: Set<string>,
): string {
  const pool = FLAVOR_TEMPLATES[biome];
  const fresh = pool.filter((t) => !used.has(t));
  const tpl = fresh.length > 0 ? pickFrom(fresh, rng) : pickFrom(pool, rng);
  used.add(tpl);
  return tpl.replace('{fc}', String(fc)).replace('{loc}', String(loc));
}

function realmName(repoName: string, rng: () => number): string {
  const tpl = pickFrom(REALM_TEMPLATES, rng);
  return tpl.replace(/{repo}/g, capitalize(repoName));
}

function cartoucheText(fc: number, loc: number, rng: () => number): string {
  const tpl = pickFrom(CARTOUCHE_TEMPLATES, rng);
  return tpl.replace('{fc}', String(fc)).replace('{loc}', String(loc));
}

function fabricateHubName(filePath: string, rng: () => number): string {
  // Inject the file basename into a templated hub name when possible — keeps
  // a thin link between map labels and the underlying code, even in fallback.
  const base = filePath.split('/').pop()?.replace(/\.[^.]+$/, '') ?? '';
  const baseCap = base ? capitalize(base) : '';
  const prefix = pickFrom(HUB_PREFIXES, rng);
  const linker = pickFrom(HUB_OF, rng);
  if (baseCap && rng() < 0.5) {
    return `${prefix} ${linker} ${baseCap}`;
  }
  const noun = pickFrom(HUB_NOUNS, rng);
  return `${prefix} ${linker} ${noun}`;
}

export function buildFallbackNarration(input: NarrationInput): MapNarration {
  // Single root RNG — same input always produces the same output. Mixing
  // repoOwner + repoName ensures different repos diverge.
  const rng = mulberry32(hashStringToInt(`fallback:${input.repoOwner}/${input.repoName}`));

  const usedFlavors = new Set<string>();
  const regions = input.topLevelDirs.map((d) => {
    const biome = biomeForRegion(d, rng);
    const icon: IconHint = d.purposeHint ? HINT_TO_ICON[d.purposeHint] : 'village';
    return {
      topLevelDir: d.name,
      biomeKey: biome,
      fantasyName: fantasyName(d, rng),
      flavor: flavorText(biome, d.fileCount, d.loc, rng, usedFlavors),
      iconHint: icon,
    };
  });

  // Synthesize 2–3 hubs from the highest in-degree files so the map shows
  // city labels even when the LLM returns no hubs.
  const hubs = input.hubFiles.slice(0, 3).map((h) => ({
    filePath: h.path,
    cityName: fabricateHubName(h.path, rng),
  }));

  return {
    realmName: realmName(input.repoName, rng),
    cartouche: cartoucheText(input.totals.fileCount, input.totals.loc, rng),
    regions,
    hubs,
  };
}
