// Site-side wrapper around the SVG symbol bodies defined in lib/render/icons.ts.
// Coupling: if ICON_BODY's record shape changes, this needs updating.
// The icon bodies bake their stroke/fill colors at module load (PALETTE.ink /
// PALETTE.parchment) — biome-mark and marginalia glyphs use currentColor, so
// those tint correctly via the wrapper's `color` style; settlement and chrome
// icons always render ink-on-parchment regardless.
import { ICON_BODY, type IconName } from '@/lib/render/icons';

export type IconProps = {
  name: IconName;
  size?: number;
  /** When provided, renders <title> + aria-labelledby. Otherwise aria-hidden. */
  title?: string;
  className?: string;
  style?: React.CSSProperties;
};

let titleSeq = 0;

export function Icon({ name, size = 24, title, className, style }: IconProps) {
  const titleId = title ? `icon-title-${++titleSeq}` : undefined;
  const body = title
    ? `<title id="${titleId}">${escape(title)}</title>${ICON_BODY[name]}`
    : ICON_BODY[name];
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-labelledby={titleId}
      className={className}
      style={{ display: 'inline-block', verticalAlign: 'middle', overflow: 'visible', ...style }}
      dangerouslySetInnerHTML={{ __html: body }}
    />
  );
}

function escape(s: string): string {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}
