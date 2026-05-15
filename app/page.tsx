import { Suspense } from 'react';
import Link from 'next/link';
import { RecentlyMapped } from '@/components/recently-mapped';
import { RepoInput } from '@/components/repo-input';
import { FeaturedRepos } from '@/components/featured-repos';
import { FeaturedRealm } from '@/components/featured-realm';
import { HowItWorksTeaser } from '@/components/how-it-works-teaser';
import { Icon } from '@/components/ornaments/icon';
import { CornerOrnament } from '@/components/ornaments/corner-ornament';

export default function HomePage() {
  return (
    <div id="top">
      {/* ============================================================
         Hero — full-bleed atmospheric band with a massive stamp word.
         ============================================================ */}
      <section className="hero-atmospheric">
        {/* faded compass-rose backdrop, very low opacity */}
        <div className="hero-backdrop" aria-hidden="true">
          <Icon name="compass-rose" size={900} />
        </div>

        <div
          style={{
            position: 'relative',
            zIndex: 2,
            maxWidth: 1280,
            margin: '0 auto',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '1.25rem',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              width: '100%',
              marginBottom: '1rem',
              fontSize: '0.85rem',
              color: 'var(--ink-soft)',
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.3rem 0.7rem',
                border: '1px solid var(--rule)',
                borderRadius: 999,
                background: 'color-mix(in oklch, var(--paper) 80%, transparent)',
              }}
            >
              <Icon name="corner-compass" size={14} />
              Codebase Cartographer
            </span>
            <span className="mono-meta">v0.0.1 · in survey</span>
          </div>

          <p
            className="italic-serif"
            style={{
              color: 'var(--ink-soft)',
              fontSize: '1.05rem',
              margin: 0,
              textAlign: 'center',
            }}
          >
            Asking how a codebase reads, drawn by wonder. —
          </p>

          <h1 className="display-hero stamp-word" style={{ margin: '0.25rem 0 0' }}>
            <em>cartographer.</em>
          </h1>

          <p
            style={{
              color: 'var(--ink)',
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(1.15rem, 2.2vw, 1.6rem)',
              maxWidth: '52ch',
              textAlign: 'center',
              margin: '0.5rem 0 0',
              lineHeight: 1.35,
            }}
          >
            Turn any public GitHub repo into an{' '}
            <em className="italic-serif" style={{ color: 'var(--accent)' }}>
              illustrated fantasy map.
            </em>{' '}
            Modules become continents. Imports become roads.
          </p>

          <div
            style={{
              marginTop: '1.5rem',
              width: '100%',
              maxWidth: 560,
            }}
          >
            <Suspense fallback={null}>
              <RepoInput />
            </Suspense>
          </div>

          <Link href="#explore" className="btn-pill" style={{ marginTop: '0.5rem' }}>
            <Icon name="compass-rose" size={16} />
            Explore more
          </Link>
        </div>
      </section>

      {/* ============================================================
         Main editorial content.
         ============================================================ */}
      <div
        id="explore"
        style={{
          maxWidth: 1180,
          margin: '0 auto',
          padding: '0 var(--gutter)',
        }}
      >
        {/* ---- Featured realm ---- */}
        <section style={{ marginTop: 'clamp(3rem, 8vh, 6rem)' }}>
          <Suspense fallback={null}>
            <FeaturedRealm />
          </Suspense>
        </section>

        {/* ---- /Try a famous realm ---- */}
        <section style={{ marginTop: 'clamp(4rem, 10vh, 7rem)' }}>
          <header
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              gap: '1rem',
              marginBottom: '1.5rem',
            }}
          >
            <h2 className="slash-heading">
              Try a famous{' '}
              <em className="italic-serif" style={{ color: 'var(--accent)' }}>realm</em> —
              click to prefill.
            </h2>
            <span className="mono-meta">06 curated</span>
          </header>
          <FeaturedRepos />
        </section>

        {/* ---- /How it works teaser ---- */}
        <section style={{ marginTop: 'clamp(4rem, 10vh, 7rem)' }}>
          <header style={{ marginBottom: '1.5rem' }}>
            <h2 className="slash-heading">
              How a repo becomes a{' '}
              <em className="italic-serif" style={{ color: 'var(--accent)' }}>realm</em>.
            </h2>
          </header>
          <HowItWorksTeaser />
        </section>

        {/* ---- /Recently surveyed ---- */}
        <section style={{ marginTop: 'clamp(4rem, 10vh, 7rem)' }}>
          <header
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              gap: '1rem',
              marginBottom: '1.5rem',
            }}
          >
            <h2 className="slash-heading">
              Recently{' '}
              <em className="italic-serif" style={{ color: 'var(--accent)' }}>surveyed</em>.
            </h2>
            <span className="mono-meta">Live feed</span>
          </header>
          <Suspense
            fallback={
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                  gap: '0.95rem',
                }}
              >
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="skeleton"
                    style={{ aspectRatio: '1200 / 630' }}
                    aria-hidden="true"
                  />
                ))}
              </div>
            }
          >
            <RecentlyMapped />
          </Suspense>
        </section>
      </div>

      {/* ============================================================
         Closing CTA — full-bleed band before the footer.
         ============================================================ */}
      <section className="closing-cta">
        <CornerOrnament corner="tl" variant="compass" size={22} />
        <CornerOrnament corner="tr" variant="compass" size={22} />
        <CornerOrnament corner="bl" variant="fleur" size={22} />
        <CornerOrnament corner="br" variant="fleur" size={22} />
        <p className="mono-meta" style={{ marginBottom: '1.5rem' }}>
          Begin your survey
        </p>
        <h2 className="closing-cta-headline">
          Your code deserves to be <em>charted.</em>
          {' — '}
          Map your first realm.
        </h2>
        <Link href="#top" className="btn-pill">
          <Icon name="compass-rose" size={16} />
          Start mapping
        </Link>
      </section>
    </div>
  );
}
