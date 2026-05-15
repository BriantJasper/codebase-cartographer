import Link from 'next/link';
import { Icon } from './ornaments/icon';
import { Divider } from './ornaments/divider';
import type { IconName } from '@/lib/render/icons';

const STEPS: Array<{ icon: IconName; heading: string; line: string }> = [
  {
    icon: 'village',
    heading: 'Files become settlements',
    line: 'A file with more lines becomes a larger town. Hub files become named cities.',
  },
  {
    icon: 'crossroads',
    heading: 'Imports become roads',
    line: 'Internal imports trace dashed roads between settlements. Long ones halo as highways.',
  },
  {
    icon: 'port',
    heading: 'Deps become foreign ports',
    line: 'Each external package anchors at the realm’s edge, with a trade route home.',
  },
];

export function HowItWorksTeaser() {
  return (
    <section>
      <Divider variant="fleur" />
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1.5rem',
          marginBottom: '1rem',
        }}
      >
        {STEPS.map((step) => (
          <div key={step.heading} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <Icon name={step.icon} size={42} title={step.heading} />
            <div className="display" style={{ fontSize: '1.1rem' }}>
              {step.heading}
            </div>
            <p style={{ color: 'var(--ink-soft)', fontSize: '0.9rem', lineHeight: 1.5, margin: 0 }}>
              {step.line}
            </p>
          </div>
        ))}
      </div>
      <div style={{ textAlign: 'right' }}>
        <Link href="/how-it-works" className="ink-link" style={{ fontSize: '0.9rem' }}>
          Read the map grammar →
        </Link>
      </div>
      <Divider variant="curlicue" />
    </section>
  );
}
