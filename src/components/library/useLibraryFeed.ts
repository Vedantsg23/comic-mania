import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchMangaLive, fetchOpenLibrary, isReadable, loadBundled, type Bundled } from '@/services/library';
import type { FreeFilter, LibraryItem, LibrarySort, LibraryTab } from '@/types/library';
import type { ComicUniverse } from '@/types/comic';

const STEP = 40;

export function useBundled(): Bundled | null {
  const [data, setData] = useState<Bundled | null>(null);
  useEffect(() => {
    let alive = true;
    void loadBundled().then((d) => alive && setData(d));
    return () => {
      alive = false;
    };
  }, []);
  return data;
}

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const titleKey = (i: LibraryItem) => norm(i.title).replace(/[^a-z0-9]/g, '');

function matchesTab(i: LibraryItem, tab: LibraryTab): boolean {
  switch (tab) {
    case 'free':
      return !!i.issues || !!i.bookId;
    case 'all':
      return true;
    case 'Manga':
      return i.kind === 'Manga' || i.kind === 'One-shot' || i.kind === 'Webcomic';
    case 'Manhwa':
      return i.kind === 'Manhwa' || i.kind === 'Manhua';
    default:
      return (i.universe === tab && !i.issues && !i.bookId) || i.owner === tab;
  }
}

function matchesQuery(i: LibraryItem, q: string): boolean {
  if (!q) return true;
  return norm([i.title, i.altTitle ?? '', i.publisher ?? '', ...i.creators, ...i.genres].join(' ')).includes(q);
}

function sortItems(items: LibraryItem[], sort: LibrarySort): LibraryItem[] {
  const a = [...items];
  if (sort === 'score') a.sort((x, y) => (y.score ?? 0) - (x.score ?? 0));
  else if (sort === 'newest') a.sort((x, y) => (y.year ?? 0) - (x.year ?? 0));
  else if (sort === 'az') a.sort((x, y) => x.title.localeCompare(y.title));
  else a.sort((x, y) => (y.popularity ?? 0) - (x.popularity ?? 0));
  return a;
}

type LiveFetcher = (page: number, signal: AbortSignal) => Promise<{ items: LibraryItem[]; total: number; hasNext: boolean; source?: string }>;

function liveFetcherFor(tab: LibraryTab, query: string, sort: LibrarySort): { fetch: LiveFetcher; label: string }[] {
  const search = query || undefined;
  const manga: LiveFetcher = (page, signal) => fetchMangaLive({ page, search, signal });
  const manhwa: LiveFetcher = (page, signal) => fetchMangaLive({ page, search, signal, kind: 'Manhwa' });
  const western = (universe?: ComicUniverse): LiveFetcher => (page, signal) => fetchOpenLibrary({ page, search, universe, sort, signal });
  switch (tab) {
    case 'free':
      return [];
    case 'Manga':
      return [{ fetch: manga, label: 'AniList' }];
    case 'Manhwa':
      return [{ fetch: manhwa, label: 'AniList' }];
    case 'all':
      return [{ fetch: manga, label: 'AniList' }];
    case 'Marvel':
    case 'DC':
      return [{ fetch: western(tab), label: 'Open Library' }];
    default:
      return [];
  }
}

export interface Feed {
  items: LibraryItem[];
  genres: string[];
  loading: boolean;
  hasMore: boolean;
  liveTotal: number;
  liveSources: string[];
  error: string | null;
  loadMore: () => void;
  bundledCount: number;
}

/**
 * Bundled snapshot first (instant, filtered client-side), then endless live pages from the
 * public APIs once the snapshot runs out. Search queries go live immediately.
 */
const matchesFree = (i: LibraryItem, f: FreeFilter): boolean =>
  f === 'all' || (f === 'novels' ? !!i.bookId : f === 'comics' ? i.universe === 'Golden Age' || i.kind === 'Comic strip' : i.kind === 'Manga' || i.kind === 'Webcomic');

export function useLibraryFeed(bundled: Bundled | null, tab: LibraryTab, rawQuery: string, genre: string, sort: LibrarySort, free: FreeFilter = 'all'): Feed {
  const query = norm(rawQuery.trim());
  const [debounced, setDebounced] = useState(query);
  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(query), 350);
    return () => window.clearTimeout(t);
  }, [query]);

  const base = useMemo(() => {
    if (!bundled) return [];
    const pool = tab === 'free' ? bundled.free : [...bundled.free, ...bundled.items];
    const sorted = sortItems(pool.filter((i) => matchesTab(i, tab) && (tab !== 'free' || matchesFree(i, free)) && matchesQuery(i, query)), sort);
    // Titles you can read right here always come first.
    const readable = (i: LibraryItem) => !!i.issues || !!i.bookId;
    return tab === 'all' ? sorted : [...sorted.filter(readable), ...sorted.filter((i) => !readable(i))];
  }, [bundled, tab, query, sort, free]);

  const [shown, setShown] = useState(STEP);
  const [live, setLive] = useState<LibraryItem[]>([]);
  const [liveTotal, setLiveTotal] = useState(0);
  const [liveSources, setLiveSources] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exhausted, setExhausted] = useState(false);
  const pageRef = useRef(0);
  const loadingRef = useRef(false);
  const exhaustedRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const fetchers = useMemo(() => liveFetcherFor(tab, debounced, sort), [tab, debounced, sort]);

  // Reset live state whenever the feed definition changes.
  useEffect(() => {
    abortRef.current?.abort();
    pageRef.current = 0;
    setShown(STEP);
    setLive([]);
    setLiveTotal(0);
    setLiveSources([]);
    setExhausted(fetchers.length === 0);
    exhaustedRef.current = fetchers.length === 0;
    loadingRef.current = false;
    setError(null);
    setLoading(false);
    // Searching: go live straight away.
    if (debounced && fetchers.length) void fetchNextRef.current();
  }, [fetchers, debounced]);

  const fetchNext = useCallback(async () => {
    if (loadingRef.current || exhaustedRef.current || fetchers.length === 0) return;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    loadingRef.current = true;
    setLoading(true);
    const page = ++pageRef.current;
    try {
      const results = await Promise.allSettled(fetchers.map((f) => f.fetch(page, ctrl.signal)));
      if (ctrl.signal.aborted) return;
      const ok = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
      if (ok.length === 0) throw new Error('The live catalogues are busy right now. Try again in a moment.');
      const interleaved: LibraryItem[] = [];
      const maxLen = Math.max(...ok.map((r) => r.items.length));
      for (let i = 0; i < maxLen; i++) for (const r of ok) if (r.items[i]) interleaved.push(r.items[i]!);
      setLive((prev) => [...prev, ...interleaved]);
      setLiveTotal(ok.reduce((a, r) => a + r.total, 0));
      setLiveSources([...new Set(ok.map((r, i) => r.source ?? fetchers[i]!.label))]);
      if (!ok.some((r) => r.hasNext)) {
        exhaustedRef.current = true;
        setExhausted(true);
      }
      setError(null);
    } catch (e) {
      if (!ctrl.signal.aborted) {
        setError((e as Error).message);
        pageRef.current -= 1;
      }
    } finally {
      if (!ctrl.signal.aborted) {
        loadingRef.current = false;
        setLoading(false);
      }
    }
  }, [fetchers]);
  const fetchNextRef = useRef(fetchNext);
  fetchNextRef.current = fetchNext;

  const merged = useMemo(() => {
    const seen = new Set(base.map(titleKey));
    const extra = live.filter((i) => {
      const k = titleKey(i);
      if (seen.has(k) || !isReadable(i)) return false;
      seen.add(k);
      return matchesTab(i, tab === 'all' ? 'all' : tab);
    });
    return [...base, ...extra];
  }, [base, live, tab]);

  const filtered = useMemo(() => (genre ? merged.filter((i) => i.genres.includes(genre)) : merged), [merged, genre]);

  const genres = useMemo(() => {
    const counts = new Map<string, number>();
    for (const i of merged) for (const g of i.genres) counts.set(g, (counts.get(g) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([g]) => g).sort();
  }, [merged]);

  const loadMore = useCallback(() => {
    if (shown < filtered.length) setShown((s) => s + STEP);
    else void fetchNext();
  }, [shown, filtered.length, fetchNext]);

  return {
    items: filtered.slice(0, shown),
    genres,
    loading,
    hasMore: shown < filtered.length || !exhausted,
    liveTotal,
    liveSources,
    error,
    loadMore,
    bundledCount: base.length,
  };
}

