/** The Library: a large, mixed catalog (bundled snapshot + live APIs) beside the curated 3D vault. */
import type { ComicUniverse } from '@/types/comic';

export type LibrarySource = 'anilist' | 'jikan' | 'openlibrary' | 'archive' | 'gutenberg';
export type LibraryKind = 'Manga' | 'Manhwa' | 'Manhua' | 'One-shot' | 'Light novel' | 'Graphic novel' | 'Golden Age' | 'Webcomic' | 'Comic strip' | 'Novel';

export interface LibraryLink {
  label: string;
  url: string;
}

/** One complete issue / volume / chapter, read page by page in-app. */
export interface ReadableIssue {
  /** archive.org identifier (or a slug when pageUrls is given). */
  id: string;
  number: number;
  pages: number;
  date?: string;
  /** archive.org sub-book prefix for multi-volume items. */
  sub?: string;
  /** First page offset inside the archive.org book (long webcomics split into chapters). */
  start?: number;
  label?: string;
  /** Explicit page image URLs (non-archive sources such as Pepper&Carrot). */
  pageUrls?: string[];
  cover?: string;
}

/** Which group of free, readable titles to show. */
export type FreeFilter = 'all' | 'comics' | 'manga' | 'novels';

export interface LibraryItem {
  id: string;
  source: LibrarySource;
  universe: ComicUniverse | 'Golden Age' | 'Free';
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
  /** Project Gutenberg ebook id: readable in the in-app book reader. */
  bookId?: number;
  /** Present-day rights holder of the characters (e.g. Quality Comics heroes now belong to DC). */
  owner?: 'Marvel' | 'DC';
  license?: string;
  licenseUrl?: string;
  years?: string;
}

export type LibraryTab = 'free' | 'all' | 'Manga' | 'Manhwa' | 'Marvel' | 'DC' | 'European' | 'Indie';
export type LibrarySort = 'popular' | 'score' | 'newest' | 'az';
