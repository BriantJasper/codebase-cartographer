'use client';

import { useState } from 'react';

type Props = {
  shareUrl: string;
  svgDownloadHref: string;
  svgFileName: string;
  repoUrl: string;
};

export function MapActions({ shareUrl, svgDownloadHref, svgFileName, repoUrl }: Props) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Fallback: focus a temporary input so the user can ctrl-c.
      window.prompt('Copy this URL:', shareUrl);
    }
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
      <button type="button" onClick={copy} className="btn btn-outline" style={{ fontSize: '0.85rem', padding: '0.5rem 0.85rem' }}>
        {copied ? 'Copied ✓' : 'Copy link'}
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
  );
}
