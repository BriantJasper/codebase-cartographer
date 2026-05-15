import Link from 'next/link';
import { desc, eq } from 'drizzle-orm';
import { db } from '@/lib/db/client';
import { maps } from '@/lib/db/schema';
import { Icon } from './ornaments/icon';
import { CornerOrnament } from './ornaments/corner-ornament';

/* Editorial featured-block. Picks the most-recently-rendered map and renders
   a sticky number caption on the left + the OG-image preview frame on the
   right, mirroring the "Featured Project" treatment on the reference page.
   Renders nothing if no maps exist yet. */

export async function FeaturedRealm() {
  let row:
    | { id: string; repoOwner: string; repoName: string; realmName: string | null; cartouche: string | null }
    | null = null;
  try {
    const rows = await db
      .select({
        id: maps.id,
        repoOwner: maps.repoOwner,
        repoName: maps.repoName,
        narrationJson: maps.narrationJson,
      })
      .from(maps)
      .where(eq(maps.status, 'rendered'))
      .orderBy(desc(maps.renderedAt))
      .limit(1);
    if (rows[0]) {
      row = {
        id: rows[0].id,
        repoOwner: rows[0].repoOwner,
        repoName: rows[0].repoName,
        realmName: rows[0].narrationJson?.realmName ?? null,
        cartouche: rows[0].narrationJson?.cartouche ?? null,
      };
    }
  } catch {
    return null;
  }

  if (!row) return null;

  return (
    <section className="featured-block" aria-labelledby="featured-heading">
      <div style={{ position: 'sticky', top: 'clamp(1rem, 4vh, 2rem)' }}>
        <div className="mono-meta" style={{ marginBottom: '0.4rem' }}>Featured realm</div>
        <div className="num-counter" id="featured-heading">
          <strong>01</strong>
          <span>/ latest</span>
        </div>
        <p
          className="italic-serif"
          style={{ color: 'var(--ink-soft)', margin: '0.85rem 0 0', fontSize: '0.95rem', maxWidth: '32ch' }}
        >
          {row.cartouche ?? 'A freshly surveyed map of a public repository.'}
        </p>
        <Link
          href={`/map/${row.id}`}
          className="btn btn-outline"
          style={{ marginTop: '1.1rem' }}
        >
          <Icon name="compass-rose" size={16} />
          Inspect the realm
        </Link>
      </div>

      <Link
        href={`/map/${row.id}`}
        className="card-lift"
        style={{
          position: 'relative',
          display: 'block',
          padding: '0.6rem',
          textDecoration: 'none',
          color: 'inherit',
          overflow: 'hidden',
        }}
      >
        <CornerOrnament corner="tl" variant="compass" size={18} />
        <CornerOrnament corner="tr" variant="compass" size={18} />
        <CornerOrnament corner="bl" variant="fleur" size={18} />
        <CornerOrnament corner="br" variant="fleur" size={18} />
        <div
          style={{
            aspectRatio: '1200 / 630',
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
            decoding="async"
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            padding: '0.85rem 0.5rem 0.35rem',
          }}
        >
          <div className="display" style={{ fontSize: '1.4rem' }}>
            {row.realmName ?? `${row.repoOwner}/${row.repoName}`}
          </div>
          <div className="mono-meta">{row.repoOwner}/{row.repoName}</div>
        </div>
      </Link>
    </section>
  );
}
