# Map Grammar

How a GitHub repository becomes a fantasy map. This is the reference for
"what does X on the map actually mean?"

The pipeline has two halves:

1. **Structural** — deterministic, derived from the repo's files and imports.
   Same `(repoUrl, commitSha)` always produces the same structure.
2. **Decorative** — biome flavor and names come from the LLM (with a
   deterministic fallback); ocean ornaments are seeded from the commit SHA.

If a feature on the map surprises you, it's almost certainly in the
decorative half.

---

## Structural — set by your code

| Repo concept | Map element | Source |
|---|---|---|
| The repo | The realm (whole map, cartouche, title) | `lib/render/svg.ts` |
| Top-level directory (`lib/`, `app/`, `tests/`) | A **region** with a convex-hull polygon | `lib/repo/layout.ts:buildRegionLayouts` |
| Source file (`.ts/.tsx/.js/.jsx/.py`) | A **settlement** | `lib/render/svg.ts:settlementsLayer` |
| `import` of a sibling file | A **road** between two settlements | `lib/repo/layout.ts:buildRoads` |
| `import` of an npm/PyPI package | A **foreign port** on the perimeter + dashed **trade route** to it | `lib/repo/layout.ts:placeForeignPorts` |
| High in-degree (many files import this one) | **Hub** city — bigger icon + named label | `lib/repo/layout.ts:hubThreshold` |

### Region placement

Region anchors are spaced evenly around a circle centered in the viewport.
Sort directories by name-hash, then assign slot `i/N · 2π`, then add a
per-repo phase offset (`lib/repo/layout.ts:regionAnchors`). After d3-force
relaxation, the convex hull of each region's settlements is padded by 30 px
to give the polygon room to breathe.

Two effects worth noting:

- A region with only 1–2 files can't form a polygon. The renderer draws a
  styled disc around the centroid instead (`lib/render/svg.ts:regionsLayer`).
- Region anchors are deterministic per commit, but settlements within a
  region jitter and relax via d3-force, so the *exact* polygon shape can
  vary between commits even if the dir is unchanged.

### Settlement tiers (by LOC)

| LOC | Tier | Icon size | Notes |
|---|---|---|---|
| (top ~5% by in-degree) | `hub` | 30 px | Custom city name in italic Garamond |
| ≥ 500 | `city` | 26 px | Castle / city / port (biome-dependent) |
| 150–499 | `town` | 21 px | Fortress / town / port |
| 20–149 | `village` | 17 px | Hamlet / chapel / farmstead |
| < 20 | `dot` | small dot | No icon, just an inked circle |

The hub threshold is the in-degree of the file at rank
`max(1, min(8, ceil(fileCount · 0.05)))` in the descending in-degree list
(`lib/repo/layout.ts:hubThreshold`).

### Roads — visual weight by distance

After the `lib/render/svg.ts:roadsLayer` rewrite:

| Class | Threshold | Style |
|---|---|---|
| **Long inter-region** | ≥ 220 px end-to-end | Soft halo + dashed `5 4` line, 0.42 opacity |
| **Short intra-region** | < 220 px | Faint solid hairline, 0.22 opacity |
| **External trade route** | any external import | Red dotted `1 5` + perpendicular waypoint ticks if > 220 px |

Roads carry no LOC info — line weight is purely about "is this signal worth
reading at a glance." Long inter-region edges are the visual story
("modules talk to modules"). Short intra-region edges are texture.

### Foreign ports

The top **16** external packages (by total reference count) get a port
each, evenly spaced on an ellipse just inside the viewport border
(`lib/repo/layout.ts:placeForeignPorts`). Each port renders an anchor icon
and an italic label for the package name. Trade-route dashes connect every
file that imports the package to its port.

Past 16 dependencies are dropped from the map — they're still in the
structural data, just not drawn.

---

## Decorative — biome, names, ornaments

### Biome (region terrain type)

The LLM picks one of 10 biomes per region. If the LLM is unavailable, the
deterministic fallback (`lib/ai/fallback.ts`) chooses based on a purpose
hint derived from the directory name (`lib/ai/build-input.ts:PURPOSE_HINT_MAP`):

| Directory name | Hint | Fallback biome | Visual flavor |
|---|---|---|---|
| `tests`, `test`, `__tests__`, `spec`, `specs`, `e2e` | tests | **marsh** | Reeds, stilt-walks, verifier camps |
| `docs`, `doc`, `documentation` | docs | **plains** | Wheat-courts, post-riders |
| `scripts`, `bin`, `tools` | scripts | **volcanic** | Forges, ash roads |
| `migrations`, `migrate` | migrations | **coast** | Harbours, customs houses |
| `api`, `routes`, `app`, `pages`, `server` | web | **coast** | Gateway country, ports |
| `lib`, `src`, `core`, `packages` | core | **mountain** | Keeps, ridge watchtowers |
| `assets`, `static`, `public`, `resources` | assets | **desert** | Sun-bleached waystations |
| anything else | (none) | random from the 10-biome pool, hash-seeded | varies |

The other biomes — **forest** (libraries/shared), **tundra** (deprecated),
**archipelago** (loosely related), **wastes** (legacy/dead) — are
LLM-assigned only; the fallback won't reach them through purpose hints.

Each biome controls three things (`lib/render/biomes.ts` + `svg.ts`):

1. The polygon fill color and inline pattern.
2. The **biome glyph** scattered inside the hull. Mountain → peaks, forest
   → trees, marsh → reeds, desert → dunes, coast → waves,
   volcanic → lava-vents, archipelago → isles, wastes → cracks,
   tundra → snowflakes, plains → tussocks.
3. The icon pool the settlement tier draws from. A mountain city is more
   likely to render as a castle/fortress; a coast city as a port/lighthouse;
   a wastes town as a ruin.

### Naming

Either the LLM produces a `MapNarration` (one realm name + one cartouche
sentence + per-region `fantasyName` and `flavor` + hub city names) or the
fallback fabricates them from biome-keyed templates
(`lib/ai/fallback.ts:FLAVOR_TEMPLATES`).

The fallback now avoids picking the same flavor template twice in the
same map (`flavorText(... used: Set<string>)`).

---

## Marginalia — what fills the empty parchment

This is the most-asked-about part: **boats, krakens, and sea serpents are
not tied to anything in your repo.** They're seeded ornaments dropped into
empty cells of a 28×18 grid (`lib/render/marginalia.ts`).

Each grid cell is marked "occupied" if it sits inside a region hull, within
~90 px of a settlement, within ~80 px of a foreign port, or within ~110 px
of a region centroid (so labels stay clear). Every unoccupied cell rolls
`ORNAMENT_PROB = 0.22` to receive an ornament, up to a cap of 24 per map.

| Cell position | Pool |
|---|---|
| **Edge band** (within 10% of border) — "ocean" | sea-serpent (3), whale (2), tall-ship (3), kraken (1), tiny-island (2) |
| **Border** (touches an occupied cell) — coast/foothills | lone-mountain (3), lone-tree (3), ink-blot (1), tiny-island (1) |
| **Interior** (deep empty parchment) | curlicue (2), fleur-de-lis (1), ink-blot (2) |

Numbers in parentheses are weights for `pickWeighted`.

Placement is seeded from the commit SHA, so the same repo at the same
commit always gets the same krakens in the same spots. A different commit
shuffles them.

---

## Chrome — fixed map furniture

Drawn last, on top of everything (`lib/render/chrome.ts`):

- **Compass rose** — top-right corner, fixed size.
- **Scale bar** — bottom-left, labeled "500 LOC." Note that settlement
  icons are sized by `√LOC`, so the bar is decorative, not literally
  measurable. (Flagged in the audit; see `lib/render/svg.ts:settlementSize`.)
- **Cartouche** — bottom-right box containing realm name, LLM cartouche
  sentence, and `owner/repo · branch · short-sha`.
- **Bottom-edge Latin phrase** — random pick from 5 templates
  (`MARE TENEBROSUM · SOLE INVICTO`, etc.), seeded.
- **Border + corner glyphs** — three nested ruled rectangles plus four
  corner ornaments (compass / fleur / ouroboros / knot).

---

## Determinism guarantees

The `(repoUrl, commitSha)` cache key promises byte-identical SVG across
runs. That holds as long as:

- All randomness in `lib/render/` and `lib/repo/layout.ts` goes through
  `mulberry32` seeded from `commitSha` (or `commitSha + repoName`) via
  `lib/seed.ts`.
- d3-force is allowed to run for the fixed `TICKS = 300` iterations with
  pre-seeded initial positions.
- The fetched `sources` array is sorted by path before downstream use
  (`lib/repo/fetch.ts`) — `p-limit` resolves callbacks non-deterministically.
- The LLM call either succeeds (and we cache the row), or falls back to a
  `commitSha`-seeded deterministic narration.

If you see two runs of the same commit producing different maps, the bug
is almost certainly an unseeded `Math.random` call or an unsorted parallel
collection. The audit caught one such default (`lib/render/chrome.ts:mapBorder`
used to default `rng = Math.random`); future regressions of this kind are
the highest-priority class of bug here.
