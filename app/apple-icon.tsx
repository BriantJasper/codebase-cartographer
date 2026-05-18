import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

const PAPER = '#F5E9D0';
const INK = '#2A1F18';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: PAPER,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 36,
        }}
      >
        <svg width="140" height="140" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
          <circle cx="16" cy="16" r="13" fill={PAPER} stroke={INK} strokeWidth="1.4" />
          <path d="M16 3 L18 16 L16 29 L14 16 Z" fill={INK} />
          <path d="M3 16 L16 14 L29 16 L16 18 Z" fill={INK} fillOpacity="0.55" />
          <circle cx="16" cy="16" r="1.4" fill={PAPER} />
        </svg>
      </div>
    ),
    size,
  );
}
