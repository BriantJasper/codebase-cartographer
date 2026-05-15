import { ImageResponse } from 'next/og';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db/client';
import { maps } from '@/lib/db/schema';

export const runtime = 'nodejs';
export const contentType = 'image/png';
export const size = { width: 1200, height: 630 };
export const alt = 'Codebase Cartographer — illustrated repository map';

/* Parchment palette (oklch tokens converted to sRGB — Satori does not
   reliably handle oklch). Mirrors lib/render/ and globals.css. */
const PAPER = '#f3ede0';
const PAPER_DEEP = '#ebe2cf';
const INK = '#2a221c';
const INK_SOFT = '#645a4e';
const RULE = '#d8d0bd';
const ACCENT = '#9a3b14';

async function loadFont(family: string, weightUrl: string): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=${family}`,
      { headers: { 'User-Agent': 'Mozilla/5.0' } },
    ).then((r) => r.text());
    const url = css.match(/src:\s*url\((https:\/\/[^)]+)\)/)?.[1] ?? weightUrl;
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.arrayBuffer();
  } catch {
    return null;
  }
}

type RouteProps = { params: Promise<{ id: string }> };

export default async function OgImage({ params }: RouteProps) {
  const { id } = await params;
  const rows = await db
    .select({
      status: maps.status,
      repoOwner: maps.repoOwner,
      repoName: maps.repoName,
      commitSha: maps.commitSha,
      fileCount: maps.fileCount,
      loc: maps.loc,
      narrationJson: maps.narrationJson,
    })
    .from(maps)
    .where(eq(maps.id, id))
    .limit(1);
  const row = rows[0];

  const [cardo, garamond] = await Promise.all([
    loadFont(
      'Cardo',
      'https://fonts.gstatic.com/s/cardo/v19/wlp_gwjKBV1pqiv_1oAZ2H5O.ttf',
    ),
    loadFont(
      'EB+Garamond:ital@1',
      'https://fonts.gstatic.com/s/ebgaramond/v30/SlGFmQSNjdsmc35JDF1K5GR4PSqz6Y8N6vp9Q5Q.ttf',
    ),
  ]);

  const fonts: Array<{
    name: string;
    data: ArrayBuffer;
    weight?: 400;
    style?: 'normal' | 'italic';
  }> = [];
  if (cardo) fonts.push({ name: 'Cardo', data: cardo, weight: 400, style: 'normal' });
  if (garamond)
    fonts.push({ name: 'Garamond', data: garamond, weight: 400, style: 'italic' });

  if (!row || row.status !== 'rendered') {
    return new ImageResponse(<Fallback />, { ...size, fonts });
  }

  const narration = row.narrationJson;
  const realmName = narration?.realmName ?? `${row.repoOwner}/${row.repoName}`;
  const cartouche = narration?.cartouche ?? null;
  const regions = narration?.regions?.slice(0, 4) ?? [];
  const shortSha = row.commitSha.slice(0, 7);

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          background: PAPER,
          color: INK,
          fontFamily: 'Cardo, serif',
          padding: '56px 64px',
          position: 'relative',
        }}
      >
        {/* outer rule frame */}
        <div
          style={{
            position: 'absolute',
            inset: '24px',
            border: `1px solid ${RULE}`,
            borderRadius: 4,
            display: 'flex',
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: '30px',
            border: `1px solid ${RULE}`,
            borderRadius: 2,
            display: 'flex',
          }}
        />

        {/* corner ornaments */}
        <CornerOrnament style={{ top: 34, left: 44 }} />
        <CornerOrnament style={{ top: 34, right: 44 }} />
        <CornerOrnament style={{ bottom: 34, left: 44 }} />
        <CornerOrnament style={{ bottom: 34, right: 44 }} />

        {/* header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontFamily: 'sans-serif',
            fontSize: 18,
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            color: INK_SOFT,
            marginBottom: 48,
          }}
        >
          <span>Codebase Cartographer</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span>{`Realm Sheet · ${shortSha}`}</span>
            <InlineCompass />
          </div>
        </div>

        {/* realm name */}
        <div
          style={{
            display: 'flex',
            fontFamily: 'Cardo, serif',
            fontSize: realmName.length > 32 ? 80 : 104,
            lineHeight: 1.05,
            letterSpacing: '-0.01em',
            color: INK,
            marginBottom: 24,
            maxWidth: 1040,
          }}
        >
          {realmName}
        </div>

        {/* cartouche */}
        {cartouche && (
          <div
            style={{
              display: 'flex',
              fontFamily: 'Garamond, serif',
              fontStyle: 'italic',
              fontSize: 30,
              lineHeight: 1.4,
              color: INK_SOFT,
              maxWidth: 980,
              marginBottom: 'auto',
            }}
          >
            {truncate(cartouche, 200)}
          </div>
        )}

        {/* tall-ship marker centered above the footer rule */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            marginTop: 'auto',
            paddingTop: 8,
          }}
        >
          <InlineTallShip />
        </div>

        {/* footer */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            paddingTop: 16,
            borderTop: `1px solid ${RULE}`,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div
              style={{
                fontFamily: 'sans-serif',
                fontSize: 14,
                letterSpacing: '0.16em',
                textTransform: 'uppercase',
                color: INK_SOFT,
              }}
            >
              Surveyed
            </div>
            <div
              style={{
                display: 'flex',
                fontFamily: 'ui-monospace, monospace',
                fontSize: 22,
                color: INK,
              }}
            >
              {`${row.repoOwner}/${row.repoName}`}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 32,
              fontFamily: 'sans-serif',
              fontSize: 18,
              color: INK_SOFT,
            }}
          >
            {regions.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <StatDot />
                <span>{regions.length} regions</span>
              </div>
            )}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <StatDot />
              <span>{row.fileCount.toLocaleString()} files</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <StatDot />
              <span>{row.loc.toLocaleString()} LOC</span>
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}

function Fallback() {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: PAPER,
        color: INK,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        fontFamily: 'Cardo, serif',
        padding: 64,
      }}
    >
      <div
        style={{
          fontFamily: 'sans-serif',
          fontSize: 18,
          letterSpacing: '0.16em',
          textTransform: 'uppercase',
          color: INK_SOFT,
          marginBottom: 24,
        }}
      >
        Codebase Cartographer
      </div>
      <div style={{ fontSize: 96, color: INK, marginBottom: 16 }}>Terra Incognita</div>
      <div
        style={{
          fontFamily: 'Garamond, serif',
          fontStyle: 'italic',
          fontSize: 30,
          color: INK_SOFT,
          maxWidth: 800,
          textAlign: 'center',
          display: 'flex',
        }}
      >
        This realm has not yet been surveyed.
      </div>
    </div>
  );
}

/* Inline SVG primitives — Satori supports basic <svg> with <path>/<circle>/
   <line>. No <text>, no <use href>, no patterns. Keep these flat. */

function StatDot() {
  return (
    <svg width={14} height={14} viewBox="0 0 14 14" style={{ display: 'block' }}>
      <path d="M7 1 L8.5 5.5 L13 7 L8.5 8.5 L7 13 L5.5 8.5 L1 7 L5.5 5.5 Z" fill={ACCENT} />
    </svg>
  );
}

function InlineCompass() {
  return (
    <svg width={28} height={28} viewBox="0 0 32 32" style={{ display: 'block' }}>
      <circle cx="16" cy="16" r="13" fill="none" stroke={INK_SOFT} strokeWidth="1.2" />
      <path d="M16 4 L18 16 L16 28 L14 16 Z" fill={INK_SOFT} />
      <path d="M4 16 L16 14 L28 16 L16 18 Z" fill={INK_SOFT} opacity="0.55" />
    </svg>
  );
}

function InlineTallShip() {
  return (
    <svg width={120} height={32} viewBox="0 0 120 32" style={{ display: 'block' }}>
      {/* sea waves */}
      <path
        d="M0 26 Q15 22 30 26 T60 26 T90 26 T120 26"
        fill="none"
        stroke={INK_SOFT}
        strokeWidth="0.8"
        opacity="0.4"
      />
      {/* hull */}
      <path d="M44 22 L76 22 L72 28 L48 28 Z" fill={INK_SOFT} opacity="0.85" />
      {/* masts */}
      <line x1="54" y1="6" x2="54" y2="22" stroke={INK_SOFT} strokeWidth="1.1" />
      <line x1="66" y1="6" x2="66" y2="22" stroke={INK_SOFT} strokeWidth="1.1" />
      {/* sails */}
      <path d="M54 8 L62 18 L54 18 Z" fill={ACCENT} opacity="0.7" />
      <path d="M66 8 L74 18 L66 18 Z" fill={ACCENT} opacity="0.7" />
    </svg>
  );
}

function CornerOrnament({ style }: { style: React.CSSProperties }) {
  // Use inline SVG instead of the ✦ char — Google Fonts can't serve a
  // dynamic font for that glyph (status 400), which crashes Satori.
  return (
    <div
      style={{
        position: 'absolute',
        width: 22,
        height: 22,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        ...style,
      }}
    >
      <svg width={22} height={22} viewBox="0 0 22 22">
        <path
          d="M11 1 L13 9 L21 11 L13 13 L11 21 L9 13 L1 11 L9 9 Z"
          fill={PAPER_DEEP}
        />
      </svg>
    </div>
  );
}

function truncate(s: string, max: number): string {
  if (s.length <= max) return s;
  return s.slice(0, max - 1).trimEnd() + '…';
}
