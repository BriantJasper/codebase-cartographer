import { desc, eq } from 'drizzle-orm';
import Link from 'next/link';
import { db } from '@/lib/db/client';
import { maps } from '@/lib/db/schema';
import { CornerOrnament } from './ornaments/corner-ornament';
import { DriftingCreature } from './ornaments/drifting-creature';

// Server component: lists the four most recently rendered maps. Thumbnails
// are the per-map OG image route, which Next generates on demand from the
// stored narration + repo metadata.
export async function RecentlyMapped() {
  let rows: Array<{
    id: string;
    repoOwner: string;
    repoName: string;
    realmName: string | null;
  }> = [];
  try {
    const recent = await db
      .select({
        id: maps.id,
        repoOwner: maps.repoOwner,
        repoName: maps.repoName,
        narrationJson: maps.narrationJson,
      })
      .from(maps)
      .where(eq(maps.status, 'rendered'))
      .orderBy(desc(maps.renderedAt))
      .limit(4);
    rows = recent.map((r) => ({
      id: r.id,
      repoOwner: r.repoOwner,
      repoName: r.repoName,
      realmName: r.narrationJson?.realmName ?? null,
    }));
  } catch {
    // DB unreachable in some dev contexts — render nothing rather than crash.
    return null;
  }

  if (rows.length === 0) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '0.6rem',
          padding: '2rem 1rem',
          color: 'var(--ink-soft)',
        }}
      >
        <DriftingCreature name="tall-ship" size={64} opacity={0.35} />
        <p className="italic-serif" style={{ margin: 0 }}>
          No realms charted yet. Be first.
        </p>
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
        gap: '0.95rem',
      }}
    >
      {rows.map((row, i) => (
        <Link
          key={row.id}
          href={`/map/${row.id}`}
          className="card-lift fade-up"
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.55rem',
            padding: '0.55rem 0.55rem 0.85rem',
            textDecoration: 'none',
            color: 'inherit',
            animationDelay: `${i * 60}ms`,
          }}
        >
          <CornerOrnament corner="tl" variant="compass" size={14} />
          <CornerOrnament corner="br" variant="fleur" size={14} />
          <div
            style={{
              aspectRatio: '1200 / 630',
              width: '100%',
              border: '1px solid var(--rule)',
              borderRadius: 4,
              overflow: 'hidden',
              background: 'var(--paper-deep)',
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/map/${row.id}/opengraph-image`}
              alt={row.realmName ?? `${row.repoOwner}/${row.repoName}`}
              loading="lazy"
              decoding="async"
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, padding: '0 0.35rem' }}>
            <span className="italic-serif" style={{ fontSize: '1rem' }}>
              {row.realmName ?? `${row.repoOwner}/${row.repoName}`}
            </span>
            <span className="mono-meta">
              {row.repoOwner}/{row.repoName}
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}
