import { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';

/** Alternate URLs to try when a cover fails (smaller size, other endpoint). */
function alternates(src: string): string[] {
  const out: string[] = [];
  if (src.includes('covers.openlibrary.org') && src.endsWith('-L.jpg')) out.push(src.replace(/-L\.jpg$/, '-M.jpg'));
  const ia = src.match(/archive\.org\/download\/([^/]+)\//);
  if (ia) out.push(`https://archive.org/services/img/${ia[1]}`);
  if (src.includes('anilistcdn') && src.includes('/large/')) out.push(src.replace('/large/', '/medium/'));
  const pg = src.match(/gutenberg\.org\/cache\/epub\/(\d+)\/images\/cover\.jpg$/);
  if (pg) out.push(`https://www.gutenberg.org/cache/epub/${pg[1]}/pg${pg[1]}.cover.medium.jpg`);
  if (src.includes('gutenberg.org') && src.includes('.cover.medium.')) out.push(src.replace('.cover.medium.', '.cover.small.'));
  return out;
}

const PALETTE = [
  ['#F43F5E', '#7C3AED'],
  ['#0EA5E9', '#1E3A8A'],
  ['#F59E0B', '#B91C1C'],
  ['#10B981', '#065F46'],
  ['#E879F9', '#4C1D95'],
  ['#F97316', '#1F2937'],
];
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Lazy cover image: retries alternate sources, then falls back to a designed poster. */
export function Cover({
  src,
  title,
  color,
  className,
  eager = false,
  onFail,
}: {
  src: string;
  title: string;
  color?: string | null;
  className?: string;
  eager?: boolean;
  /** Called once every source has failed, so lists can drop the title instead of showing a placeholder. */
  onFail?: () => void;
}) {
  // Last resort: the same image through our own proxy (beats hotlink blocks and flaky CDNs).
  const chain = useMemo(() => {
    const direct = [src, ...alternates(src)];
    return /^https:\/\//.test(src) ? [...direct, `/api/img?url=${encodeURIComponent(src)}`] : direct;
  }, [src]);
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    setAttempt(0);
    setLoaded(false);
  }, [src]);
  const failed = attempt >= chain.length;
  useEffect(() => {
    if (failed) onFail?.();
  }, [failed, onFail]);
  const [a, b] = PALETTE[hash(title) % PALETTE.length]!;

  return (
    <div className={clsx('relative overflow-hidden bg-ink-800', className)} style={{ backgroundColor: color ?? undefined }}>
      {!loaded && !failed && <div className="halftone absolute inset-0 animate-pulse opacity-30" />}
      {failed && (
        <div className="absolute inset-0 flex flex-col justify-between p-3" style={{ background: `linear-gradient(150deg, ${a}, ${b})` }}>
          <div className="halftone absolute inset-0 opacity-25 mix-blend-overlay" />
          <span className="relative self-start rounded-sm bg-ink-950/80 px-1.5 py-0.5 font-mono text-[9px] tracking-widest text-paper uppercase">Comic Mania</span>
          <p className="relative font-comic text-[clamp(1rem,2.2vw,1.6rem)] leading-[0.95] text-paper text-ink-stroke">{title}</p>
        </div>
      )}
      {!failed && (
        <img
          key={chain[attempt]}
          src={chain[attempt]}
          alt=""
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={(e) => {
            // Some hosts answer a missing cover with a 1×1 placeholder.
            if ((e.currentTarget.naturalWidth || 0) < 8) setAttempt((n) => n + 1);
            else setLoaded(true);
          }}
          onError={() => setAttempt((n) => n + 1)}
          className={clsx('relative size-full object-cover transition-opacity duration-500', loaded ? 'opacity-100' : 'opacity-0')}
        />
      )}
    </div>
  );
}
