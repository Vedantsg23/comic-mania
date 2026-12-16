/**
 * JS-side design tokens. Mirrors src/index.css so WebGL materials, lights and
 * post-processing use exactly the same colours and timings as the DOM.
 */
import { UNIVERSE_THEMES } from '@/data/comics';
import type { UniverseFilter } from '@/types/comic';

export const INK = {
  950: '#050507',
  900: '#07070A',
  850: '#0B0B10',
  800: '#101017',
  700: '#181822',
  600: '#242432',
  paper: '#FFF5E1',
} as const;

export const FONTS = {
  display: "'Bangers', 'Impact', 'Arial Black', sans-serif",
  heading: "'Space Grotesk', 'Inter', sans-serif",
  body: "'Inter', system-ui, sans-serif",
} as const;

/** Shared easing + durations (seconds) for GSAP / Framer Motion. */
export const MOTION = {
  ease: {
    snap: [0.2, 0.9, 0.1, 1] as const,
    cinematic: [0.65, 0, 0.35, 1] as const,
    outExpo: [0.16, 1, 0.3, 1] as const,
  },
  gsapEase: {
    snap: 'power4.out',
    cinematic: 'power2.inOut',
    outExpo: 'expo.out',
  },
  duration: {
    micro: 0.18,
    ui: 0.45,
    themeShift: 0.7,
    cameraFocus: 1.1,
    pageFlip: 0.9,
  },
} as const;

/** Per-universe values consumed by the 3D scene (fog, light, bloom). */
export interface SceneTheme {
  accent: string;
  accentSoft: string;
  fog: string;
  ambientIntensity: number;
  bloomIntensity: number;
}

const SCENE_OVERRIDES: Partial<Record<UniverseFilter, Partial<SceneTheme>>> = {
  DC: { ambientIntensity: 0.35, bloomIntensity: 0.9 },
  Manga: { fog: '#0A0A0A', bloomIntensity: 0.7 },
  Indie: { bloomIntensity: 0.8 },
};

export function getSceneTheme(universe: UniverseFilter): SceneTheme {
  const t = UNIVERSE_THEMES[universe];
  return {
    accent: t.accentHex,
    accentSoft: t.accentSoftHex,
    fog: INK[900],
    ambientIntensity: 0.45,
    bloomIntensity: 1.1,
    ...SCENE_OVERRIDES[universe],
  };
}

/** '#E23636' -> '226 54 54' (for rgb(var(--x) / a) usage). */
export function hexToRgbTriplet(hex: string): string {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = Number.parseInt(full, 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}
