import { useEffect } from 'react';
import { create } from 'zustand';
import { UNIVERSE_THEMES } from '@/data/comics';
import { hexToRgbTriplet } from '@/styles/tokens';
import type { UniverseFilter } from '@/types/comic';

interface UniverseState {
  universe: UniverseFilter;
  /** Glow of the focused/hovered issue; overrides the universe accent while set. */
  activeAccent: string | null;
  setUniverse: (u: UniverseFilter) => void;
  setActiveAccent: (hex: string | null) => void;
}

export const useUniverseStore = create<UniverseState>((set) => ({
  universe: 'All',
  activeAccent: null,
  setUniverse: (universe) => set({ universe }),
  setActiveAccent: (activeAccent) => set({ activeAccent }),
}));

/**
 * Mount once (in App). Keeps <html data-universe> and the --cm-* CSS variables in
 * sync with the store, so Tailwind utilities (text-accent, bg-accent/20...) and the
 * R3F scene (which reads the store directly) re-theme together.
 */
export function useUniverseThemeSync(): void {
  const universe = useUniverseStore((s) => s.universe);
  const activeAccent = useUniverseStore((s) => s.activeAccent);

  useEffect(() => {
    const root = document.documentElement;
    const theme = UNIVERSE_THEMES[universe];
    root.dataset.universe = universe;
    root.style.setProperty('--cm-accent', theme.accentHex);
    root.style.setProperty('--cm-accent-soft', theme.accentSoftHex);
    root.style.setProperty('--cm-accent-rgb', hexToRgbTriplet(theme.accentHex));
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.accentHex);
  }, [universe]);

  useEffect(() => {
    const root = document.documentElement;
    if (activeAccent) root.style.setProperty('--cm-active-accent', activeAccent);
    else root.style.removeProperty('--cm-active-accent');
  }, [activeAccent]);
}

/** Convenience selector for components. */
export function useUniverseTheme() {
  const universe = useUniverseStore((s) => s.universe);
  const setUniverse = useUniverseStore((s) => s.setUniverse);
  return { universe, theme: UNIVERSE_THEMES[universe], setUniverse };
}
