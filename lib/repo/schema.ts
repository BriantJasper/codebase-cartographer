import { z } from 'zod';

/* ============================================================================
   Repository structure: the shape we extract from a GitHub repo before any
   layout or narration. This is the "source of truth" — every downstream
   stage reads from a RepoStructure instance.
   ============================================================================ */

export const Language = z.enum([
  'ts', 'tsx', 'js', 'jsx', 'mjs', 'cjs',
  'py',
  'md', 'json', 'other',
]);
export type Language = z.infer<typeof Language>;

export const FileNode = z.object({
  path: z.string(),
  loc: z.number().int().nonnegative(),
  language: Language,
});
export type FileNode = z.infer<typeof FileNode>;

export type DirNode = {
  path: string;
  name: string;
  fileCount: number;
  loc: number;
  children: (FileNode | DirNode)[];
};

export const DirNode: z.ZodType<DirNode> = z.lazy(() =>
  z.object({
    path: z.string(),
    name: z.string(),
    fileCount: z.number().int(),
    loc: z.number().int(),
    children: z.array(z.union([FileNode, DirNode])),
  }),
);

export const ImportEdge = z.object({
  from: z.string(),
  to: z.string(),                                  // file path OR "ext:<name>"
  kind: z.enum(['internal', 'external']),
});
export type ImportEdge = z.infer<typeof ImportEdge>;

export const ExternalDep = z.object({
  name: z.string(),
  version: z.string().optional(),
  registry: z.enum(['npm', 'pypi', 'unknown']),
  refCount: z.number().int(),
});
export type ExternalDep = z.infer<typeof ExternalDep>;

export const RepoTotals = z.object({
  fileCount: z.number().int(),
  loc: z.number().int(),
  parsedFiles: z.number().int(),
  skippedFiles: z.number().int(),
});
export type RepoTotals = z.infer<typeof RepoTotals>;

export const RepoStructure = z.object({
  repoUrl: z.string().url(),
  owner: z.string(),
  name: z.string(),
  commitSha: z.string(),
  defaultBranch: z.string(),
  tree: DirNode,
  files: z.array(FileNode),
  edges: z.array(ImportEdge),
  externals: z.array(ExternalDep),
  totals: RepoTotals,
});
export type RepoStructure = z.infer<typeof RepoStructure>;

/* ============================================================================
   Layout: the deterministic 2-D placement of every settlement, region hull,
   and foreign port. Computed from a RepoStructure; consumed by the renderer.
   ============================================================================ */

export const Position = z.object({
  x: z.number(),
  y: z.number(),
});
export type Position = z.infer<typeof Position>;

export const RegionLayout = z.object({
  topLevelDir: z.string(),
  hull: z.array(Position),
  centroid: Position,
  fileCount: z.number().int(),
  loc: z.number().int(),
});
export type RegionLayout = z.infer<typeof RegionLayout>;

export const SettlementLayout = z.object({
  filePath: z.string(),
  region: z.string(),
  position: Position,
  size: z.number(),
  isHub: z.boolean(),
  inDegree: z.number().int(),
  loc: z.number().int(),
});
export type SettlementLayout = z.infer<typeof SettlementLayout>;

export const ForeignPort = z.object({
  packageName: z.string(),
  position: Position,
  refCount: z.number().int(),
});
export type ForeignPort = z.infer<typeof ForeignPort>;

export const Road = z.object({
  from: Position,
  to: Position,
  kind: z.enum(['internal', 'external']),
});
export type Road = z.infer<typeof Road>;

export const Layout = z.object({
  viewport: z.object({ width: z.number(), height: z.number() }),
  regions: z.array(RegionLayout),
  settlements: z.array(SettlementLayout),
  foreignPorts: z.array(ForeignPort),
  roads: z.array(Road),
});
export type Layout = z.infer<typeof Layout>;
