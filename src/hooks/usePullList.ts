import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/** Snapshot stored with Library items so the list renders without refetching. */
export interface PullMeta {
  title: string;
  cover: string;
  subtitle: string;
  /** Serialized LibraryItem, used to reopen its drawer. */
  item?: unknown;
}

export interface PullListEntry {
  id: string;
  addedAt: number;
  read: boolean;
  meta?: PullMeta;
}

interface PullListState {
  entries: PullListEntry[];
  isOpen: boolean;
  toggle: (id: string, meta?: PullMeta) => void;
  remove: (id: string) => void;
  markRead: (id: string, read?: boolean) => void;
  clear: () => void;
  setOpen: (open: boolean) => void;
}

/** "My Pull List": bookmarked issues and series, persisted to localStorage. */
export const usePullList = create<PullListState>()(
  persist(
    (set) => ({
      entries: [],
      isOpen: false,
      toggle: (id, meta) =>
        set((s) =>
          s.entries.some((e) => e.id === id)
            ? { entries: s.entries.filter((e) => e.id !== id) }
            : { entries: [{ id, addedAt: Date.now(), read: false, meta }, ...s.entries] },
        ),
      remove: (id) => set((s) => ({ entries: s.entries.filter((e) => e.id !== id) })),
      markRead: (id, read = true) =>
        set((s) => ({ entries: s.entries.map((e) => (e.id === id ? { ...e, read } : e)) })),
      clear: () => set({ entries: [] }),
      setOpen: (isOpen) => set({ isOpen }),
    }),
    {
      name: 'comic-mania:pull-list',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ entries: s.entries }),
    },
  ),
);

export const useIsPulled = (id: string): boolean => usePullList((s) => s.entries.some((e) => e.id === id));
