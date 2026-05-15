import Link from 'next/link';
import { Icon } from '@/components/ornaments/icon';
import { CornerOrnament } from '@/components/ornaments/corner-ornament';
import { DriftingCreature } from '@/components/ornaments/drifting-creature';
import { Divider } from '@/components/ornaments/divider';

export default function NotFound() {
  return (
    <div
      style={{
        maxWidth: 560,
        margin: '0 auto',
        padding: 'clamp(3rem, 12vh, 10rem) var(--gutter)',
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
        <CornerOrnament corner="tl" variant="compass" />
        <CornerOrnament corner="tr" variant="compass" />
        <CornerOrnament corner="bl" variant="fleur" />
        <CornerOrnament corner="br" variant="fleur" />

        <DriftingCreature name="tall-ship" size={96} opacity={0.45} />

        <h1 className="display" style={{ fontSize: '2.5rem', margin: '1rem 0 0.5rem' }}>
          Terra Incognita.
        </h1>
        <p
          className="italic-serif"
          style={{ color: 'var(--ink-soft)', fontSize: '1.05rem', margin: 0 }}
        >
          This realm has not been charted.
        </p>

        <Divider variant="curlicue" />

        <Link
          href="/"
          className="btn btn-outline"
          style={{ display: 'inline-flex' }}
        >
          <Icon name="compass-rose" size={16} />
          Return to the cartographer’s table
        </Link>
      </div>
    </div>
  );
}
