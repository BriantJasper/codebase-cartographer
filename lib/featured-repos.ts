export type FeaturedRepo = {
  url: string;
  label: string;
  tagline: string;
};

// Hand-picked repos that show the tool's range. Each one has been verified to
// fit under LIMITS.maxTreeEntries (5,000) — `vercel/next.js` (42k entries) and
// `sveltejs/svelte` (12k entries) were originally on this list but exceeded
// the limit. The pipeline will reject those before spending a single token.
// If you add to this list, run a tree-count check first:
//   gh api "repos/<owner>/<name>/git/trees/<default-branch>?recursive=1" \
//     --jq '.tree | length'
//
// Clicking a card prefills the home input via ?repo= — it does not auto-
// submit, so the user reviews the URL and triggers the pipeline themselves.

export const FEATURED_REPOS: FeaturedRepo[] = [
  {
    url: 'https://github.com/honojs/hono',
    label: 'honojs/hono',
    tagline: 'A pilgrim port.',
  },
  {
    url: 'https://github.com/vitejs/vite',
    label: 'vitejs/vite',
    tagline: 'A swift bazaar.',
  },
  {
    url: 'https://github.com/colinhacks/zod',
    label: 'colinhacks/zod',
    tagline: 'A walled garden.',
  },
  {
    url: 'https://github.com/drizzle-team/drizzle-orm',
    label: 'drizzle-team/drizzle-orm',
    tagline: 'Quarried highlands.',
  },
  {
    url: 'https://github.com/pmndrs/zustand',
    label: 'pmndrs/zustand',
    tagline: 'A small, ordered hold.',
  },
  {
    url: 'https://github.com/trpc/trpc',
    label: 'trpc/trpc',
    tagline: 'An inland chancellery.',
  },
];
