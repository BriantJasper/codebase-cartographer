import { Icon } from './ornaments/icon';
import type { IconName } from '@/lib/render/icons';

const LEGEND: Array<{ icon: IconName; term: string; def: string }> = [
  { icon: 'village', term: 'Settlements', def: 'Files. Bigger = more lines.' },
  { icon: 'crossroads', term: 'Roads', def: 'Internal imports between files.' },
  { icon: 'port', term: 'Foreign ports', def: 'External packages on the realm’s edge.' },
  { icon: 'peak-mark', term: 'Biomes', def: 'Each region’s terrain hints at its purpose.' },
];

export function MapLegend() {
  return (
    <section>
      <div className="mono-meta" style={{ marginBottom: '0.5rem' }}>Read this map</div>
      <dl style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', margin: 0 }}>
        {LEGEND.map((row) => (
          <div
            key={row.term}
            style={{
              display: 'grid',
              gridTemplateColumns: '20px 1fr',
              gap: '0.55rem',
              alignItems: 'baseline',
            }}
          >
            <dt aria-hidden="true" style={{ color: 'var(--ink-soft)' }}>
              <Icon name={row.icon} size={16} />
            </dt>
            <dd style={{ margin: 0, fontSize: '0.85rem', color: 'var(--ink-soft)' }}>
              <span style={{ color: 'var(--ink)', fontFamily: 'var(--font-italic)', fontStyle: 'italic' }}>
                {row.term}.
              </span>{' '}
              {row.def}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
