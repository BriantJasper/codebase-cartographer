import Link from 'next/link';
import { FEATURED_REPOS } from '@/lib/featured-repos';
import { CornerOrnament } from './ornaments/corner-ornament';

// Each card links to /?repo=<url>. RepoInput picks up the param on mount and
// prefills its value; the user reviews the URL and clicks Map. This avoids
// auto-submitting the pipeline from a single click.
export function FeaturedRepos() {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
        gap: '0.85rem',
      }}
    >
      {FEATURED_REPOS.map((repo, i) => (
        <Link
          key={repo.url}
          href={`/?repo=${encodeURIComponent(repo.url)}#top`}
          className="card-lift fade-up"
          scroll
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.35rem',
            padding: '1rem 1.1rem 1.05rem',
            textDecoration: 'none',
            color: 'inherit',
            animationDelay: `${i * 60}ms`,
          }}
        >
          <CornerOrnament corner="tl" variant="fleur" size={16} />
          <CornerOrnament corner="br" variant="compass" size={16} />
          <span className="italic-serif" style={{ fontSize: '1.05rem', color: 'var(--ink)' }}>
            {repo.tagline}
          </span>
          <span className="mono-meta" style={{ marginTop: '0.1rem' }}>
            {repo.label}
          </span>
        </Link>
      ))}
    </div>
  );
}
