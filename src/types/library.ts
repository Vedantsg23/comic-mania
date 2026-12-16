/** The Library: a large, mixed catalog (bundled snapshot + live APIs) beside the curated 3D vault. */
import type { ComicUniverse } from '@/types/comic';

export type LibrarySource = 'anilist' | 'jikan' | 'openlibrary' | 'archive';
export type LibraryKind = 'Manga' | 'Manhwa' | 'Manhua' | 'One-shot' | 'Light novel' | 'Graphic novel' | 'Golden Age';

export interface LibraryLink {
  label: string;
  url: string;
}

/** One complete public-domain issue, read page by page from archive.org. */
export interface ReadableIssue {
  /** archive.org identifier. */
  id: string;
  number: number;
  pages: number;
  date?: string;
}

export interface LibraryItem {
  id: string;
  source: LibrarySource;
  universe: ComicUniverse | 'Golden Age';
  kind: LibraryKind;
  title: string;
  altTitle?: string;
  cover: string;
  color?: string | null;
  year?: number | null;
  creators: string[];
  publisher?: string;
  country?: string;
  genres: string[];
  score?: number | null;
  popularity?: number;
  status?: string | null;
  chapters?: number | null;
  volumes?: number | null;
  pages?: number | null;
  synopsis: string;
  links: LibraryLink[];
  sourceUrl: string;
  /** Present when the whole series can be read in-app (public domain). */
  issues?: ReadableIssue[];
  years?: string;
}

export type LibraryTab = 'free' | 'all' | 'Manga' | 'Manhwa' | 'Marvel' | 'DC' | 'European' | 'Indie';
export type LibrarySort = 'popular' | 'score' | 'newest' | 'az';
