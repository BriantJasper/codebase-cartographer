import { z } from 'zod';

/* ============================================================================
   Output schema for the narration LLM call.

   One Sonnet 4.6 call per map produces one MapNarration, which the renderer
   layers over the deterministic structural layout. We Zod-parse the LLM
   response after the tool-use call returns; on failure, we retry once with
   the validator error appended to the prompt, then fall back to a
   deterministic placeholder narration (see router.ts).
   ============================================================================ */

export const BiomeKey = z.enum([
  'forest',      // libraries, shared code
  'mountain',    // core / engine code
  'marsh',       // tests
  'desert',      // sparse utilities
  'tundra',      // deprecated / archived
  'plains',      // general app code
  'coast',       // entry points, public API
  'volcanic',    // build / CI / scripts
  'archipelago', // loosely related modules
  'wastes',      // legacy / dead code
]);
export type BiomeKey = z.infer<typeof BiomeKey>;

export const IconHint = z.enum([
  'castle', 'tower', 'temple', 'ruin', 'village',
  'lighthouse', 'fortress', 'observatory', 'crypt', 'shrine',
]);
export type IconHint = z.infer<typeof IconHint>;

export const RegionNarration = z.object({
  topLevelDir: z.string().min(1).max(120),
  biomeKey: BiomeKey,
  fantasyName: z.string().min(2).max(60),
  flavor: z.string().min(40).max(280),
  iconHint: IconHint,
});
export type RegionNarration = z.infer<typeof RegionNarration>;

export const HubNarration = z.object({
  filePath: z.string().min(1).max(400),
  cityName: z.string().min(2).max(60),
});
export type HubNarration = z.infer<typeof HubNarration>;

export const MapNarration = z.object({
  realmName: z.string().min(2).max(80),
  cartouche: z.string().min(40).max(220),
  regions: z.array(RegionNarration).min(1),
  hubs: z.array(HubNarration).max(8).default([]),
});
export type MapNarration = z.infer<typeof MapNarration>;

/* ----------------------------------------------------------------------------
   Input we send to the LLM (compact structural summary, not the full repo).
   ---------------------------------------------------------------------------- */

export type NarrationInput = {
  repoOwner: string;
  repoName: string;
  defaultBranch: string;
  totals: { fileCount: number; loc: number };
  topLevelDirs: Array<{
    name: string;
    fileCount: number;
    loc: number;
    sampleFiles: string[];
    purposeHint: PurposeHint | null;
  }>;
  hubFiles: Array<{ path: string; inDegree: number }>;
  topExternals: string[];
};

export type PurposeHint =
  | 'tests' | 'docs' | 'scripts' | 'migrations'
  | 'web' | 'core' | 'assets';
