import { sql } from 'drizzle-orm';
import {
  pgTable,
  text,
  timestamp,
  integer,
  boolean,
  jsonb,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import type { RepoStructure, Layout } from '@/lib/repo/schema';
import type { MapNarration } from '@/lib/ai/schema';

export const maps = pgTable(
  'maps',
  {
    id: text('id').primaryKey(),
    status: text('status', { enum: ['pending', 'rendered', 'failed'] })
      .notNull()
      .default('pending'),
    repoUrl: text('repo_url').notNull(),
    repoOwner: text('repo_owner').notNull(),
    repoName: text('repo_name').notNull(),
    commitSha: text('commit_sha').notNull(),
    defaultBranch: text('default_branch').notNull(),
    structureJson: jsonb('structure_json').$type<RepoStructure>(),
    layoutJson: jsonb('layout_json').$type<Layout>(),
    narrationJson: jsonb('narration_json').$type<MapNarration>(),
    svg: text('svg'),
    provider: text('provider'),
    model: text('model'),
    degraded: boolean('degraded').notNull().default(false),
    fileCount: integer('file_count').notNull().default(0),
    loc: integer('loc').notNull().default(0),
    hits: integer('hits').notNull().default(0),
    errorMessage: text('error_message'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    renderedAt: timestamp('rendered_at', { withTimezone: true }),
  },
  (t) => ({
    repoCommitIdx: uniqueIndex('maps_repo_commit_idx').on(t.repoUrl, t.commitSha),
    createdIdx: index('maps_created_idx').on(t.createdAt),
    statusIdx: index('maps_status_idx').on(t.status),
  }),
);

export type MapRow = typeof maps.$inferSelect;
export type NewMapRow = typeof maps.$inferInsert;
