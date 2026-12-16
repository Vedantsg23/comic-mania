import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Columns2, ExternalLink, Loader2, Maximize, Rows3, X, ZoomIn, ZoomOut } from 'lucide-react';
import clsx from 'clsx';
import { useLibraryStore, useReadingProgress } from '@/hooks/useLibraryStore';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { archiveDetails, issueLabel, issuePage } from '@/services/library';
import type { LibraryItem, ReadableIssue } from '@/types/library';

type Mode = 'page' | 'spread' | 'scroll';
const ZOOM_STEP = 0.25;
const ZOOM_MAX = 3;

/**
 * Full-screen reader for complete public-domain issues. Pages stream from archive.org,
 * with prefetching, keyboard/swipe navigation, a scrubber, zoom and saved progress.
 */
export function IssueReader() {
  const reading = useLibraryStore((s) => s.reading);
  return <AnimatePresence>{reading && <Reader key={reading.item.id + reading.index} item={reading.item} index={reading.index} />}</AnimatePresence>;
}

function Reader({ item, index }: { item: LibraryItem; index: number }) {
  const close = useLibraryStore((s) => s.closeReader);
  const readIssue = useLibraryStore((s) => s.read);
  const issues = item.issues!;
  const issue = issues[index]!;
  const progressKey = `${issue.id}:${issue.sub ?? ''}:${issue.start ?? 0}`;
  const saved = useReadingProgress((s) => s.pages[progressKey]);
  const setSaved = useReadingProgress((s) => s.setPage);
  const wide = useMediaQuery('(min-width: 1024px)');
  const [mode, setMode] = useState<Mode>(() => (window.matchMedia('(min-width: 1024px)').matches ? 'spread' : 'page'));
  const [page, setPage] = useState(() => Math.min(saved ?? 0, issue.pages - 1));
  const [zoom, setZoomRaw] = useState(1);
  const setZoom = (z: number | ((z: number) => number)) =>
    setZoomRaw((prev) => Math.round(Math.min(ZOOM_MAX, Math.max(1, typeof z === 'function' ? z(prev) : z)) * 100) / 100);
  const zoomed = zoom > 1;
  const panRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; sl: number; st: number; moved: boolean } | null>(null);
  const [chrome, setChrome] = useState(true);
  const rootRef = useRef<HTMLDivElement>(null);
  const width = wide ? 1100 : 900;
  const step = mode === 'spread' && page > 0 ? 2 : 1;

  useEffect(() => setSaved(progressKey, page), [progressKey, page, setSaved]);
  // Keep the zoomed page centred.
  useEffect(() => {
    const el = panRef.current;
    if (!el || zoom <= 1) return;
    requestAnimationFrame(() => {
      el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
    });
  }, [zoom, page]);
  useEffect(() => {
    if (!wide && mode === 'spread') setMode('page');
  }, [wide, mode]);

  const go = useCallback(
    (dir: 1 | -1) => {
      setZoomRaw(1);
      setPage((p) => {
        if (dir === 1) {
          const next = p === 0 ? 1 : p + step;
          if (next >= issue.pages) {
            if (index < issues.length - 1) readIssue(item, index + 1);
            return p;
          }
          return next;
        }
        if (p === 0) {
          if (index > 0) readIssue(item, index - 1);
          return 0;
        }
        return Math.max(0, p - step);
      });
    },
    [step, issue.pages, index, issues.length, item, readIssue],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      else if (mode !== 'scroll' && (e.key === 'ArrowRight' || e.key === ' ')) (e.preventDefault(), go(1));
      else if (mode !== 'scroll' && e.key === 'ArrowLeft') go(-1);
      else if (e.key === '+' || e.key === '=') setZoom((z) => z + ZOOM_STEP);
      else if (e.key === '-' || e.key === '_') setZoom((z) => z - ZOOM_STEP);
      else if (e.key === '0') setZoom(1);
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [go, close, mode]);

  // Prefetch the next few pages.
  useEffect(() => {
    if (mode === 'scroll') return;
    for (let i = 1; i <= 4; i++) {
      const n = page + i;
      if (n < issue.pages) new Image().src = issuePage(issue, n, width);
    }
  }, [page, issue, width, mode]);

  // Swipe.
  const touch = useRef<number | null>(null);
  const onTouchStart = (e: React.TouchEvent) => (touch.current = e.touches[0]?.clientX ?? null);
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touch.current === null || zoomed) return;
    const dx = (e.changedTouches[0]?.clientX ?? 0) - touch.current;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
    touch.current = null;
  };

  const visible = mode === 'spread' && page > 0 ? [page, page + 1].filter((n) => n < issue.pages) : [page];

  return (
    <motion.div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${item.title} ${issueLabel(issue)}`}
      data-lenis-prevent
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[80] flex flex-col bg-ink-950"
    >
      {/* Top bar */}
      <div className={clsx('absolute inset-x-0 top-0 z-10 flex items-center gap-2 bg-gradient-to-b from-ink-950 to-transparent p-3 transition-opacity sm:gap-3 sm:p-4', chrome ? 'opacity-100' : 'pointer-events-none opacity-0')}>
        <button type="button" onClick={close} aria-label="Close reader" className="rounded-full border border-white/15 bg-ink-900/70 p-2 hover:border-accent">
          <X className="size-5" />
        </button>
        <div className="min-w-0">
          <p className="truncate font-comic text-xl leading-none text-paper sm:text-2xl">
            {item.title} <span className="text-accent">{issueLabel(issue)}</span>
          </p>
          <p className="font-mono text-[10px] tracking-widest text-paper/50 uppercase">
            {item.publisher} · {issue.date?.slice(0, 4) ?? item.years} · {item.license ?? 'public domain'}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <select
            aria-label="Issue"
            value={index}
            onChange={(e) => readIssue(item, Number(e.target.value))}
            className="hidden rounded-full border border-white/15 bg-ink-900/70 px-3 py-1.5 text-sm sm:block"
          >
            {issues.map((iss, i) => (
              <option key={iss.id} value={i}>
                {iss.label ?? `Issue #${iss.number}`}
              </option>
            ))}
          </select>
          <ModeButton active={mode === 'page'} onClick={() => setMode('page')} label="Single page">
            <Maximize className="size-4" />
          </ModeButton>
          {wide && (
            <ModeButton active={mode === 'spread'} onClick={() => setMode('spread')} label="Two-page spread">
              <Columns2 className="size-4" />
            </ModeButton>
          )}
          <ModeButton active={mode === 'scroll'} onClick={() => setMode('scroll')} label="Vertical scroll">
            <Rows3 className="size-4" />
          </ModeButton>
          <div className="flex items-center rounded-full border border-white/15 bg-ink-900/70">
            <button type="button" onClick={() => setZoom((z) => z - ZOOM_STEP)} disabled={zoom <= 1} aria-label="Zoom out" title="Zoom out (−)" className="rounded-full p-2 hover:text-accent disabled:opacity-30">
              <ZoomOut className="size-4" />
            </button>
            <button type="button" onClick={() => setZoom(1)} aria-label="Reset zoom" title="Reset zoom (0)" className="w-11 font-mono text-[11px] text-paper/80 hover:text-accent">
              {Math.round(zoom * 100)}%
            </button>
            <button type="button" onClick={() => setZoom((z) => z + ZOOM_STEP)} disabled={zoom >= ZOOM_MAX} aria-label="Zoom in" title="Zoom in (+)" className="rounded-full p-2 hover:text-accent disabled:opacity-30">
              <ZoomIn className="size-4" />
            </button>
          </div>
          <a href={issue.pageUrls ? item.sourceUrl : archiveDetails(issue.id)} target="_blank" rel="noreferrer" aria-label="Open on Internet Archive" className="hidden rounded-full border border-white/15 bg-ink-900/70 p-2 hover:border-accent sm:block">
            <ExternalLink className="size-4" />
          </a>
        </div>
      </div>

      {/* Pages */}
      {mode === 'scroll' ? (
        <ScrollPages issue={issue} start={page} width={zoomed ? 1800 : width} zoom={zoom} onPage={setPage} />
      ) : (
        <div
          ref={panRef}
          className={clsx('relative flex flex-1', zoomed ? 'cursor-grab overflow-auto active:cursor-grabbing' : 'items-center justify-center overflow-hidden')}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          onWheel={(e) => {
            if (!e.ctrlKey && !e.metaKey) return;
            e.preventDefault();
            setZoom((z) => z + (e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP));
          }}
          onDoubleClick={() => setZoom((z) => (z > 1 ? 1 : 2))}
          onPointerDown={(e) => {
            if (!zoomed || e.pointerType === 'touch' || !panRef.current) return;
            drag.current = { x: e.clientX, y: e.clientY, sl: panRef.current.scrollLeft, st: panRef.current.scrollTop, moved: false };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d || !panRef.current) return;
            const dx = e.clientX - d.x;
            const dy = e.clientY - d.y;
            if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
            panRef.current.scrollLeft = d.sl - dx;
            panRef.current.scrollTop = d.st - dy;
          }}
          onPointerUp={() => window.setTimeout(() => (drag.current = null))}
          onClick={(e) => {
            if (zoomed) return;
            const x = e.clientX / window.innerWidth;
            if (x < 0.3) go(-1);
            else if (x > 0.7) go(1);
            else setChrome((c) => !c);
          }}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={visible.join('-')}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: 0.28 }}
              className={clsx('flex gap-1', zoomed ? 'm-auto shrink-0 items-start px-4 pt-20 pb-28' : 'h-full w-full items-center justify-center px-2 pt-16 pb-24 sm:px-16')}
            >
              {visible.map((n) => (
                <PageImg
                  key={n}
                  src={issuePage(issue, n, zoomed ? 1800 : width)}
                  n={n}
                  style={zoomed ? { height: `calc((100svh - 10rem) * ${zoom})`, maxWidth: 'none' } : undefined}
                  className={zoomed ? 'w-auto' : 'max-h-full max-w-full object-contain'}
                />
              ))}
            </motion.div>
          </AnimatePresence>
          <NavArrow side="left" onClick={() => go(-1)} hidden={!chrome || (page === 0 && index === 0)} />
          <NavArrow side="right" onClick={() => go(1)} hidden={!chrome} />
        </div>
      )}

      {/* Scrubber */}
      {mode !== 'scroll' && (
        <div className={clsx('absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-ink-950 to-transparent px-4 pt-8 pb-4 transition-opacity', chrome ? 'opacity-100' : 'pointer-events-none opacity-0')}>
          <div className="mx-auto flex max-w-3xl items-center gap-3">
            <span className="w-16 font-mono text-xs text-paper/60">
              {visible.map((v) => v + 1).join('–')} / {issue.pages}
            </span>
            <input
              type="range"
              min={0}
              max={issue.pages - 1}
              value={page}
              onChange={(e) => setPage(Number(e.target.value))}
              aria-label="Page"
              className="flex-1 accent-[var(--cm-accent)]"
            />
            {index < issues.length - 1 && (
              <button type="button" onClick={() => readIssue(item, index + 1)} className="max-w-[45%] shrink-0 truncate rounded-full border border-white/15 px-3 py-1 text-xs text-paper/80 hover:border-accent">
                Next: {issueLabel(issues[index + 1]!)} →
              </button>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}

function PageImg({ src, n, className, style }: { src: string; n: number; className?: string; style?: React.CSSProperties }) {
  const [state, setState] = useState<'loading' | 'ok' | 'err'>('loading');
  return (
    <div className="relative flex h-full max-h-full min-w-0 items-center justify-center">
      {state === 'loading' && <Loader2 className="absolute size-8 animate-spin text-accent" />}
      {state === 'err' ? (
        <div className="flex aspect-[2/3] h-full max-h-[70vh] items-center justify-center rounded-lg border border-white/10 text-center text-sm text-paper/50">
          Page {n + 1} didn't load.
          <br />
          Try again in a moment.
        </div>
      ) : (
        <img
          src={src}
          alt={`Page ${n + 1}`}
          referrerPolicy="no-referrer"
          draggable={false}
          onLoad={() => setState('ok')}
          onError={() => setState('err')}
          style={style}
          className={clsx('rounded-sm shadow-slab transition-opacity select-none', state === 'ok' ? 'opacity-100' : 'opacity-0', className)}
        />
      )}
    </div>
  );
}

function ScrollPages({ issue, start, width, zoom, onPage }: { issue: ReadableIssue; start: number; width: number; zoom: number; onPage: (n: number) => void }) {
  const issueId = `${issue.id}:${issue.sub ?? ''}:${issue.start ?? 0}`;
  const pages = issue.pages;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    root.querySelector<HTMLElement>(`[data-page="${start}"]`)?.scrollIntoView();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) onPage(Number((e.target as HTMLElement).dataset.page));
      },
      { root, threshold: 0.5 },
    );
    root.querySelectorAll('[data-page]').forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [issueId]);
  return (
    <div ref={ref} className="flex-1 overflow-auto overscroll-contain pt-20 pb-10">
      <div className="mx-auto flex flex-col gap-2 px-2" style={{ width: `min(${48 * zoom}rem, ${zoom > 1 ? 300 : 100}%)` }}>
        {Array.from({ length: pages }, (_, n) => (
          <div key={n} data-page={n} className="min-h-[60vh]">
            <img src={issuePage(issue, n, width)} alt={`Page ${n + 1}`} loading="lazy" referrerPolicy="no-referrer" className="w-full rounded-sm" />
          </div>
        ))}
      </div>
    </div>
  );
}

function ModeButton({ active, onClick, label, children }: { active: boolean; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} aria-pressed={active} title={label} className={clsx('rounded-full border p-2', active ? 'border-accent bg-accent text-ink-950' : 'border-white/15 bg-ink-900/70 hover:border-accent')}>
      {children}
    </button>
  );
}

function NavArrow({ side, onClick, hidden }: { side: 'left' | 'right'; onClick: () => void; hidden: boolean }) {
  return (
    <button
      type="button"
      aria-label={side === 'left' ? 'Previous page' : 'Next page'}
      onClick={(e) => (e.stopPropagation(), onClick())}
      className={clsx('absolute top-1/2 hidden -translate-y-1/2 rounded-full border border-white/15 bg-ink-900/70 p-3 transition hover:border-accent sm:block', side === 'left' ? 'left-4' : 'right-4', hidden && 'pointer-events-none opacity-0')}
    >
      {side === 'left' ? <ChevronLeft className="size-6" /> : <ChevronRight className="size-6" />}
    </button>
  );
}
