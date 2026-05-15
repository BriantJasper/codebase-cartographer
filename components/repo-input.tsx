'use client';

import { useEffect, useState, useTransition, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

export function RepoInput() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [submitting, setSubmitting] = useState(false);

  // Featured-repo cards link to `/?repo=<encoded>`. Prefill the input on
  // mount and on subsequent search-param changes (without auto-submitting).
  useEffect(() => {
    const repo = searchParams.get('repo');
    if (repo) setValue(repo);
  }, [searchParams]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/maps', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ repoUrl: value }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? 'Something went wrong.');
        return;
      }
      startTransition(() => {
        router.push(`/map/${data.id}`);
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  const busy = submitting || pending;

  return (
    <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
      <div style={{ display: 'flex', gap: '0.6rem' }}>
        <input
          className="input"
          type="text"
          placeholder="https://github.com/owner/repo"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={busy}
          aria-label="GitHub repository URL"
        />
        <button className="btn btn-solid" type="submit" disabled={busy || value.length === 0}>
          {busy ? 'Mapping…' : 'Map →'}
        </button>
      </div>
      {error && (
        <p className="mono-meta" style={{ color: 'var(--accent)' }}>
          {error}
        </p>
      )}
      {busy && !error && (
        <p className="mono-meta">Fetching, parsing, narrating, rendering — usually 5–15s.</p>
      )}
    </form>
  );
}
