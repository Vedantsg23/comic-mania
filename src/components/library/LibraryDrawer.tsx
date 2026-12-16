import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bookmark, BookmarkCheck, BookOpen, ExternalLink, X } from 'lucide-react';
import clsx from 'clsx';
import { useLibraryStore, useReadingProgress } from '@/hooks/useLibraryStore';
import { useIsPulled, usePullList } from '@/hooks/usePullList';
import { fetchOpenLibraryDescription, issueCover, issueLabel, readLinksFor } from '@/services/library';
import { MOTION } from '@/styles/tokens';
import type { LibraryItem } from '@/types/library';
import { Cover } from './Cover';
import { useBundled } from './useLibraryFeed';

const SOURCE_LABEL: Record<LibraryItem['source'], string> = {
  anilist: 'AniList',
  jikan: 'MyAnimeList',
  openlibrary: 'Open Library',
  archive: 'Internet Archive',
  gutenberg: 'Project Gutenberg',
};

/** Detail panel for any Library title: metadata, official reading links, or the in-app issue list. */
export function LibraryDrawer() {
  const item = useLibraryStore((s) => s.active);
  const close = () => useLibraryStore.getState().open(null);

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !useLibraryStore.getState().reading && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item]);

  return (
    <AnimatePresence>
      {item && (
        <>
          <motion.div key="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} className="fixed inset-0 z-[60] bg-black/55 backdrop-blur-[2px]" />
          <motion.aside
            key={item.id}
            role="dialog"
            aria-modal="true"
            aria-label={item.title}
            data-lenis-prevent
            initial={{ x: '105%' }}
            animate={{ x: 0 }}
            exit={{ x: '105%' }}
            transition={{ duration: 0.55, ease: MOTION.ease.outExpo }}
            className="glass fixed inset-y-0 right-0 z-[61] flex w-[min(560px,100vw)] flex-col overflow-y-auto overscroll-contain"
          >
            <Body item={item} onClose={close} />
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function Body({ item, onClose }: { item: LibraryItem; onClose: () => void }) {
  const pulled = useIsPulled(item.id);
  const toggle = usePullList((s) => s.toggle);
  const read = useLibraryStore((s) => s.read);
  const readBook = useLibraryStore((s) => s.readBook);
  const progress = useReadingProgress((s) => s.pages);
  const [synopsis, setSynopsis] = useState(item.synopsis);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setSynopsis(item.synopsis);
    if (item.synopsis || item.source !== 'openlibrary') return;
    const ctrl = new AbortController();
    void fetchOpenLibraryDescription(item, ctrl.signal)
      .then((d) => d && setSynopsis(d))
      .catch(() => {});
    return () => ctrl.abort();
  }, [item]);

  const links = readLinksFor(item);
  const facts = [
    item.kind !== 'Golden Age' ? item.kind : 'Golden Age · public domain',
    item.license && item.kind !== 'Golden Age' ? item.license : null,
    item.years ?? item.year,
    item.publisher,
    item.status ? item.status.replace(/_/g, ' ').toLowerCase() : null,
    item.chapters ? `${item.chapters} ch.` : null,
    item.volumes ? `${item.volumes} vol.` : null,
    item.pages ? `${item.pages.toLocaleString()} pages` : null,
  ].filter(Boolean) as (string | number)[];

  const pKey = (i: { id: string; sub?: string; start?: number }) => `${i.id}:${i.sub ?? ''}:${i.start ?? 0}`;
  let lastIssue = -1;
  item.issues?.forEach((i, idx) => {
    if (progress[pKey(i)] !== undefined) lastIssue = idx;
  });
  const bookChapter = item.bookId ? progress[`book-${item.bookId}`] : undefined;

  return (
    <>
      <div className="relative">
        <div className="absolute inset-0 overflow-hidden">
          <img src={item.cover} alt="" referrerPolicy="no-referrer" className="size-full scale-125 object-cover opacity-30 blur-2xl" />
        </div>
        <div className="relative flex gap-5 p-5 pt-6">
          <Cover src={item.cover} title={item.title} color={item.color} eager className="aspect-[2/3] w-32 shrink-0 rounded-xl shadow-slab ring-1 ring-white/15 sm:w-40" />
          <div className="min-w-0 flex-1">
            <button type="button" aria-label="Close" onClick={onClose} className="float-right rounded-full border border-white/15 bg-ink-950/40 p-2 hover:border-accent">
              <X className="size-4" />
            </button>
            <p className="font-mono text-[11px] tracking-widest text-accent uppercase">{item.universe === 'Golden Age' || item.universe === 'Free' ? 'Read free' : item.universe}</p>
            <h2 className="mt-1 font-comic text-4xl leading-[0.95] text-paper">{item.title}</h2>
            {item.altTitle && <p className="mt-1 text-sm text-paper/60">{item.altTitle}</p>}
            {item.creators.length > 0 && <p className="mt-2 text-sm text-paper/80">{item.creators.join(', ')}</p>}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {facts.map((f) => (
                <span key={String(f)} className="rounded-full border border-white/10 bg-ink-950/40 px-2.5 py-0.5 text-[11px] text-paper/80 capitalize">
                  {f}
                </span>
              ))}
              {item.score ? <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-ink-950">★ {item.score}</span> : null}
            </div>
          </div>
        </div>
      </div>

      <div className="flex gap-2 px-5">
        {item.bookId ? (
          <button
            type="button"
            onClick={() => readBook(item)}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent py-3 font-bold text-ink-950 transition hover:brightness-110"
          >
            <BookOpen className="size-5" /> {bookChapter !== undefined ? 'Continue reading' : 'Read the book'}
          </button>
        ) : item.issues ? (
          <button
            type="button"
            onClick={() => read(item, Math.max(0, lastIssue))}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent py-3 font-bold text-ink-950 transition hover:brightness-110"
          >
            <BookOpen className="size-5" /> {lastIssue >= 0 ? `Continue ${issueLabel(item.issues[lastIssue]!)}` : `Read ${issueLabel(item.issues[0]!)}`}
          </button>
        ) : (
          links[0] ? (
            <a
              href={links[0].url}
              target="_blank"
              rel="noreferrer"
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent py-3 font-bold text-ink-950 transition hover:brightness-110"
            >
              <BookOpen className="size-5" /> Read on {links[0].label}
              <ExternalLink className="size-4" />
            </a>
          ) : null
        )}
        <button
          type="button"
          onClick={() => toggle(item.id, { title: item.title, cover: item.cover, subtitle: facts.slice(0, 2).join(' · '), item })}
          className={clsx('flex items-center gap-2 rounded-xl border px-4 font-semibold', pulled ? 'border-accent text-accent' : 'border-white/15 text-paper hover:border-accent')}
        >
          {pulled ? <BookmarkCheck className="size-5" /> : <Bookmark className="size-5" />}
          <span className="hidden sm:inline">{pulled ? 'Pulled' : 'Pull List'}</span>
        </button>
      </div>

      {synopsis && (
        <div className="px-5 pt-5">
          <p className={clsx('text-sm leading-relaxed whitespace-pre-line text-paper/80', !expanded && 'line-clamp-6')}>{synopsis}</p>
          {synopsis.length > 360 && (
            <button type="button" onClick={() => setExpanded((e) => !e)} className="mt-1 text-xs font-semibold text-accent">
              {expanded ? 'Less' : 'More'}
            </button>
          )}
        </div>
      )}

      {item.genres.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-5 pt-4">
          {item.genres.map((g) => (
            <span key={g} className="rounded-full bg-white/5 px-2.5 py-1 text-[11px] text-paper/70">
              {g}
            </span>
          ))}
        </div>
      )}

      {item.issues && (
        <div className="px-5 pt-6">
          <h3 className="font-mono text-xs tracking-[0.3em] text-paper/50 uppercase">
            {item.issues.length} complete {item.kind === 'Golden Age' ? 'issues' : 'parts'} · every page
          </h3>
          <ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
            {item.issues.map((iss, idx) => {
              const at = progress[pKey(iss)];
              return (
                <li key={pKey(iss)}>
                  <button type="button" onClick={() => read(item, idx)} className="group block w-full text-left">
                    <Cover src={issueCover(iss)} title={issueLabel(iss)} className="aspect-[2/3] w-full rounded-lg ring-1 ring-white/10 transition group-hover:ring-accent" />
                    <p className="mt-1 truncate text-xs font-semibold text-paper group-hover:text-accent">{issueLabel(iss)}</p>
                    <p className="text-[10px] text-paper/50">
                      {iss.pages} pages{at !== undefined ? ` · p.${at + 1}` : ''}
                    </p>
                    {at !== undefined && (
                      <div className="mt-1 h-0.5 bg-white/10">
                        <div className="h-full bg-accent" style={{ width: `${Math.min(100, ((at + 1) / iss.pages) * 100)}%` }} />
                      </div>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {!item.issues && !item.bookId && <FreeNow item={item} />}

      {links.length > 1 && !item.issues && !item.bookId && (
        <details className="group px-5 pt-6">
          <summary className="cursor-pointer list-none font-mono text-xs tracking-[0.3em] text-paper/50 uppercase hover:text-accent">
            <span className="group-open:hidden">+</span>
            <span className="hidden group-open:inline">−</span> Also available on
          </summary>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {links.slice(1).map((l) => (
              <li key={l.url}>
                <a href={l.url} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-sm text-paper/85 hover:border-accent hover:text-paper">
                  {l.label}
                  <ExternalLink className="size-3.5 shrink-0 text-paper/50" />
                </a>
              </li>
            ))}
          </ul>
        </details>
      )}

      <p className="mt-auto px-5 py-6 text-xs text-paper/40">
        Data from{' '}
        <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="underline hover:text-accent">
          {SOURCE_LABEL[item.source]}
        </a>
        .{' '}
        {item.bookId
          ? 'This novel is in the public domain in the US; the text comes from Project Gutenberg.'
          : item.kind === 'Golden Age'
            ? 'These Golden Age issues are in the public domain; scans are streamed from the Internet Archive.'
            : item.license
              ? <>Shared by its creator under <a href={item.licenseUrl} target="_blank" rel="noreferrer" className="underline hover:text-accent">{item.license}</a>.</>
              : 'Read it on the official site above.'}
      </p>
    </>
  );
}

const MANGA_KINDS = new Set(['Manga', 'Manhwa', 'Manhua', 'One-shot', 'Light novel']);

/** "Read free now": complete titles readable on this site, picked to match what the reader was looking at. */
function FreeNow({ item }: { item: LibraryItem }) {
  const bundled = useBundled();
  const openItem = useLibraryStore((s) => s.open);
  if (!bundled) return null;
  const comics = bundled.free.filter((f) => f.issues);
  const genres = new Set(item.genres.map((g) => g.toLowerCase()));
  const score = (f: LibraryItem) =>
    (MANGA_KINDS.has(item.kind) ? (f.kind === 'Manga' ? 6 : f.kind === 'Webcomic' ? 4 : 0) : f.kind === 'Golden Age' ? 3 : 0) +
    (item.universe === 'DC' && f.owner === 'DC' ? 5 : 0) +
    f.genres.filter((g) => genres.has(g.toLowerCase())).length * 2 +
    Math.min(2, (f.issues?.length ?? 0) / 50);
  const picks = [...comics].sort((a, b) => score(b) - score(a)).slice(0, 6);
  if (picks.length === 0) return null;
  return (
    <div className="px-5 pt-6">
      <h3 className="font-mono text-xs tracking-[0.3em] text-paper/50 uppercase">Read free now, right here</h3>
      <ul className="mt-3 grid grid-cols-3 gap-3">
        {picks.map((f) => (
          <li key={f.id}>
            <button type="button" onClick={() => openItem(f)} className="group block w-full text-left">
              <Cover src={f.cover} title={f.title} className="aspect-[2/3] w-full rounded-lg ring-1 ring-white/10 transition group-hover:ring-accent" />
              <p className="mt-1 truncate text-xs font-semibold text-paper group-hover:text-accent">{f.title}</p>
              <p className="text-[10px] text-paper/50">
                {f.issues!.length} {f.kind === 'Golden Age' ? 'issues' : 'parts'} · free
              </p>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
