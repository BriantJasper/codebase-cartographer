import Link from 'next/link';

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="site-header-brand" aria-label="Codebase Cartographer — home">
          <span className="display" style={{ fontSize: '1.15rem' }}>
            Codebase <em className="italic-serif">Cartographer</em>
          </span>
        </Link>
        <nav aria-label="Primary">
          <ul
            style={{
              listStyle: 'none',
              padding: 0,
              margin: 0,
              display: 'flex',
              gap: '1.25rem',
              alignItems: 'center',
            }}
          >
            <li>
              <Link href="/how-it-works" className="site-header-link">
                How it works
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
