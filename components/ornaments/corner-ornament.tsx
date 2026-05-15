import { Icon } from './icon';

type Corner = 'tl' | 'tr' | 'bl' | 'br';
type Variant = 'compass' | 'fleur' | 'knot' | 'ouroboros';

const VARIANT_TO_ICON = {
  compass: 'corner-compass',
  fleur: 'corner-fleur',
  knot: 'corner-knot',
  ouroboros: 'corner-ouroboros',
} as const;

export function CornerOrnament({
  corner,
  variant = 'compass',
  size = 22,
}: {
  corner: Corner;
  variant?: Variant;
  size?: number;
}) {
  return (
    <span className={`ornament-corner ${corner}`} aria-hidden="true">
      <Icon name={VARIANT_TO_ICON[variant]} size={size} />
    </span>
  );
}
