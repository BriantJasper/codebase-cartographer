# Codebase Cartographer

Web app that turns any public GitHub repo into an illustrated fantasy map. Modules → continents, files → settlements, imports → roads, external deps → trade routes to foreign lands. Deterministic structure (real AST parsing) + LLM-driven biome/naming/flavor.

The full plan lives at `C:\Users\brian\.claude\plans\give-me-project-ideas-swift-boole.md`. Read it before doing non-trivial work.

## Stack

- Next.js 15 App Router, TypeScript strict, React 19
- Tailwind v4 (beta) — `@tailwindcss/postcss` plugin
- Drizzle ORM + Neon Postgres (`drizzle-orm/neon-http`)
- Anthropic Sonnet 4.6 (primary) + Groq Llama 3.3 70B (fallback) via shared router
- Upstash Redis for rate limiting + soft-cap budget tracking
- `@octokit/rest` for GitHub API
- `@babel/parser` for TS/JS imports (manual AST walk, no `@babel/traverse`)
- Regex pass for Python imports
- `d3-force` for layout (server-only)
- Server-side SVG composition; `next/og` for OG images
- Vitest + Playwright

## Layout

- `app/` — App Router pages, API routes, OG image
- `components/` — page UI (mostly server components; client only where needed)
- `lib/repo/` — fetching, parsing, graph aggregations, layout
- `lib/render/` — SVG composer, biomes, icons, patterns, chrome
- `lib/ai/` — router, providers, prompt, tool schema, Zod
- `lib/db/` — Drizzle schema + client
- `lib/{pipeline,ratelimit,seed,utils}.ts` — orchestration + primitives
- `tests/{unit,fixtures,e2e}/`

Path alias `@/*` → repo root.

## Conventions

- **TS strict.** Validate every DB-bound and LLM-bound object with Zod. Don't trust LLM output — Zod-parse, retry once, then deterministic fallback.
- **Determinism.** Anything seeded (layout positions, parchment stains) goes through `lib/seed.ts` (`mulberry32` seeded from commit SHA). Same `(repoUrl, commitSha)` must always produce the same map.
- **Cache key.** Unique index on `(repoUrl, commitSha)` in the `maps` table. `POST /api/maps` upserts against this.
- **Budget guard.** `anthropicAvailable()` checks the daily soft cap before any Anthropic call; `recordAnthropicUsage()` logs after. If unavailable, fall through to Groq and set `degraded: true`.
- **Limits.** Hard ceilings in `lib/repo/limits.ts` (5k tree entries, 2k parsed files, 200k bytes/file, 500k total LOC). Reject before spending tokens.
- **GitHub auth.** `GITHUB_TOKEN` PAT required (unauth = 60 req/hr, far too low). Pass via `Octokit({ auth })`.
- **Server-only deps.** `@babel/parser` and `d3-force` are listed in `next.config.ts` `serverExternalPackages` — never import them in client components.
- **Comments.** Default to none. Only the *why* when non-obvious. No `// added for ...` or `// used by ...` style.
- **Visual design.** Parchment/ink palette, Cardo + EB Garamond Italic + Inter. The site UI is sparse modern; only the artifact (the SVG map) goes full-antique. Don't blur this contrast.

## Don't reuse from `fake-wiki/`

- Slug normalizer (different problem)
- Article schema (different shape)
- Marginalia/plate-number visual system (cartographer has its own design language)

Do reuse: `budget.ts` (verbatim), `ratelimit.ts` (rename buckets to `limitMapGeneration` 3/hr, `limitMapRead` 60/min), router/provider shape (adapt for single non-streaming `narrate_map` tool call).

## Commands

```
pnpm dev              # next dev
pnpm build            # next build
pnpm typecheck        # tsc --noEmit
pnpm test             # vitest run
pnpm test:e2e         # playwright
pnpm db:generate      # drizzle-kit generate
pnpm db:migrate       # drizzle-kit migrate
```

## Phase status

- A — scaffold, primitives, schemas: **done**
- B — repo ingestion (fetch/parse-ts/parse-py/graph): **done** (unit tests + fixtures landed)
- C — layout (d3-force, region hulls, foreign ports): **done**
- D — LLM narration (router/providers/prompt/tool-schema/fallback): **done**
- E — SVG render (icons, biomes, patterns, chrome): **done**
- F — app shell + pipeline: **done** — inline pipeline (no SSE in this slice), `POST /api/maps`, `/map/[id]` page; `RepoInput`/`RecentlyMapped` still stubs
- G — OG image + polish + deploy: **in progress** — `app/map/[id]/opengraph-image.tsx` + per-page `generateMetadata` landed; polish + deploy pending
