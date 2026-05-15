import { Icon } from './icon';
import type { IconName } from '@/lib/render/icons';

type Creature = 'sea-serpent' | 'kraken' | 'whale' | 'tall-ship';

export function DriftingCreature({
  name,
  size = 96,
  opacity = 0.18,
  style,
}: {
  name: Creature;
  size?: number;
  opacity?: number;
  style?: React.CSSProperties;
}) {
  return (
    <span
      aria-hidden="true"
      className="ornament-drift"
      style={{
        display: 'inline-block',
        opacity,
        color: 'var(--ink-soft)',
        pointerEvents: 'none',
        ...style,
      }}
    >
      <Icon name={name as IconName} size={size} />
    </span>
  );
}
