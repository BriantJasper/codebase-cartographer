import Link from 'next/link';
import { Icon } from './ornaments/icon';
import { Divider } from './ornaments/divider';
import { FEATURED_REPOS } from '@/lib/featured-repos';

export function SiteFooter() {
  // Picks three featured repos for the "Try a realm" column. Keeping the
  // featured list as the single source of truth.
  const tryThese = FEATURED_REPOS.slice(0, 3);

  return (
    <footer
      style={{
        maxWidth: 1180,
        margin: '0 auto',
        padding: '4rem var(--gutter) 3.5rem',
      }}
    >
      <Divider variant="curlicue" />

      <div className="footer-grid" style={{ marginTop: '2.5rem' }}>
        <div>
          <div
            className="display"
            style={{ fontSize: '1.4rem', marginBottom: '0.5rem' }}
          >
            Codebase Cartographer
          </div>
          <p
            className="italic-serif"
            style={{
              color: 'var(--ink-soft)',
              fontSize: '0.9rem',
              maxWidth: '32ch',
              margin: 0,
              lineHeight: 1.55,
            }}
          >
            Asking how a codebase reads, drawn by wonder — composing fantasy
            maps from public repositories.
          </p>
        </div>

        <div>
          <div className="mono-meta" style={{ marginBottom: '0.7rem' }}>Try a realm</div>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {tryThese.map((r) => (
              <li key={r.url}>
                <Link
                  href={`/?repo=${encodeURIComponent(r.url)}#top`}
                  className="ink-link"
                  style={{ fontSize: '0.85rem', padding: 0 }}
                >
                  {r.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <div className="mono-meta" style={{ marginBottom: '0.7rem' }}>Learn</div>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <li>
              <Link href="/how-it-works" className="ink-link" style={{ fontSize: '0.85rem', padding: 0 }}>
                How it works
              </Link>
            </li>
            <li>
              <Link href="/#top" className="ink-link" style={{ fontSize: '0.85rem', padding: 0 }}>
                Map a repository
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <div className="mono-meta" style={{ marginBottom: '0.7rem' }}>Project</div>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            <li>
              <Link
                href="https://github.com"
                target="_blank"
                rel="noreferrer"
                className="ink-link"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.85rem',
                  padding: 0,
                }}
              >
                <Icon name="tall-ship" size={14} />
                GitHub
              </Link>
            </li>
            <li className="italic-serif" style={{ fontSize: '0.85rem', color: 'var(--ink-soft)' }}>
              Mare tenebrosum · sole invicto
            </li>
          </ul>
        </div>
      </div>

      <div
        style={{
          marginTop: '3rem',
          paddingTop: '1.5rem',
          borderTop: '1px solid var(--rule)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '0.75rem',
          color: 'var(--ink-soft)',
          flexWrap: 'wrap',
          gap: '0.5rem',
        }}
      >
        <span className="mono-meta">© {new Date().getFullYear()} Codebase Cartographer</span>
        <span className="italic-serif">Drawn at the cartographer's table.</span>
      </div>
    </footer>
  );
}
