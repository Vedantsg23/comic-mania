import { create } from 'zustand';

interface VaultState {
  /** Issue focused in the 3D vault; opens the detail drawer. */
  selectedId: string | null;
  readerOpen: boolean;
  query: string;
  select: (id: string | null) => void;
  openReader: () => void;
  closeReader: () => void;
  setQuery: (q: string) => void;
}

export const useVaultStore = create<VaultState>((set) => ({
  selectedId: null,
  readerOpen: false,
  query: '',
  select: (selectedId) => set({ selectedId, readerOpen: false }),
  openReader: () => set({ readerOpen: true }),
  closeReader: () => set({ readerOpen: false }),
  setQuery: (query) => set({ query }),
}));
