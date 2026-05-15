import type { Metadata } from 'next';
import Link from 'next/link';
import { eq } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db/client';
import { maps } from '@/lib/db/schema';
import { MapActions } from '@/components/map-actions';
import { MapLegend } from '@/components/map-legend';
import { Icon } from '@/components/ornaments/icon';
import { CornerOrnament } from '@/components/ornaments/corner-ornament';
import { CompassRoseSpinner } from '@/components/ornaments/compass-rose-spinner';
import { BIOMES } from '@/lib/render/biomes';
import type { BiomeKey } from '@/lib/ai/schema';
import type { IconName } from '@/lib/render/icons';

export const dynamic = 'force-dynamic';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

const BIOME_GLYPH: Record<BiomeKey, IconName> = {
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

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const rows = await db
    .select({
      status: maps.status,
      repoOwner: maps.repoOwner,
      repoName: maps.repoName,
      commitSha: maps.commitSha,
      narrationJson: maps.narrationJson,
    })
    .from(maps)
    .where(eq(maps.id, id))
    .limit(1);
  const row = rows[0];
  if (!row) return { title: 'Map not found' };

  const realm = row.narrationJson?.realmName ?? `${row.repoOwner}/${row.repoName}`;
  const cartouche =
    row.narrationJson?.cartouche ??
    `An illustrated map of ${row.repoOwner}/${row.repoName}.`;
  const title = `${realm} · ${row.repoOwner}/${row.repoName}`;
  const path = `/map/${id}`;

  return {
    title,
    description: cartouche,
    alternates: { canonical: path },
    openGraph: {
      title,
      description: cartouche,
      url: path,
      type: 'article',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: cartouche,
    },
  };
}

export default async function MapPage({ params }: PageProps) {
  const { id } = await params;
  const rows = await db.select().from(maps).where(eq(maps.id, id)).limit(1);
  const row = rows[0];
  if (!row) notFound();

  if (row.status === 'pending') {
    return (
      <Shell repoFullName={`${row.repoOwner}/${row.repoName}`} pending>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '1.25rem',
            padding: '2rem 0',
          }}
        >
          <CompassRoseSpinner size={72} label="Drafting map" />
          <p
            className="phase-marquee italic-serif"
            style={{
              fontSize: '1.15rem',
              color: 'var(--ink)',
              minWidth: 220,
            }}
          >
            <span>Surveying directories…</span>
            <span>Drafting names…</span>
            <span>Inking the chart…</span>
          </p>
          <p className="mono-meta">Auto-refreshing every 3 seconds.</p>
        </div>
      </Shell>
    );
  }

  if (row.status === 'failed') {
    return (
      <Shell repoFullName={`${row.repoOwner}/${row.repoName}`}>
        <div
          className="card-lift"
          style={{
            position: 'relative',
            padding: '2rem 1.75rem',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.75rem',
            textAlign: 'center',
          }}
        >
          <CornerOrnament corner="tl" variant="knot" />
          <CornerOrnament corner="tr" variant="knot" />
          <CornerOrnament corner="bl" variant="ouroboros" />
          <CornerOrnament corner="br" variant="ouroboros" />
          <Icon name="ruin" size={56} title="Ruin" />
          <h2 className="display" style={{ fontSize: '1.5rem', margin: '0.25rem 0' }}>
            Survey halted.
          </h2>
          <p
            className="italic-serif"
            style={{ color: 'var(--ink-soft)', maxWidth: '40ch', margin: 0 }}
          >
            {row.errorMessage ?? 'The cartographer could not complete the journey.'}
          </p>
          <Link href="/" className="btn btn-outline" style={{ marginTop: '0.5rem' }}>
            <Icon name="compass-rose" size={16} />
            Try another repo
          </Link>
        </div>
      </Shell>
    );
  }

  const narration = row.narrationJson;
  const svg = row.svg ?? '';
  const shortSha = row.commitSha.slice(0, 7);
  const shareUrl = `${SITE_URL}/map/${id}`;
  const svgHref = `/api/maps/${id}/svg`;
  const svgFileName = `${row.repoOwner}-${row.repoName}-${shortSha}.svg`;

  return (
    <div className="map-page">
      <main style={{ minWidth: 0 }}>
        <div
          className="map-reveal"
          style={{ borderRadius: 6, overflow: 'hidden', border: '1px solid var(--rule)' }}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      </main>

      <aside
        className="fade-up"
        style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}
      >
        <div>
          <Icon
            name="fleur-de-lis"
            size={22}
            style={{ color: 'var(--ink-faint)', marginBottom: '0.25rem' }}
          />
          <div className="mono-meta" style={{ marginBottom: '0.4rem' }}>Realm sheet</div>
          <h1 className="display" style={{ fontSize: '2.15rem', marginBottom: '0.5rem', lineHeight: 1.05 }}>
            {narration?.realmName ?? `${row.repoOwner}/${row.repoName}`}
          </h1>
          <div style={{ fontSize: '0.85rem', color: 'var(--ink-soft)' }}>
            <a className="ink-link" href={row.repoUrl} target="_blank" rel="noreferrer">
              {row.repoOwner}/{row.repoName}
            </a>
            {' · '}
            <span style={{ fontFamily: 'ui-monospace, monospace' }}>{shortSha}</span>
          </div>
        </div>

        <MapActions
          shareUrl={shareUrl}
          svgDownloadHref={svgHref}
          svgFileName={svgFileName}
          repoUrl={row.repoUrl}
        />

        {narration?.cartouche && (
          <p
            className="italic-serif"
            style={{
              fontSize: '0.95rem',
              color: 'var(--ink-soft)',
              borderLeft: '2px solid var(--rule)',
              paddingLeft: '0.85rem',
              margin: 0,
            }}
          >
            {narration.cartouche}
          </p>
        )}

        {narration?.regions && narration.regions.length > 0 && (
          <section>
            <div className="mono-meta" style={{ marginBottom: '0.6rem' }}>Regions</div>
            <ul
              style={{
                listStyle: 'none',
                padding: 0,
                margin: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: '0.6rem',
              }}
            >
              {narration.regions.map((r) => {
                const biome = BIOMES[r.biomeKey];
                const glyph = BIOME_GLYPH[r.biomeKey];
                return (
                  <li
                    key={r.topLevelDir}
                    className="card-lift"
                    style={{
                      position: 'relative',
                      padding: '0.7rem 0.85rem 0.75rem 1rem',
                      overflow: 'hidden',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        bottom: 0,
                        width: 3,
                        background: biome.inkTint,
                      }}
                    />
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        marginBottom: '0.15rem',
                      }}
                    >
                      <span style={{ color: biome.inkTint, display: 'inline-flex' }}>
                        <Icon name={glyph} size={16} />
                      </span>
                      <span
                        style={{
                          fontFamily: 'var(--font-display)',
                          fontSize: '1.05rem',
                          color: 'var(--ink)',
                        }}
                      >
                        {r.fantasyName}
                      </span>
                    </div>
                    <div className="mono-meta" style={{ marginBottom: '0.35rem' }}>{r.topLevelDir}/</div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--ink-soft)', lineHeight: 1.5 }}>
                      {r.flavor}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <section>
          <div className="mono-meta" style={{ marginBottom: '0.4rem' }}>Stats</div>
          <div style={{ fontSize: '0.85rem', color: 'var(--ink-soft)' }}>
            {row.fileCount} files · {row.loc.toLocaleString()} LOC
            {row.degraded && <> · degraded narration</>}
          </div>
        </section>

        <MapLegend />
      </aside>
    </div>
  );
}

function Shell({
  children,
  repoFullName,
  pending,
}: {
  children: React.ReactNode;
  repoFullName: string;
  pending?: boolean;
}) {
  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: 'clamp(3rem, 10vh, 8rem) var(--gutter)' }}>
      {pending && <meta httpEquiv="refresh" content="3" />}
      <div className="mono-meta" style={{ marginBottom: '1rem', textAlign: 'center' }}>
        Codebase Cartographer
      </div>
      <h1 className="display" style={{ fontSize: '1.75rem', marginBottom: '1.5rem', textAlign: 'center' }}>
        {repoFullName}
      </h1>
      {children}
    </div>
  );
}
