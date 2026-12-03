'use client';

import { useState, type FormEvent } from "react";
import styles from './page.module.css';

type CreateLinkResponse = { code: string; shortUrl: string, originalUrl: string };
type ApiError = { error: string, details?: { failed: string; message: string }[] };

export default function Home() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CreateLinkResponse | null>(null);
  const [copied, setCopied] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    setCopied(false);

    try {
      const res = await fetch('/api/links', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();

      if (!res.ok) {
        const err = data as ApiError;
        setError(err.details?.[0]?.message ?? err.error ?? 'something went wrong');
        return;
      }
      setResult(data as CreateLinkResponse);
    } catch {
      setError('could not reach the server');
    } finally {
      setLoading(false);
    }
  }

  async function copy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.shortUrl);
      setCopied(true);
    } catch {
      setError('copy failed, please copy manually');
    }
  }

  return (
    <main className={styles.main}>
      <h1 className={styles.title}>Geass</h1>
      <p className={styles.subtitle}>Long url to Short url</p>

      <form onSubmit={onSubmit} className={styles.form}>
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://example.com/very/very/long/path"
          className={styles.input}
          aria-label="URL to shorten"
        />
        <button type="submit" disabled={loading || !url.trim()} className={styles.button}>
          {loading ? 'shortening...' : 'shorten'}
        </button>
      </form>

      {error && <p className={styles.error} role="alert">{error}</p>}

      {result && (
        <div className={styles.result}>
          <div className={styles.resultRow}>
            <a href={result.shortUrl} target="_blank" rel="noreferrer" className={styles.link}>
              {result.shortUrl}
            </a>
            <button type="button" onClick={copy} className={styles.button}>
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <p className={styles.original}>Redirects to {result.originalUrl}</p>
        </div>
      )}
    </main>
  );
}
