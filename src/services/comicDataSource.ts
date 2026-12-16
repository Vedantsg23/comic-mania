/**
 * Data source abstraction. The app always works offline from the bundled dataset;
 * set VITE_DATA_SOURCE=comicvine (plus a proxy URL) to enrich it with live data.
 */
import { GLOBAL_COMICS } from '@/data/comics';
import type { ComicIssue } from '@/types/comic';

export interface ComicDataSource {
  name: string;
  listIssues(): Promise<ComicIssue[]>;
}

export const mockDataSource: ComicDataSource = {
  name: 'mock',
  listIssues: async () => GLOBAL_COMICS,
};

/** Minimal shape of a ComicVine /issues result we care about. */
interface ComicVineIssue {
  id: number;
  name: string | null;
  issue_number: string;
  cover_date: string | null;
  description: string | null;
  image?: { super_url?: string };
  volume?: { name?: string };
}

/**
 * ComicVine adapter. ComicVine blocks browser CORS and requires an API key, so requests
 * go through your own proxy (e.g. a Vercel/Netlify function that appends the key).
 * Live issues are merged over the curated record with the same slug, keeping our
 * editorial fields (theme, impact, reading order) and refreshing cover art.
 */
export function createComicVineDataSource(proxyUrl: string): ComicDataSource {
  return {
    name: 'comicvine',
    async listIssues() {
      const res = await fetch(`${proxyUrl.replace(/\/$/, '')}/issues?format=json&limit=100`);
      if (!res.ok) throw new Error(`ComicVine proxy responded ${res.status}`);
      const json = (await res.json()) as { results?: ComicVineIssue[] };
      const bySlug = new Map((json.results ?? []).map((r) => [toSlug(r), r]));
      return GLOBAL_COMICS.map((comic) => {
        const live = bySlug.get(comic.slug);
        if (!live?.image?.super_url) return comic;
        return { ...comic, coverArt: { ...comic.coverArt, imageUrl: live.image.super_url } };
      });
    },
  };
}

function toSlug(r: ComicVineIssue): string {
  return `${r.volume?.name ?? r.name ?? ''}-${r.issue_number}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export function getDataSource(): ComicDataSource {
  const kind = import.meta.env.VITE_DATA_SOURCE;
  const proxy = import.meta.env.VITE_COMICVINE_PROXY_URL;
  if (kind === 'comicvine' && proxy) return createComicVineDataSource(proxy);
  return mockDataSource;
}
