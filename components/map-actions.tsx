'use client';

import { useRef, useState } from 'react';

type Props = {
  shareUrl: string;
  svgDownloadHref: string;
  svgFileName: string;
  repoUrl: string;
};

type CopyState = 'idle' | 'copied' | 'fallback' | 'error';

export function MapActions({ shareUrl, svgDownloadHref, svgFileName, repoUrl }: Props) {
  const [state, setState] = useState<CopyState>('idle');
  const fallbackInputRef = useRef<HTMLInputElement | null>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setState('copied');
      setTimeout(() => setState('idle'), 2000);
    } catch {
      setState('fallback');
      requestAnimationFrame(() => {
        const el = fallbackInputRef.current;
        if (el) {
          el.focus();
          el.select();
        }
      });
    }
  }

  return (
    <div className="map-actions-print-hide" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        <button
          type="button"
          onClick={copy}
          className="btn btn-outline"
          style={{ fontSize: '0.85rem', padding: '0.5rem 0.85rem' }}
        >
          {state === 'copied' ? 'Copied ✓' : 'Copy link'}
        </button>
        <a
          href={svgDownloadHref}
          download={svgFileName}
          className="btn btn-outline"
          style={{ fontSize: '0.85rem', padding: '0.5rem 0.85rem' }}
        >
          Download SVG
        </a>
        <a
          href={repoUrl}
          target="_blank"
          rel="noreferrer"
          className="btn btn-outline"
          style={{ fontSize: '0.85rem', padding: '0.5rem 0.85rem' }}
        >
          View source ↗
        </a>
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {state === 'copied' ? 'Link copied to clipboard' : ''}
      </span>

      {state === 'fallback' && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.3rem',
            fontSize: '0.75rem',
            color: 'var(--ink-soft)',
          }}
        >
          <label htmlFor="share-fallback" className="mono-meta">
            Copy manually
          </label>
          <input
            id="share-fallback"
            ref={fallbackInputRef}
            type="text"
            readOnly
            value={shareUrl}
            className="input"
            style={{ fontSize: '0.8rem', padding: '0.4rem 0.6rem' }}
            onFocus={(e) => e.currentTarget.select()}
          />
        </div>
      )}
    </div>
  );
}
