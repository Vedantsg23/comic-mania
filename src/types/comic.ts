/**
 * Domain types for the Comic Mania archive.
 * Kept separate from the dataset so API adapters (ComicVine, etc.) can map into the same shape.
 */

export const UNIVERSES = ['Marvel', 'DC', 'Manga', 'European', 'Indie'] as const;
export type ComicUniverse = (typeof UNIVERSES)[number];
export type UniverseFilter = ComicUniverse | 'All';

export type ComicEra = 'Golden Age' | 'Silver Age' | 'Bronze Age' | 'Modern Age' | 'Contemporary';

export type FoilEffect = 'holographic' | 'matte-ink' | 'glossy' | 'vintage-paper';

export type PanelLayout = 'splash' | 'grid-4' | 'dynamic-diagonal';

export interface ComicCreator {
  writer: string;
  artist: string;
  colorist?: string;
}

export interface ComicPagePreview {
  pageNumber: number;
  caption: string;
  panelLayout: PanelLayout;
  accentHex: string;
}

export interface ComicTheme {
  primaryHex: string;
  secondaryHex: string;
  glowHex: string;
}

export interface ComicCoverArt {
  /** Local path in /public/covers/. If the file is missing, a procedural canvas cover is generated. */
  imageUrl: string;
  badgeText: string;
  foilEffect: FoilEffect;
}

export interface ComicIssue {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  issueNumber: string;
  universe: ComicUniverse;
  publisher: string;
  countryOfOrigin: string;
  releaseYear: number;
  era: ComicEra;
  /** Editorial rating out of 5. */
  rating: number;
  pages: number;
  creators: ComicCreator;
  tags: string[];
  synopsis: string;
  culturalImpact: string;
  readingOrderNote: string;
  theme: ComicTheme;
  coverArt: ComicCoverArt;
  previewPages: ComicPagePreview[];
  /** Issues flown past in the hero flight sequence. */
  heroFeatured?: boolean;
}

export interface UniverseTheme {
  label: string;
  shortLabel: string;
  accentHex: string;
  /** Secondary tone used for gradients, rim lights and fog. */
  accentSoftHex: string;
  description: string;
}
