'use client';

import Link from 'next/link';
import { Icon } from '@/components/ornaments/icon';
import { CornerOrnament } from '@/components/ornaments/corner-ornament';
import { Divider } from '@/components/ornaments/divider';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const message = (error.message ?? '').slice(0, 240);

  return (
    <div
      style={{
        maxWidth: 600,
        margin: '0 auto',
        padding: 'clamp(3rem, 10vh, 8rem) var(--gutter)',
      }}
    >
      <div
        className="card-lift"
        style={{
          position: 'relative',
          padding: '2.75rem 2rem 2.5rem',
          textAlign: 'center',
          background: 'var(--grad-paper-tilt)',
        }}
      >
        <CornerOrnament corner="tl" variant="ouroboros" />
        <CornerOrnament corner="tr" variant="ouroboros" />
        <CornerOrnament corner="bl" variant="ouroboros" />
        <CornerOrnament corner="br" variant="ouroboros" />

        <Icon name="kraken" size={120} title="Kraken" style={{ color: 'var(--ink-soft)' }} />

        <h1 className="display" style={{ fontSize: '2.5rem', margin: '1rem 0 0.5rem' }}>
          Here be dragons.
        </h1>
        <p
          className="italic-serif"
          style={{
            color: 'var(--ink-soft)',
            fontSize: '1rem',
            margin: 0,
            maxWidth: '52ch',
            marginInline: 'auto',
          }}
        >
          {message || 'An uncharted storm has overtaken this passage.'}
        </p>

        <Divider variant="curlicue" />

        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button type="button" onClick={reset} className="btn btn-solid">
            Try again
          </button>
          <Link href="/" className="btn btn-outline">
            <Icon name="compass-rose" size={16} />
            Back to the map room
          </Link>
        </div>

        {error.digest && (
          <p className="mono-meta" style={{ marginTop: '1.5rem' }}>
            Digest: {error.digest}
          </p>
        )}
      </div>
    </div>
  );
}
