import { CompassRoseSpinner } from '@/components/ornaments/compass-rose-spinner';

export default function Loading() {
  return (
    <div
      style={{
        minHeight: '40vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.85rem',
        padding: '3rem var(--gutter)',
        color: 'var(--ink-soft)',
      }}
    >
      <CompassRoseSpinner size={56} label="Loading" />
      <p className="italic-serif" style={{ margin: 0 }}>
        Charting the page…
      </p>
    </div>
  );
}
