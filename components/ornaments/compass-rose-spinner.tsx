import { Icon } from './icon';

export function CompassRoseSpinner({
  size = 40,
  label = 'Rendering',
}: {
  size?: number;
  label?: string;
}) {
  return (
    <span
      role="status"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        color: 'var(--ink-soft)',
      }}
    >
      <span className="compass-spin" style={{ display: 'inline-flex' }}>
        <Icon name="compass-rose" size={size} />
      </span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
