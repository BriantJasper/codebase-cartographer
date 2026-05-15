import { Icon } from './icon';
import type { IconName } from '@/lib/render/icons';

type Variant = 'fleur' | 'curlicue' | 'ship' | 'star';

const VARIANT_TO_ICON: Record<Variant, IconName> = {
  fleur: 'fleur-de-lis',
  curlicue: 'curlicue',
  ship: 'tall-ship',
  star: 'corner-compass',
};

export function Divider({
  variant = 'fleur',
  size = 22,
}: {
  variant?: Variant;
  size?: number;
}) {
  return (
    <div className="section-rule" aria-hidden="true">
      <Icon name={VARIANT_TO_ICON[variant]} size={size} />
    </div>
  );
}
