/**
 * Library data layer.
 *  - Bundled snapshot (scripts/fetch-catalog.mjs + scripts/fetch-public-domain.py), lazy-loaded.
 *  - Live APIs for endless browsing and search: Jikan (MyAnimeList) and AniList for manga,
 *    Open Library for western comics and graphic novels. All are CORS-enabled public APIs.
 *  - Public-domain issues are read straight from archive.org page images (hotlinked, never rehosted).
 */
import type { LibraryItem, LibraryKind, LibraryLink, ReadableIssue } from '@/types/library';
import type { ComicUniverse } from '@/types/comic';

interface CatalogJson {
  entries: LibraryItem[];
}
interface PdSeries {
  id: string;
  title: string;
  publisher: string;
  years: string;
  genre: string;
  synopsis: string;
  cover: string;
  issues: ReadableIssue[];
}
interface PdJson {
  series: PdSeries[];
  issueCount: number;
  pageCount: number;
}
interface OpenSeries extends PdSeries {
  kind: 'Manga' | 'Webcomic';
  license: string;
  licenseUrl: string;
  homepage: string;
  cover: string;
}
interface BookJson {
  books: { id: number; title: string; authors: string[]; genres: string[]; cover: string; downloads: number; summary: string; died: number | null }[];
}

export interface Bundled {
  items: LibraryItem[];
  free: LibraryItem[];
  /** Readable units: comic issues, manga volumes/chapters and novels. */
  readableCount: number;
  issueCount: number;
  bookCount: number;
  pageCount: number;
}

export const archivePage = (id: string, n: number, width = 1100, sub?: string): string =>
  `https://archive.org/download/${encodeURIComponent(id)}/${sub ? `${encodeURIComponent(sub)}/` : ''}page/n${n}_w${width}.jpg`;
export const archiveCover = (id: string): string => archivePage(id, 0, 800);

/** Image URL of page n (0-based) of a readable issue. */
export function issuePage(issue: ReadableIssue, n: number, width = 1100): string {
  if (issue.pageUrls) return issue.pageUrls[n] ?? '';
  return archivePage(issue.id, n + (issue.start ?? 0), width, issue.sub);
}
export const issueCover = (issue: ReadableIssue): string => issue.cover ?? issuePage(issue, 0, 640);
export const issueLabel = (issue: ReadableIssue): string => issue.label ?? `#${issue.number}`;
export const gutenbergUrl = (id: number): string => `https://www.gutenberg.org/ebooks/${id}`;
export const archiveDetails = (id: string): string => `https://archive.org/details/${encodeURIComponent(id)}`;

let bundled: Promise<Bundled> | null = null;

export function loadBundled(): Promise<Bundled> {
  bundled ??= Promise.all([
    import('@/data/catalog.json'),
    import('@/data/publicDomain.json'),
    import('@/data/openComics.json'),
    import('@/data/books.json'),
  ]).then(([c, p, o, b]) => {
    const cat = (c.default as unknown as CatalogJson).entries;
    const pd = p.default as unknown as PdJson;
    const open = (o.default as unknown as { series: OpenSeries[] }).series;
    const books = (b.default as unknown as BookJson).books;
    const free: LibraryItem[] = pd.series.map((s) => ({
      id: s.id,
      source: 'archive',
      universe: 'Golden Age',
      kind: 'Golden Age',
      title: s.title,
      cover: archiveCover(s.cover),
      creators: [],
      publisher: s.publisher,
      genres: s.publisher === 'Quality' ? [s.genre, 'Public domain', 'Now DC'] : [s.genre, 'Public domain'],
      owner: s.publisher === 'Quality' ? ('DC' as const) : undefined,
      synopsis: s.publisher === 'Quality' ? `${s.synopsis} Quality's heroes were later bought by DC; these original issues are in the public domain.` : s.synopsis,
      links: [{ label: 'Internet Archive', url: archiveDetails(s.cover) }],
      sourceUrl: archiveDetails(s.cover),
      issues: s.issues,
      years: s.years,
      year: Number.parseInt(s.years, 10) || null,
      pages: s.issues.reduce((a, i) => a + i.pages, 0),
      popularity: s.issues.length * 400,
    }));
    const openItems: LibraryItem[] = open.map((s) => ({
      id: s.id,
      source: 'archive',
      universe: 'Free',
      kind: s.kind,
      title: s.title,
      cover: s.cover ?? issueCover(s.issues[0]!),
      creators: [s.publisher],
      publisher: s.publisher,
      genres: [s.genre, s.kind],
      synopsis: s.synopsis,
      links: [{ label: s.homepage.includes('archive.org') ? 'Internet Archive' : 'Official site', url: s.homepage }],
      sourceUrl: s.homepage,
      license: s.license,
      licenseUrl: s.licenseUrl,
      issues: s.issues,
      years: s.years,
      year: Number.parseInt(s.years, 10) || null,
      pages: s.issues.reduce((a, i) => a + i.pages, 0),
      popularity: 60000 + s.issues.length,
    }));
    const bookItems: LibraryItem[] = books.map((bk) => ({
      id: `pg-${bk.id}`,
      source: 'gutenberg',
      universe: 'Free',
      kind: 'Novel',
      title: bk.title,
      cover: bk.cover,
      creators: bk.authors,
      genres: bk.genres,
      synopsis: bk.summary,
      links: [{ label: 'Project Gutenberg', url: gutenbergUrl(bk.id) }],
      sourceUrl: gutenbergUrl(bk.id),
      license: 'Public domain (US)',
      bookId: bk.id,
      popularity: bk.downloads,
    }));
    const issueCount = pd.issueCount + open.reduce((a, s) => a + s.issues.length, 0);
    const pageCount = pd.pageCount + open.reduce((a, s) => a + s.issues.reduce((x, i) => x + i.pages, 0), 0);
    return {
      items: dedupe(cat).filter(isReadable),
      free: [...openItems, ...free, ...bookItems],
      readableCount: issueCount + bookItems.length,
      issueCount,
      bookCount: bookItems.length,
      pageCount,
    };
  });
  return bundled;
}

function dedupe(items: LibraryItem[]): LibraryItem[] {
  const seen = new Set<string>();
  return items.filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true)));
}

/* ------------------------------------------------------------------ official reader links */

export const OFFICIAL_READERS: Record<'Marvel' | 'DC', LibraryLink[]> = {
  // Marvel Unlimited closed in December 2026; its replacement is the Marvel Comics app (powered by WEBTOON).
  Marvel: [{ label: 'Marvel Comics app', url: 'https://www.marvelcomicsapp.com/' }],
  DC: [{ label: 'DC Universe Infinite', url: 'https://www.dcuniverseinfinite.com/' }],
};

/** Where to read a title: its own official links, or the publisher's reading service for Marvel and DC. */
export function readLinksFor(item: LibraryItem): LibraryLink[] {
  const own = item.links ?? [];
  const extra = own.length === 0 && (item.universe === 'Marvel' || item.universe === 'DC') ? OFFICIAL_READERS[item.universe] : [];
  const seen = new Set<string>();
  return [...own, ...extra]
    .map(fixLink)
    .filter((l) => (seen.has(l.label) ? false : (seen.add(l.label), true)))
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, 6);
}

/** Services that moved or closed, mapped to where they live now (checked December 2026). */
function fixLink(l: LibraryLink): LibraryLink {
  if (/marvel\.com\/unlimited/.test(l.url)) return OFFICIAL_READERS.Marvel[0]!;
  if (/(^|\.)azuki\.co\//.test(l.url)) return { label: 'Omoi', url: l.url.replace(/https:\/\/(www\.)?azuki\.co/, 'https://www.omoi.com') };
  return l;
}

/** English-language official readers first, so the Read button opens something most visitors can read. */
const ENGLISH_FIRST = ['mangaplus.shueisha.co.jp', 'viz.com', 'kmanga.kodansha.com', 'webtoons.com', 'tapas.io', 'omoi.com', 'kodansha.us', 'inkr.com', 'yenpress.com', 'tappytoon.com', 'manta.net', 'lezhinus.com', 'comikey.com', 'global.manga-up.com', 'mangaplaza.com', 'marvelcomicsapp.com', 'dcuniverseinfinite.com'];
function rank(l: LibraryLink): number {
  const i = ENGLISH_FIRST.findIndex((h) => l.url.includes(h));
  return i < 0 ? 100 : i;
}

/** Every title shown is readable: here in the app, or on an official reader. */
export const isReadable = (item: LibraryItem): boolean => !!item.issues || !!item.bookId || readLinksFor(item).length > 0;

/** Combine the caller's abort signal with a timeout so one slow API never stalls the feed. */
function withTimeout(signal: AbortSignal | undefined, ms: number): AbortSignal {
  const t = AbortSignal.timeout(ms);
  return signal ? AbortSignal.any([signal, t]) : t;
}

/* ------------------------------------------------------------------ live: AniList */

const ANILIST = 'https://graphql.anilist.co';
const AL_QUERY = `query ($page:Int,$perPage:Int,$search:String,$sort:[MediaSort],$genre:String,$country:CountryCode){
  Page(page:$page,perPage:$perPage){ pageInfo{ total hasNextPage }
    media(type:MANGA,isAdult:false,search:$search,sort:$sort,genre:$genre,countryOfOrigin:$country){
      id title{ romaji english } coverImage{ extraLarge large color } startDate{ year } format status chapters volumes
      genres averageScore popularity countryOfOrigin description(asHtml:false) siteUrl
      staff(perPage:2,sort:RELEVANCE){ nodes{ name{ full } } }
      externalLinks{ site url type }
    } } }`;

const OFFICIAL_SITES = /manga ?plus|viz|webtoon|tapas|kodansha|shonen jump|comikey|azuki|inkr|k ?manga|yen press|seven seas|square enix|j-novel|tappytoon|lezhin|pocket comics|bilibili|crunchyroll/i;

interface AlMedia {
  id: number;
  title: { romaji: string; english: string | null };
  coverImage: { extraLarge: string; large: string; color: string | null };
  startDate: { year: number | null };
  format: string;
  status: string | null;
  chapters: number | null;
  volumes: number | null;
  genres: string[];
  averageScore: number | null;
  popularity: number;
  countryOfOrigin: string;
  description: string | null;
  siteUrl: string;
  staff: { nodes: { name: { full: string } }[] };
  externalLinks: { site: string; url: string; type: string }[] | null;
}

export function mapAniList(m: AlMedia): LibraryItem {
  const kind: LibraryKind =
    m.format === 'NOVEL' ? 'Light novel' : m.format === 'ONE_SHOT' ? 'One-shot' : m.countryOfOrigin === 'KR' ? 'Manhwa' : m.countryOfOrigin === 'CN' || m.countryOfOrigin === 'TW' ? 'Manhua' : 'Manga';
  return {
    id: `al-${m.id}`,
    source: 'anilist',
    universe: 'Manga',
    kind,
    title: m.title.english || m.title.romaji,
    altTitle: m.title.english && m.title.english !== m.title.romaji ? m.title.romaji : undefined,
    cover: m.coverImage.extraLarge || m.coverImage.large,
    color: m.coverImage.color,
    year: m.startDate.year,
    creators: m.staff.nodes.map((n) => n.name.full),
    country: m.countryOfOrigin,
    genres: m.genres,
    score: m.averageScore,
    popularity: m.popularity,
    status: m.status,
    chapters: m.chapters,
    volumes: m.volumes,
    synopsis: clean(m.description ?? ''),
    links: (m.externalLinks ?? [])
      .filter((l) => l.type === 'STREAMING' || OFFICIAL_SITES.test(l.site))
      .slice(0, 4)
      .map((l) => ({ label: l.site, url: l.url })),
    sourceUrl: m.siteUrl,
  };
}

export async function fetchAniList(opts: {
  page: number;
  search?: string;
  sort?: string;
  genre?: string;
  country?: string;
  signal?: AbortSignal;
}): Promise<{ items: LibraryItem[]; total: number; hasNext: boolean }> {
  const res = await fetch(ANILIST, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      query: AL_QUERY,
      variables: {
        page: opts.page,
        perPage: 40,
        search: opts.search || undefined,
        sort: [opts.search ? 'SEARCH_MATCH' : (opts.sort ?? 'POPULARITY_DESC')],
        genre: opts.genre || undefined,
        country: opts.country || undefined,
      },
    }),
    signal: withTimeout(opts.signal, 12000),
  });
  if (!res.ok) throw new Error(`AniList ${res.status}`);
  const json = (await res.json()) as { data: { Page: { pageInfo: { total: number; hasNextPage: boolean }; media: AlMedia[] } } };
  const p = json.data.Page;
  return { items: p.media.filter((m) => (m.coverImage.extraLarge || m.coverImage.large) && !/\/default\.(jpg|png)/.test(m.coverImage.large)).map(mapAniList).filter(isReadable), total: p.pageInfo.total, hasNext: p.pageInfo.hasNextPage };
}

/* ------------------------------------------------------------------ live: Jikan (MyAnimeList) */

interface JikanManga {
  mal_id: number;
  url: string;
  images: { webp?: { large_image_url?: string; image_url?: string }; jpg: { large_image_url?: string; image_url: string } };
  title: string;
  title_english: string | null;
  type: string | null;
  chapters: number | null;
  volumes: number | null;
  status: string | null;
  score: number | null;
  members: number | null;
  synopsis: string | null;
  published: { prop: { from: { year: number | null } } };
  authors: { name: string }[];
  genres: { name: string }[];
  demographics: { name: string }[];
}

export async function fetchJikan(opts: { page: number; search?: string; signal?: AbortSignal }): Promise<{ items: LibraryItem[]; total: number; hasNext: boolean }> {
  const params = new URLSearchParams({ page: String(opts.page), limit: '25', sfw: 'true' });
  if (opts.search) params.set('q', opts.search);
  else params.set('order_by', 'members'), params.set('sort', 'desc');
  const res = await fetch(`https://api.jikan.moe/v4/manga?${params}`, { signal: withTimeout(opts.signal, 7000) });
  if (!res.ok) throw new Error(`Jikan ${res.status}`);
  const json = (await res.json()) as { data: JikanManga[]; pagination: { has_next_page: boolean; items: { total: number } } };
  return {
    items: json.data.filter((m) => !/questionmark|no_image/i.test(m.images.jpg.image_url ?? '')).map((m) => {
      const type = (m.type ?? 'Manga').toLowerCase();
      const kind: LibraryKind = type === 'manhwa' ? 'Manhwa' : type === 'manhua' ? 'Manhua' : type.includes('novel') ? 'Light novel' : type === 'one-shot' ? 'One-shot' : 'Manga';
      return {
        id: `mal-${m.mal_id}`,
        source: 'jikan',
        universe: 'Manga',
        kind,
        title: m.title_english || m.title,
        altTitle: m.title_english ? m.title : undefined,
        cover: m.images.webp?.large_image_url || m.images.jpg.large_image_url || m.images.jpg.image_url,
        year: m.published?.prop?.from?.year ?? null,
        creators: m.authors.map((a) => a.name.split(', ').reverse().join(' ')).slice(0, 2),
        genres: [...m.genres, ...m.demographics].map((g) => g.name),
        score: m.score ? Math.round(m.score * 10) : null,
        popularity: m.members ?? 0,
        status: m.status,
        chapters: m.chapters,
        volumes: m.volumes,
        synopsis: clean(m.synopsis ?? ''),
        links: [],
        sourceUrl: m.url,
      } satisfies LibraryItem;
    }),
    total: json.pagination.items.total,
    hasNext: json.pagination.has_next_page,
  };
}

/** Manga browse/search: Jikan (deepest catalogue), falling back to AniList if Jikan is busy. */
export async function fetchMangaLive(opts: { page: number; search?: string; signal?: AbortSignal; kind?: 'Manhwa' }) {
  // AniList lists each title's official readers (MANGA Plus, VIZ, WEBTOON…); titles without one are skipped.
  return { ...(await fetchAniList(opts.kind === 'Manhwa' ? { ...opts, country: 'KR' } : opts)), source: 'AniList' as const };
}

/* ------------------------------------------------------------------ live: Open Library */

const OL_SUBJECTS = 'subject:"comic books, strips, etc" OR subject:"graphic novels" OR subject:comics OR subject:"cartoons and comics"';
const OL_UNIVERSE_Q: Partial<Record<ComicUniverse, string>> = {
  Marvel: 'publisher:"Marvel" OR subject:"marvel comics" OR subject:"Marvel Comics Group"',
  DC: 'publisher:"DC Comics" OR subject:"DC Comics"',
  European: '(subject:"bandes dessinées" OR subject:"bande dessinée" OR subject:"Comic books, strips, etc., French" OR subject:"Comic books, strips, etc., Belgian")',
  Indie: `(${OL_SUBJECTS}) AND -publisher:"Marvel" AND -publisher:"DC Comics"`,
};

interface OlDoc {
  key: string;
  title: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  publisher?: string[];
  subject?: string[];
  number_of_pages_median?: number;
  edition_count?: number;
  ratings_average?: number;
}

export async function fetchOpenLibrary(opts: {
  page: number;
  search?: string;
  universe?: ComicUniverse;
  sort?: string;
  signal?: AbortSignal;
}): Promise<{ items: LibraryItem[]; total: number; hasNext: boolean }> {
  const scope = (opts.universe && OL_UNIVERSE_Q[opts.universe]) || OL_SUBJECTS;
  const q = opts.search ? `${opts.search} AND (${scope})` : `(${scope})`;
  const params = new URLSearchParams({
    q,
    page: String(opts.page),
    limit: '40',
    fields: 'key,title,author_name,first_publish_year,cover_i,publisher,subject,number_of_pages_median,edition_count,ratings_average',
  });
  if (!opts.search) params.set('sort', opts.sort === 'newest' ? 'new' : 'editions');
  const res = await fetch(`https://openlibrary.org/search.json?${params}`, { signal: withTimeout(opts.signal, 15000) });
  if (!res.ok) throw new Error(`Open Library ${res.status}`);
  const json = (await res.json()) as { numFound: number; docs: OlDoc[] };
  const items = json.docs
    .filter((d) => d.cover_i)
    .map((d): LibraryItem => {
      const pubs = (d.publisher ?? []).join(' ');
      const universe: ComicUniverse =
        opts.universe ?? (/marvel/i.test(pubs) ? 'Marvel' : /\bDC\b|DC Comics/.test(pubs) ? 'DC' : /dupuis|dargaud|casterman|lombard|glénat|delcourt|humanoids/i.test(pubs) ? 'European' : 'Indie');
      return {
        id: `ol-${d.key.split('/').pop()}`,
        source: 'openlibrary',
        universe,
        kind: 'Graphic novel',
        title: d.title,
        cover: `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg`,
        year: d.first_publish_year ?? null,
        creators: (d.author_name ?? []).slice(0, 2),
        publisher: d.publisher?.[0],
        genres: (d.subject ?? []).filter((s) => s.length < 22 && !/comic|graphic|strips|fiction$/i.test(s)).slice(0, 4),
        score: d.ratings_average ? Math.round(d.ratings_average * 20) : null,
        popularity: d.edition_count ?? 0,
        pages: d.number_of_pages_median ?? null,
        synopsis: '',
        links: [],
        sourceUrl: `https://openlibrary.org${d.key}`,
      };
    });
  return { items, total: json.numFound, hasNext: opts.page * 40 < json.numFound };
}

/** Description for an Open Library work, fetched on demand when its drawer opens. */
export async function fetchOpenLibraryDescription(item: LibraryItem, signal?: AbortSignal): Promise<string> {
  const res = await fetch(`${item.sourceUrl}.json`, { signal });
  if (!res.ok) return '';
  const w = (await res.json()) as { description?: string | { value: string } };
  const d = typeof w.description === 'string' ? w.description : (w.description?.value ?? '');
  return clean(d).slice(0, 700);
}

/* ------------------------------------------------------------------ live totals (for the stats strip) */

export async function fetchLiveTotals(signal?: AbortSignal): Promise<{ manga: number; western: number }> {
  const [manga, western] = await Promise.all([
    fetch('https://api.jikan.moe/v4/manga?limit=1', { signal: withTimeout(signal, 8000) })
      .then((r) => r.json() as Promise<{ pagination: { items: { total: number } } }>)
      .then((j) => j.pagination.items.total)
      .catch(() => 0),
    fetch(`https://openlibrary.org/search.json?${new URLSearchParams({ q: `(${OL_SUBJECTS})`, limit: '1', fields: 'key' })}`, { signal })
      .then((r) => r.json() as Promise<{ numFound: number }>)
      .then((j) => j.numFound)
      .catch(() => 0),
  ]);
  return { manga, western };
}

function clean(s: string): string {
  return s
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\[Written by MAL Rewrite\]|\(Source:[^)]*\)/gi, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
