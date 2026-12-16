import { create } from 'zustand';

interface VaultState {
  /** Issue focused in the 3D vault; opens the detail drawer. */
  selectedId: string | null;
  query: string;
  select: (id: string | null) => void;
  setQuery: (q: string) => void;
}

export const useVaultStore = create<VaultState>((set) => ({
  selectedId: null,
  query: '',
  select: (selectedId) => set({ selectedId }),
  setQuery: (query) => set({ query }),
}));
