import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { FreeFilter, LibraryItem, LibrarySort, LibraryTab } from '@/types/library';

interface LibraryState {
  tab: LibraryTab;
  free: FreeFilter;
  genre: string;
  sort: LibrarySort;
  /** Item whose detail drawer is open. */
  active: LibraryItem | null;
  /** Public-domain issue open in the full reader. */
  reading: { item: LibraryItem; index: number } | null;
  /** Novel open in the book reader. */
  book: LibraryItem | null;
  setTab: (t: LibraryTab) => void;
  setFree: (f: FreeFilter) => void;
  readBook: (i: LibraryItem | null) => void;
  setGenre: (g: string) => void;
  setSort: (s: LibrarySort) => void;
  open: (i: LibraryItem | null) => void;
  read: (item: LibraryItem, index: number) => void;
  closeReader: () => void;
}

export const useLibraryStore = create<LibraryState>((set) => ({
  tab: 'free',
  free: 'all',
  genre: '',
  sort: 'popular',
  active: null,
  reading: null,
  book: null,
  setTab: (tab) => set({ tab, genre: '' }),
  setFree: (free) => set({ free, genre: '' }),
  readBook: (book) => set({ book }),
  setGenre: (genre) => set({ genre }),
  setSort: (sort) => set({ sort }),
  open: (active) => set({ active }),
  read: (item, index) => set({ reading: { item, index } }),
  closeReader: () => set({ reading: null }),
}));

/** Last page reached per archive.org issue, so readers can pick up where they left off. */
interface ProgressState {
  pages: Record<string, number>;
  setPage: (issueId: string, page: number) => void;
}
export const useReadingProgress = create<ProgressState>()(
  persist(
    (set) => ({
      pages: {},
      setPage: (id, page) => set((s) => ({ pages: { ...s.pages, [id]: page } })),
    }),
    { name: 'comic-mania:reading', storage: createJSONStorage(() => localStorage) },
  ),
);
