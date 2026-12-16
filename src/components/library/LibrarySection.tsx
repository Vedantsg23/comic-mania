import { useEffect, useRef, useState } from 'react';
import { LayoutGroup, motion } from 'framer-motion';
import { BookOpen, Globe2, Loader2, Search, Sparkles, X } from 'lucide-react';
import clsx from 'clsx';
import { useVaultStore } from '@/hooks/useVaultStore';
import { useLibraryStore } from '@/hooks/useLibraryStore';
import { fetchLiveTotals } from '@/services/library';
import { MOTION } from '@/styles/tokens';
import type { FreeFilter, LibraryItem, LibrarySort, LibraryTab } from '@/types/library';
import { Cover } from './Cover';
import { useBundled, useLibraryFeed } from './useLibraryFeed';

const TABS: { id: LibraryTab; label: string }[] = [
  { id: 'free', label: 'Read free' },
  { id: 'all', label: 'Everything' },
  { id: 'Manga', label: 'Manga' },
  { id: 'Manhwa', label: 'Manhwa & Manhua' },
  { id: 'Marvel', label: 'Marvel' },
  { id: 'DC', label: 'DC' },
  { id: 'European', label: 'European' },
  { id: 'Indie', label: 'Indie' },
];

const FREE: { id: FreeFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'comics', label: 'Golden Age comics' },
  { id: 'manga', label: 'Manga & webcomics' },
  { id: 'novels', label: 'Novels' },
];

const SORTS: { id: LibrarySort; label: string }[] = [
  { id: 'popular', label: 'Most popular' },
  { id: 'score', label: 'Top rated' },
  { id: 'newest', label: 'Newest' },
  { id: 'az', label: 'A – Z' },
];

const fmt = (n: number) => n.toLocaleString('en-US');

/** The Library: thousands of titles with real covers, plus complete public-domain issues readable in-app. */
export function LibrarySection() {
  const bundled = useBundled();
  const { tab, setTab, free, setFree, genre, setGenre, sort, setSort, open } = useLibraryStore();
  const query = useVaultStore((s) => s.query);
  const setQuery = useVaultStore((s) => s.setQuery);
  const feed = useLibraryFeed(bundled, tab, query, genre, sort, free);
  const sentinel = useRef<HTMLDivElement>(null);
  const [totals, setTotals] = useState<{ manga: number; western: number } | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    void fetchLiveTotals(ctrl.signal).then(setTotals);
    return () => ctrl.abort();
  }, []);

  // Deep links: #library scrolls here, #read/<series-id> opens a public-domain series.
  useEffect(() => {
    if (!bundled) return;
    const hash = decodeURIComponent(window.location.hash);
    if (!hash.startsWith('#library') && !hash.startsWith('#read/')) return;
    const t = window.setTimeout(() => {
      document.getElementById('library')?.scrollIntoView();
      const id = hash.startsWith('#read/') ? hash.slice(6) : '';
      const hit = id && bundled.free.find((s) => s.id === id || s.id === `pd-${id}`);
      if (hit) open(hit);
    }, 400);
    return () => window.clearTimeout(t);
  }, [bundled, open]);

  // Infinite scroll.
  const loadMoreRef = useRef(feed.loadMore);
  loadMoreRef.current = feed.loadMore;
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => e[0]?.isIntersecting && loadMoreRef.current(), { rootMargin: '900px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [bundled, tab, feed.items.length, feed.loading]);

  const browsable = (totals?.manga ?? 0) + (totals?.western ?? 0) + (bundled?.items.length ?? 0);

  return (
    <section id="library" aria-labelledby="library-title" className="relative scroll-mt-(--cm-nav-h) py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-mono text-xs tracking-[0.35em] text-accent uppercase">Library · live catalogue</p>
            <h2 id="library-title" className="mt-2 font-comic text-5xl leading-[0.9] text-paper text-ink-stroke sm:text-7xl">
              Read <span className="text-accent">everything</span>
            </h2>
            <p className="mt-3 max-w-xl text-paper/70">
              Over a thousand complete comics, manga volumes and novels you can read right here, plus the world's manga, manhwa and graphic
              novels with links to where to read them legally.
            </p>
          </div>
          <dl className="grid grid-cols-3 gap-3 text-center sm:gap-5">
            <Stat value={bundled ? fmt(bundled.readableCount) : '…'} label="readable in-app" icon={<BookOpen className="size-4" />} />
            <Stat value={bundled ? fmt(bundled.pageCount) : '…'} label="comic pages" icon={<Sparkles className="size-4" />} />
            <Stat value={totals ? fmt(browsable) : '…'} label="titles to browse" icon={<Globe2 className="size-4" />} />
          </dl>
        </div>

        {/* Controls */}
        <div className="glass sticky top-[calc(var(--cm-nav-h)+0.5rem)] z-30 mt-10 rounded-2xl p-3">
          <LayoutGroup id="lib-tabs">
            <div role="tablist" aria-label="Library sections" className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={clsx('relative shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors', tab === t.id ? 'text-ink-950' : 'text-paper/70 hover:text-paper')}
                >
                  {tab === t.id && <motion.span layoutId="lib-pill" className="absolute inset-0 rounded-full bg-accent" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  <span className="relative">{t.label}</span>
                </button>
              ))}
            </div>
          </LayoutGroup>
          {tab === 'free' && (
            <div className="mt-2 flex gap-1.5 overflow-x-auto [scrollbar-width:none]" role="group" aria-label="Free titles">
              {FREE.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={free === f.id}
                  onClick={() => setFree(f.id)}
                  className={clsx('shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition-colors', free === f.id ? 'border-accent text-accent' : 'border-white/10 text-paper/60 hover:text-paper')}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <label className="relative min-w-[200px] flex-1">
              <span className="sr-only">Search the library</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-paper/50" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tab === 'free' ? 'Search free comics, manga and novels…' : 'Search titles, authors, genres…'}
                className="w-full rounded-full border border-white/10 bg-ink-800/80 py-2 pr-9 pl-9 text-sm placeholder:text-paper/40 focus:border-accent focus:outline-none"
              />
              {query && (
                <button type="button" aria-label="Clear search" onClick={() => setQuery('')} className="absolute top-1/2 right-3 -translate-y-1/2 text-paper/60 hover:text-paper">
                  <X className="size-4" />
                </button>
              )}
            </label>
            <select aria-label="Genre" value={genre} onChange={(e) => setGenre(e.target.value)} className="rounded-full border border-white/10 bg-ink-800/80 px-4 py-2 text-sm focus:border-accent focus:outline-none">
              <option value="">All genres</option>
              {feed.genres.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as LibrarySort)} className="rounded-full border border-white/10 bg-ink-800/80 px-4 py-2 text-sm focus:border-accent focus:outline-none">
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p className="mt-5 font-mono text-[11px] tracking-widest text-paper/50 uppercase" aria-live="polite">
          {feed.items.length} shown
          {feed.liveTotal > 0 && ` · ${fmt(feed.liveTotal)} more on ${feed.liveSources.join(' + ')}`}
          {tab === 'free' && bundled && ` · ${fmt(bundled.issueCount)} comic issues & manga parts + ${fmt(bundled.bookCount)} novels, all free`}
        </p>

        {/* Grid */}
        {!bundled ? (
          <GridSkeleton />
        ) : (
          <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {feed.items.map((item, i) => (
              <Card key={item.id} item={item} index={i} onOpen={() => open(item)} />
            ))}
          </ul>
        )}

        {bundled && feed.items.length === 0 && !feed.loading && (
          <div className="mt-16 text-center">
            <p className="font-comic text-3xl text-paper/70">No matches.</p>
            <p className="mt-2 text-sm text-paper/50">{tab === 'free' ? 'Try “Everything” to search every catalogue.' : 'Try another spelling or tab.'}</p>
          </div>
        )}

        <div ref={sentinel} className="flex h-24 items-center justify-center">
          {feed.loading && <Loader2 className="size-6 animate-spin text-accent" aria-label="Loading more" />}
          {feed.error && !feed.loading && (
            <button type="button" onClick={feed.loadMore} className="rounded-full border border-white/10 px-4 py-2 text-sm text-paper/70 hover:border-accent">
              {feed.error} Retry
            </button>
          )}
          {!feed.hasMore && feed.items.length > 0 && <p className="text-sm text-paper/40">That's the whole shelf.</p>}
        </div>

        <ReadFreeLegally />

        <p className="mt-10 text-center text-xs text-paper/40">
          Data and covers: <a className="underline hover:text-accent" href="https://anilist.co" target="_blank" rel="noreferrer">AniList</a>,{' '}
          <a className="underline hover:text-accent" href="https://myanimelist.net" target="_blank" rel="noreferrer">MyAnimeList</a> via{' '}
          <a className="underline hover:text-accent" href="https://jikan.moe" target="_blank" rel="noreferrer">Jikan</a>,{' '}
          <a className="underline hover:text-accent" href="https://openlibrary.org" target="_blank" rel="noreferrer">Open Library</a>. Public-domain scans:{' '}
          <a className="underline hover:text-accent" href="https://archive.org" target="_blank" rel="noreferrer">Internet Archive</a>. Titles and artwork belong to their owners.
        </p>
      </div>
    </section>
  );
}

function Stat({ value, label, icon }: { value: string; label: string; icon: React.ReactNode }) {
  return (
    <div className="glass rounded-2xl px-3 py-3 sm:px-5">
      <dd className="flex items-center justify-center gap-1.5 font-comic text-2xl text-paper sm:text-3xl">
        <span className="text-accent">{icon}</span>
        {value}
      </dd>
      <dt className="mt-1 font-mono text-[10px] tracking-widest text-paper/50 uppercase">{label}</dt>
    </div>
  );
}

function Card({ item, index, onOpen }: { item: LibraryItem; index: number; onOpen: () => void }) {
  const sub = item.bookId
    ? item.creators.join(', ') || 'Novel'
    : item.issues
    ? `${item.issues.length} ${item.kind === 'Golden Age' ? 'issues' : 'parts'} · ${item.years ?? ''}`
    : [item.kind === 'Graphic novel' ? item.universe : item.kind, item.year].filter(Boolean).join(' · ');
  return (
    <motion.li
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -40px 0px' }}
      transition={{ duration: 0.5, delay: (index % 6) * 0.04, ease: MOTION.ease.outExpo }}
      style={{ contentVisibility: 'auto', containIntrinsicSize: '320px' }}
    >
      <button type="button" onClick={onOpen} className="group block w-full text-left" aria-label={`${item.title}, ${sub}`}>
        <div className="relative">
          <Cover src={item.cover} title={item.title} color={item.color} className="aspect-[2/3] w-full rounded-xl shadow-slab ring-1 ring-white/10 transition duration-300 group-hover:-translate-y-1 group-hover:ring-accent" />
          {item.issues || item.bookId ? (
            <span className="absolute top-2 left-2 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold tracking-wider text-ink-950 uppercase">
              {item.bookId ? 'Novel' : item.kind === 'Golden Age' ? 'Read free' : item.kind}
            </span>
          ) : item.score ? (
            <span className="absolute top-2 right-2 rounded-full bg-ink-950/80 px-2 py-0.5 font-mono text-[10px] text-paper backdrop-blur">★ {item.score}</span>
          ) : null}
        </div>
        <p className="mt-2 line-clamp-2 font-heading text-sm leading-tight font-bold text-paper group-hover:text-accent">{item.title}</p>
        <p className="mt-0.5 truncate text-xs text-paper/50">{sub}</p>
      </button>
    </motion.li>
  );
}

function GridSkeleton() {
  return (
    <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6" aria-hidden>
      {Array.from({ length: 12 }, (_, i) => (
        <li key={i} className="aspect-[2/3] animate-pulse rounded-xl bg-ink-800" />
      ))}
    </ul>
  );
}

const LEGAL = [
  { name: 'MANGA Plus', what: 'Free latest chapters from Shueisha (One Piece, Jujutsu Kaisen…)', url: 'https://mangaplus.shueisha.co.jp/' },
  { name: 'VIZ Shonen Jump', what: 'Free first and latest chapters of Jump series', url: 'https://www.viz.com/shonenjump' },
  { name: 'WEBTOON', what: 'Thousands of free manhwa and webcomics', url: 'https://www.webtoons.com/' },
  { name: 'Marvel Unlimited', what: '30,000+ Marvel comics, plus free issues on marvel.com', url: 'https://www.marvel.com/unlimited' },
  { name: 'DC Universe Infinite', what: 'The DC back catalogue, Batman to Watchmen', url: 'https://www.dcuniverseinfinite.com/' },
  { name: 'Comic Book Plus', what: '40,000+ public-domain comics', url: 'https://comicbookplus.com/' },
  { name: 'Digital Comic Museum', what: 'Golden Age public-domain archive', url: 'https://digitalcomicmuseum.com/' },
  { name: 'Libby & Hoopla', what: 'Free with a library card: manga and graphic novels', url: 'https://libbyapp.com/' },
];

function ReadFreeLegally() {
  return (
    <div className="mt-16">
      <h3 className="font-comic text-4xl text-paper">
        Read free, <span className="text-accent">legally</span>
      </h3>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {LEGAL.map((l) => (
          <li key={l.name}>
            <a href={l.url} target="_blank" rel="noreferrer" className="glass block h-full rounded-2xl p-4 transition hover:-translate-y-0.5 hover:border-accent">
              <p className="font-heading font-bold text-paper">{l.name} ↗</p>
              <p className="mt-1 text-sm text-paper/60">{l.what}</p>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
