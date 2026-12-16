import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, ExternalLink, List, Loader2, Minus, Plus, X } from 'lucide-react';
import clsx from 'clsx';
import { useLibraryStore, useReadingProgress } from '@/hooks/useLibraryStore';
import { gutenbergUrl } from '@/services/library';
import type { LibraryItem } from '@/types/library';

type Theme = 'dark' | 'sepia' | 'light';
interface Chapter {
  title: string;
  paragraphs: string[];
}

const THEMES: Record<Theme, string> = {
  dark: 'bg-ink-950 text-paper/90',
  sepia: 'bg-[#f4ecd8] text-[#3b2f20]',
  light: 'bg-[#fbfaf7] text-[#1c1c1c]',
};

const HEADING = /^(?:(?:CHAPTER|Chapter|BOOK|Book|PART|Part|STAVE|Stave|LETTER|Letter|ACT|Act|CANTO|Canto|ADVENTURE|EPISODE)\s+[\dIVXLCivxlc]+\b.*|[IVXLC]{1,7}\.?(?:\s+.{0,60})?|THE END)$/;
const WORDS_PER_PART = 4500;

/** Split a plain-text novel into chapters (headings), or into even parts when it has none. */
function parseBook(text: string): Chapter[] {
  const blocks = text
    .split(/\n\s*\n/)
    .map((b) => b.replace(/\s*\n\s*/g, ' ').replace(/_([^_]+)_/g, '$1').trim())
    .filter(Boolean);
  const chapters: Chapter[] = [];
  let current: Chapter = { title: 'Opening', paragraphs: [] };
  for (const b of blocks) {
    if (b.length < 80 && HEADING.test(b)) {
      if (current.paragraphs.length) chapters.push(current);
      current = { title: b, paragraphs: [] };
    } else if (current.paragraphs.length === 0 && current.title !== 'Opening' && b.length < 70 && !/[.!?,;]$/.test(b)) {
      current.title += ` · ${b}`; // subtitle line under a chapter heading
    } else {
      current.paragraphs.push(b);
    }
  }
  if (current.paragraphs.length) chapters.push(current);

  // Too few headings found: fall back to even parts.
  if (chapters.length < 3 || chapters.some((c) => c.paragraphs.join(' ').split(' ').length > WORDS_PER_PART * 4)) {
    const parts: Chapter[] = [];
    let buf: string[] = [];
    let words = 0;
    for (const p of blocks) {
      buf.push(p);
      words += p.split(' ').length;
      if (words >= WORDS_PER_PART) {
        parts.push({ title: `Part ${parts.length + 1}`, paragraphs: buf });
        buf = [];
        words = 0;
      }
    }
    if (buf.length) parts.push({ title: `Part ${parts.length + 1}`, paragraphs: buf });
    return parts;
  }
  return chapters;
}

const cache = new Map<number, Promise<Chapter[]>>();
function loadBook(id: number): Promise<Chapter[]> {
  let p = cache.get(id);
  if (!p) {
    p = fetch(`/api/book?id=${id}`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.text();
      })
      .then(parseBook);
    p.catch(() => cache.delete(id));
    cache.set(id, p);
  }
  return p;
}

/** Full-screen reader for public-domain novels: chapters, contents, font size, themes and saved place. */
export function BookReader() {
  const item = useLibraryStore((s) => s.book);
  return <AnimatePresence>{item && <Reader key={item.id} item={item} />}</AnimatePresence>;
}

function Reader({ item }: { item: LibraryItem }) {
  const close = () => useLibraryStore.getState().readBook(null);
  const key = `book-${item.bookId}`;
  const saved = useReadingProgress((s) => s.pages[key]);
  const setSaved = useReadingProgress((s) => s.setPage);
  const [chapters, setChapters] = useState<Chapter[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(saved ?? 0);
  const [size, setSize] = useState(() => Number(localStorage.getItem('comic-mania:font') ?? 19));
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('comic-mania:theme') as Theme) ?? 'dark');
  const [toc, setToc] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    loadBook(item.bookId!)
      .then((c) => alive && (setChapters(c), setIndex((i) => Math.min(i, c.length - 1))))
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [item.bookId]);

  useEffect(() => {
    setSaved(key, index);
    scroller.current?.scrollTo({ top: 0 });
  }, [index, key, setSaved]);
  useEffect(() => localStorage.setItem('comic-mania:font', String(size)), [size]);
  useEffect(() => localStorage.setItem('comic-mania:theme', theme), [theme]);

  const total = chapters?.length ?? 0;
  const go = (d: number) => setIndex((i) => Math.max(0, Math.min(total - 1, i + d)));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') (toc ? setToc(false) : close());
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toc, total]);

  const chapter = chapters?.[index];
  const minutes = useMemo(() => (chapter ? Math.max(1, Math.round(chapter.paragraphs.join(' ').split(' ').length / 230)) : 0), [chapter]);
  const muted = theme === 'dark' ? 'text-paper/50' : 'opacity-60';
  const border = theme === 'dark' ? 'border-white/15' : 'border-black/15';

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      data-lenis-prevent
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 24 }}
      transition={{ duration: 0.35 }}
      className={clsx('fixed inset-0 z-[80] flex flex-col', THEMES[theme])}
    >
      <header className={clsx('flex items-center gap-2 border-b px-3 py-2.5 sm:px-5', border)}>
        <button type="button" onClick={close} aria-label="Close book" className={clsx('rounded-full border p-2', border)}>
          <X className="size-4" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-heading font-bold">{item.title}</p>
          <p className={clsx('truncate text-xs', muted)}>{item.creators.join(', ')}</p>
        </div>
        <button type="button" onClick={() => setToc((t) => !t)} aria-label="Contents" className={clsx('rounded-full border p-2', border)}>
          <List className="size-4" />
        </button>
        <button type="button" onClick={() => setSize((s) => Math.max(14, s - 1))} aria-label="Smaller text" className={clsx('rounded-full border p-2', border)}>
          <Minus className="size-4" />
        </button>
        <button type="button" onClick={() => setSize((s) => Math.min(28, s + 1))} aria-label="Larger text" className={clsx('rounded-full border p-2', border)}>
          <Plus className="size-4" />
        </button>
        <div className={clsx('hidden gap-1 rounded-full border p-1 sm:flex', border)}>
          {(['dark', 'sepia', 'light'] as Theme[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTheme(t)}
              aria-label={`${t} theme`}
              aria-pressed={theme === t}
              className={clsx('size-6 rounded-full border', t === 'dark' ? 'bg-ink-900' : t === 'sepia' ? 'bg-[#f4ecd8]' : 'bg-white', theme === t ? 'ring-2 ring-accent' : 'border-black/20')}
            />
          ))}
        </div>
        <a href={gutenbergUrl(item.bookId!)} target="_blank" rel="noreferrer" aria-label="Open on Project Gutenberg" className={clsx('hidden rounded-full border p-2 sm:block', border)}>
          <ExternalLink className="size-4" />
        </a>
      </header>

      <div className="relative flex min-h-0 flex-1">
        <AnimatePresence>
          {toc && chapters && (
            <motion.nav
              initial={{ x: -320 }}
              animate={{ x: 0 }}
              exit={{ x: -320 }}
              transition={{ duration: 0.3 }}
              aria-label="Contents"
              className={clsx('absolute inset-y-0 left-0 z-10 w-[min(320px,85vw)] overflow-y-auto border-r p-3 shadow-2xl', border, THEMES[theme])}
            >
              <p className={clsx('px-2 pb-2 font-mono text-[11px] tracking-widest uppercase', muted)}>{total} sections</p>
              {chapters.map((c, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => (setIndex(i), setToc(false))}
                  className={clsx('block w-full truncate rounded-lg px-2 py-1.5 text-left text-sm', i === index ? 'bg-accent text-ink-950' : 'hover:bg-black/10')}
                >
                  {c.title}
                </button>
              ))}
            </motion.nav>
          )}
        </AnimatePresence>

        <div ref={scroller} className="flex-1 overflow-y-auto overscroll-contain">
          {!chapters && !error && (
            <div className="flex h-full flex-col items-center justify-center gap-3">
              <Loader2 className="size-8 animate-spin text-accent" />
              <p className={muted}>Opening the book…</p>
            </div>
          )}
          {error && (
            <div className="mx-auto max-w-md px-6 py-24 text-center">
              <p className="font-heading text-xl font-bold">This book couldn't be loaded right now.</p>
              <a href={gutenbergUrl(item.bookId!)} target="_blank" rel="noreferrer" className="mt-4 inline-block text-accent underline">
                Read it on Project Gutenberg
              </a>
            </div>
          )}
          {chapter && (
            <article className="mx-auto max-w-[68ch] px-5 py-10 sm:py-14" style={{ fontSize: size, lineHeight: 1.75 }}>
              <p className={clsx('font-mono text-[11px] tracking-widest uppercase', muted)}>
                {index + 1} / {total} · {minutes} min read
              </p>
              <h2 className="mt-2 mb-8 font-comic text-[2em] leading-tight text-accent">{chapter.title}</h2>
              <div className="font-serif">
                {chapter.paragraphs.map((p, i) => (
                  <p key={i} className="mb-[1em] text-pretty">
                    {p}
                  </p>
                ))}
              </div>
              <div className={clsx('mt-12 flex items-center justify-between border-t pt-6', border)}>
                <button type="button" disabled={index === 0} onClick={() => go(-1)} className={clsx('flex items-center gap-1 rounded-full border px-4 py-2 text-sm disabled:opacity-30', border)}>
                  <ChevronLeft className="size-4" /> Previous
                </button>
                <button type="button" disabled={index >= total - 1} onClick={() => go(1)} className="flex items-center gap-1 rounded-full bg-accent px-4 py-2 text-sm font-bold text-ink-950 disabled:opacity-30">
                  Next <ChevronRight className="size-4" />
                </button>
              </div>
              <p className={clsx('mt-8 text-center text-xs', muted)}>Public-domain text from Project Gutenberg.</p>
            </article>
          )}
        </div>
      </div>

      {chapters && (
        <div className="h-1 bg-black/10">
          <div className="h-full bg-accent transition-[width]" style={{ width: `${((index + 1) / total) * 100}%` }} />
        </div>
      )}
    </motion.div>
  );
}
