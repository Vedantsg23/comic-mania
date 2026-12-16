/**
 * Comic Mania: curated global dataset.
 *
 * 21 landmark issues across Marvel, DC, Japanese Manga, European Bande Dessinée and
 * independent publishers (Image, Dark Horse, Pantheon, Cartoon Books).
 *
 * Cover images are optional: when /public/covers/<file> is missing, `proceduralCover.ts`
 * draws a halftone cover from `theme`, `title` and `coverArt.badgeText`.
 * Cover art for real issues is copyrighted; only add images you have the rights to use.
 */
import COVER_OVERRIDES from './coverOverrides.json';
import type { ComicIssue, ComicUniverse, UniverseFilter, UniverseTheme } from '@/types/comic';

export type * from '@/types/comic';
export { UNIVERSES } from '@/types/comic';

export const GLOBAL_COMICS: ComicIssue[] = [
  // ================= MARVEL =================
  {
    id: 'marvel-asm-33',
    slug: 'amazing-spider-man-33',
    title: 'The Amazing Spider-Man',
    subtitle: 'If This Be My Destiny...!',
    issueNumber: '#33',
    universe: 'Marvel',
    publisher: 'Marvel Comics',
    countryOfOrigin: 'United States',
    releaseYear: 1966,
    era: 'Silver Age',
    rating: 4.9,
    pages: 20,
    creators: { writer: 'Stan Lee', artist: 'Steve Ditko' },
    tags: ['Superhero', 'Coming of Age', 'Iconic Splash', 'New York'],
    synopsis:
      'Trapped beneath tons of collapsed steel machinery in an underwater base as water floods in, Peter Parker must summon every ounce of willpower to lift the wreckage and save Aunt May.',
    culturalImpact:
      'Features Steve Ditko’s legendary multi-page sequence of Spider-Man lifting the machinery, widely cited as the defining moment of superhero perseverance.',
    readingOrderNote: 'Culmination of the Master Planner Saga (Issues #31–#33).',
    theme: { primaryHex: '#E23636', secondaryHex: '#1D4ED8', glowHex: '#FF4D4D' },
    coverArt: { imageUrl: '/covers/asm-33.jpg', badgeText: '12¢ SILVER AGE', foilEffect: 'vintage-paper' },
    previewPages: [
      { pageNumber: 1, caption: 'The Final Chapter! Trapped beneath the river.', panelLayout: 'splash', accentHex: '#E23636' },
      { pageNumber: 2, caption: 'Anyone can win a fight when the odds are easy...', panelLayout: 'grid-4', accentHex: '#1D4ED8' },
      { pageNumber: 3, caption: 'He must free himself, or Aunt May dies!', panelLayout: 'dynamic-diagonal', accentHex: '#FACC15' },
    ],
    heroFeatured: true,
  },
  {
    id: 'marvel-uxm-137',
    slug: 'uncanny-x-men-137',
    title: 'The Uncanny X-Men',
    subtitle: 'The Fate of the Phoenix!',
    issueNumber: '#137',
    universe: 'Marvel',
    publisher: 'Marvel Comics',
    countryOfOrigin: 'United States',
    releaseYear: 1980,
    era: 'Bronze Age',
    rating: 4.9,
    pages: 36,
    creators: { writer: 'Chris Claremont', artist: 'John Byrne', colorist: 'Glynis Wein' },
    tags: ['Cosmic', 'Mutants', 'Space Opera', 'Tragedy'],
    synopsis:
      'On the Blue Area of the Moon, the X-Men wage a desperate Trial by Combat against the Shi’ar Imperial Guard to save Jean Grey from execution for the cosmic sins of Dark Phoenix.',
    culturalImpact:
      'Redefined mainstream superhero storytelling by introducing permanent, high-stakes emotional consequences and cosmic scale.',
    readingOrderNote: 'Climax of The Dark Phoenix Saga (Uncanny X-Men #129–#137).',
    theme: { primaryHex: '#F59E0B', secondaryHex: '#991B1B', glowHex: '#FBBF24' },
    coverArt: { imageUrl: '/covers/uxm-137.jpg', badgeText: 'DOUBLE-SIZE', foilEffect: 'holographic' },
    previewPages: [
      { pageNumber: 1, caption: 'The Blue Area of the Moon: Trial by Combat.', panelLayout: 'splash', accentHex: '#F59E0B' },
      { pageNumber: 2, caption: 'The Imperial Guard strikes without mercy.', panelLayout: 'dynamic-diagonal', accentHex: '#DC2626' },
      { pageNumber: 3, caption: 'A choice only Jean Grey can make.', panelLayout: 'grid-4', accentHex: '#FBBF24' },
    ],
  },
  {
    id: 'marvel-ig-1',
    slug: 'infinity-gauntlet-1',
    title: 'Infinity Gauntlet',
    subtitle: 'God',
    issueNumber: '#1',
    universe: 'Marvel',
    publisher: 'Marvel Comics',
    countryOfOrigin: 'United States',
    releaseYear: 1991,
    era: 'Modern Age',
    rating: 4.8,
    pages: 48,
    creators: { writer: 'Jim Starlin', artist: 'George Pérez', colorist: 'Max Scheele' },
    tags: ['Cosmic', 'Crossover', 'Thanos', 'Multiverse'],
    synopsis:
      'Wielding all six Infinity Gems, Thanos ascends to godhood and erases half of all living beings in the universe with a single snap of his fingers to win the favor of Mistress Death.',
    culturalImpact:
      'Set the template for modern blockbuster crossover events and directly inspired the Marvel Cinematic Universe’s Infinity Saga.',
    readingOrderNote: 'Follows Thanos Quest #1–#2; leads into Infinity Gauntlet #2–#6.',
    theme: { primaryHex: '#7C3AED', secondaryHex: '#FBBF24', glowHex: '#A78BFA' },
    coverArt: { imageUrl: '/covers/infinity-gauntlet-1.jpg', badgeText: 'COLLECTOR EDITION', foilEffect: 'holographic' },
    previewPages: [
      { pageNumber: 1, caption: 'A shrine to Death forged among the stars.', panelLayout: 'splash', accentHex: '#7C3AED' },
      { pageNumber: 2, caption: 'With a snap of his fingers, half the cosmos vanishes.', panelLayout: 'grid-4', accentHex: '#FBBF24' },
    ],
    heroFeatured: true,
  },
  {
    id: 'marvel-sw-1',
    slug: 'secret-wars-2015-1',
    title: 'Secret Wars',
    subtitle: 'The End Times',
    issueNumber: '#1',
    universe: 'Marvel',
    publisher: 'Marvel Comics',
    countryOfOrigin: 'United States',
    releaseYear: 2015,
    era: 'Contemporary',
    rating: 4.8,
    pages: 56,
    creators: { writer: 'Jonathan Hickman', artist: 'Esad Ribić', colorist: 'Ive Svorcina' },
    tags: ['Multiverse', 'Incursions', 'Sci-Fi', 'Epic'],
    synopsis:
      'The final incursion collides Earth-616 with the Ultimate Universe (Earth-1610). As heroes fail to stop the collapse of reality itself, Doctor Doom salvages the fragments into Battleworld.',
    culturalImpact:
      'Considered the pinnacle of modern Marvel world-building, blending high-concept sci-fi with operatic fantasy.',
    readingOrderNote: 'Culmination of Jonathan Hickman’s Avengers / New Avengers run.',
    theme: { primaryHex: '#10B981', secondaryHex: '#1E293B', glowHex: '#34D399' },
    coverArt: { imageUrl: '/covers/secret-wars-1.jpg', badgeText: 'MULTIVERSE EVENT', foilEffect: 'glossy' },
    previewPages: [
      { pageNumber: 1, caption: 'Everything dies. Two worlds collide.', panelLayout: 'splash', accentHex: '#10B981' },
      { pageNumber: 2, caption: 'Life raft deployed into the white void.', panelLayout: 'dynamic-diagonal', accentHex: '#38BDF8' },
    ],
  },

  // ================= DC COMICS =================
  {
    id: 'dc-tdkr-1',
    slug: 'batman-dark-knight-returns-1',
    title: 'Batman: The Dark Knight Returns',
    subtitle: 'The Dark Knight Returns',
    issueNumber: '#1',
    universe: 'DC',
    publisher: 'DC Comics',
    countryOfOrigin: 'United States',
    releaseYear: 1986,
    era: 'Modern Age',
    rating: 5.0,
    pages: 48,
    creators: { writer: 'Frank Miller', artist: 'Frank Miller & Klaus Janson', colorist: 'Lynn Varley' },
    tags: ['Noir', 'Dystopian', 'Gotham', 'Deconstruction'],
    synopsis:
      'Ten years after hanging up the cape, a 55-year-old Bruce Wayne returns to a crime-ridden, neon-soaked Gotham City plagued by the Mutant gang and Harvey Dent’s relapse.',
    culturalImpact:
      'Pioneered the prestige-format graphic novel and transformed Batman into the gritty, psychological icon recognized globally today.',
    readingOrderNote: 'Standalone masterpiece told in four books (#1–#4).',
    theme: { primaryHex: '#2563EB', secondaryHex: '#0F172A', glowHex: '#60A5FA' },
    coverArt: { imageUrl: '/covers/tdkr-1.jpg', badgeText: 'PRESTIGE FORMAT', foilEffect: 'matte-ink' },
    previewPages: [
      { pageNumber: 1, caption: 'Heatwave in Gotham. The beast stirs within.', panelLayout: 'grid-4', accentHex: '#2563EB' },
      { pageNumber: 2, caption: 'Lightning strikes: the Dark Knight silhouette returns.', panelLayout: 'splash', accentHex: '#93C5FD' },
    ],
    heroFeatured: true,
  },
  {
    id: 'dc-watchmen-1',
    slug: 'watchmen-1',
    title: 'Watchmen',
    subtitle: 'At Midnight, All the Agents...',
    issueNumber: '#1',
    universe: 'DC',
    publisher: 'DC Comics',
    countryOfOrigin: 'United States / UK',
    releaseYear: 1986,
    era: 'Modern Age',
    rating: 5.0,
    pages: 32,
    creators: { writer: 'Alan Moore', artist: 'Dave Gibbons', colorist: 'John Higgins' },
    tags: ['Mystery', 'Alternate History', 'Cold War', 'Literary'],
    synopsis:
      'In an alternate 1985 where costumed vigilantes have been outlawed, the murder of Edward Blake (The Comedian) draws the relentless Rorschach into a conspiracy threatening nuclear war.',
    culturalImpact:
      'The only graphic novel on TIME’s All-TIME 100 Novels list; elevated comic narrative structure with its strict nine-panel grid.',
    readingOrderNote: 'Complete 12-issue limited series; read sequentially #1–#12.',
    theme: { primaryHex: '#EAB308', secondaryHex: '#18181B', glowHex: '#FDE047' },
    coverArt: { imageUrl: '/covers/watchmen-1.jpg', badgeText: '12-ISSUE MAXI-SERIES', foilEffect: 'glossy' },
    previewPages: [
      { pageNumber: 1, caption: 'October 12th, 1985. Dog carcass in alley this morning.', panelLayout: 'grid-4', accentHex: '#EAB308' },
      { pageNumber: 2, caption: 'Blood stain on the smiley badge.', panelLayout: 'splash', accentHex: '#EF4444' },
    ],
  },
  {
    id: 'dc-allstar-superman-1',
    slug: 'all-star-superman-1',
    title: 'All-Star Superman',
    subtitle: 'Faster...',
    issueNumber: '#1',
    universe: 'DC',
    publisher: 'DC Comics',
    countryOfOrigin: 'United States / UK',
    releaseYear: 2005,
    era: 'Modern Age',
    rating: 4.9,
    pages: 24,
    creators: { writer: 'Grant Morrison', artist: 'Frank Quitely', colorist: 'Jamie Grant' },
    tags: ['Hopeful', 'Sci-Fi', 'Mythic', 'Metropolis'],
    synopsis:
      'After rescuing a crew on a mission to the Sun in a trap engineered by Lex Luthor, Superman’s cells become fatally oversaturated with solar radiation, leaving him one year to complete twelve mythic labors.',
    culturalImpact:
      'Celebrated worldwide as the quintessential distillation of Superman’s optimism, humanity and Silver Age imagination.',
    readingOrderNote: 'Self-contained 12-issue modern classic.',
    theme: { primaryHex: '#0284C7', secondaryHex: '#DC2626', glowHex: '#38BDF8' },
    coverArt: { imageUrl: '/covers/allstar-superman-1.jpg', badgeText: 'EISNER WINNER', foilEffect: 'glossy' },
    previewPages: [
      { pageNumber: 1, caption: 'Doomed planet. Desperate scientists. Last hope. Kindly couple.', panelLayout: 'grid-4', accentHex: '#0284C7' },
      { pageNumber: 2, caption: 'Above the clouds of Metropolis.', panelLayout: 'splash', accentHex: '#FACC15' },
    ],
  },
  {
    id: 'dc-sandman-8',
    slug: 'the-sandman-8',
    title: 'The Sandman',
    subtitle: 'The Sound of Her Wings',
    issueNumber: '#8',
    universe: 'DC',
    publisher: 'DC Comics',
    countryOfOrigin: 'United States / UK',
    releaseYear: 1989,
    era: 'Modern Age',
    rating: 4.9,
    pages: 24,
    creators: { writer: 'Neil Gaiman', artist: 'Mike Dringenberg & Malcolm Jones III', colorist: 'Robbie Busch' },
    tags: ['Dark Fantasy', 'Mythology', 'Gothic', 'Vertigo'],
    synopsis:
      'Having reclaimed his tools of power after decades of imprisonment, Dream of the Endless wanders London aimlessly until his older sister, Death, shows him the meaning of his duties.',
    culturalImpact:
      'Introduced one of comics’ most beloved characters, Death, and paved the way for the Vertigo imprint’s literary revolution.',
    readingOrderNote: 'Epilogue to Preludes & Nocturnes (Issues #1–#8).',
    theme: { primaryHex: '#6366F1', secondaryHex: '#09090B', glowHex: '#818CF8' },
    coverArt: { imageUrl: '/covers/sandman-8.jpg', badgeText: 'VERTIGO CLASSIC', foilEffect: 'matte-ink' },
    previewPages: [
      { pageNumber: 1, caption: 'Feeding pigeons in a sunlit London park.', panelLayout: 'grid-4', accentHex: '#6366F1' },
      { pageNumber: 2, caption: 'The beating of unseen wings.', panelLayout: 'splash', accentHex: '#E2E8F0' },
    ],
  },

  // ================= MANGA (JAPAN) =================
  {
    id: 'manga-akira-1',
    slug: 'akira-vol-1',
    title: 'Akira',
    subtitle: 'Neo-Tokyo 2019',
    issueNumber: 'Vol. 1',
    universe: 'Manga',
    publisher: 'Kodansha',
    countryOfOrigin: 'Japan',
    releaseYear: 1982,
    era: 'Modern Age',
    rating: 5.0,
    pages: 364,
    creators: { writer: 'Katsuhiro Otomo', artist: 'Katsuhiro Otomo' },
    tags: ['Cyberpunk', 'Post-Apocalyptic', 'Sci-Fi', 'Neo-Tokyo'],
    synopsis:
      'Thirty-seven years after a mysterious explosion destroyed Tokyo, biker gang leader Shotaro Kaneda’s friend Tetsuo awakens latent psychic abilities that attract military experimentation.',
    culturalImpact:
      'Sparked the global anime and manga boom in the West and set an unmatched benchmark for architectural detail and kinetic action in sequential art.',
    readingOrderNote: 'Collected in 6 monumental volumes (read right-to-left in original editions).',
    theme: { primaryHex: '#EF4444', secondaryHex: '#18181B', glowHex: '#F87171' },
    coverArt: { imageUrl: '/covers/akira-1.jpg', badgeText: 'CYBERPUNK ICON', foilEffect: 'glossy' },
    previewPages: [
      { pageNumber: 1, caption: 'December 6, 1982: the flash over Kanto.', panelLayout: 'splash', accentHex: '#EF4444' },
      { pageNumber: 2, caption: 'Neon highways of Neo-Tokyo at midnight.', panelLayout: 'dynamic-diagonal', accentHex: '#38BDF8' },
    ],
    heroFeatured: true,
  },
  {
    id: 'manga-one-piece-1',
    slug: 'one-piece-vol-1',
    title: 'One Piece',
    subtitle: 'Romance Dawn',
    issueNumber: 'Vol. 1',
    universe: 'Manga',
    publisher: 'Shueisha (Weekly Shōnen Jump)',
    countryOfOrigin: 'Japan',
    releaseYear: 1997,
    era: 'Modern Age',
    rating: 4.9,
    pages: 208,
    creators: { writer: 'Eiichiro Oda', artist: 'Eiichiro Oda' },
    tags: ['Adventure', 'Shōnen', 'Pirates', 'World-Building'],
    synopsis:
      'Inspired by the pirate Red-Haired Shanks, young Monkey D. Luffy accidentally eats the Gum-Gum Devil Fruit and sets sail for the Grand Line to become King of the Pirates.',
    culturalImpact:
      'The best-selling comic series in history, with over 500 million copies in circulation worldwide.',
    readingOrderNote: 'Start of the East Blue Saga (Chapters 1–8).',
    theme: { primaryHex: '#F97316', secondaryHex: '#0EA5E9', glowHex: '#FB923C' },
    coverArt: { imageUrl: '/covers/one-piece-1.jpg', badgeText: '500M+ SOLD', foilEffect: 'glossy' },
    previewPages: [
      { pageNumber: 1, caption: 'Wealth, fame, power: Gold Roger had it all.', panelLayout: 'splash', accentHex: '#F97316' },
      { pageNumber: 2, caption: 'A straw hat promised to a future Pirate King.', panelLayout: 'grid-4', accentHex: '#0EA5E9' },
    ],
    heroFeatured: true,
  },
  {
    id: 'manga-berserk-1',
    slug: 'berserk-vol-1',
    title: 'Berserk',
    subtitle: 'The Black Swordsman',
    issueNumber: 'Vol. 1',
    universe: 'Manga',
    publisher: 'Hakusensha',
    countryOfOrigin: 'Japan',
    releaseYear: 1989,
    era: 'Modern Age',
    rating: 5.0,
    pages: 224,
    creators: { writer: 'Kentaro Miura', artist: 'Kentaro Miura' },
    tags: ['Dark Fantasy', 'Seinen', 'Gothic', 'Masterwork'],
    synopsis:
      'Branded for sacrifice and wielding the colossal Dragonslayer sword, the lone mercenary Guts hunts demonic Apostles across a brutal medieval world.',
    culturalImpact:
      'Widely revered as the pinnacle of dark fantasy manga; a direct influence on FromSoftware’s Dark Souls and Elden Ring.',
    readingOrderNote: 'Opens the Black Swordsman Arc before flashing back to the Golden Age Arc.',
    theme: { primaryHex: '#B91C1C', secondaryHex: '#09090B', glowHex: '#DC2626' },
    coverArt: { imageUrl: '/covers/berserk-1.jpg', badgeText: 'DARK FANTASY', foilEffect: 'matte-ink' },
    previewPages: [
      { pageNumber: 1, caption: 'An iron slab too heavy to be called a sword.', panelLayout: 'splash', accentHex: '#B91C1C' },
      { pageNumber: 2, caption: 'The Brand of Sacrifice bleeds in the dark.', panelLayout: 'dynamic-diagonal', accentHex: '#7F1D1D' },
    ],
  },
  {
    id: 'manga-monster-1',
    slug: 'monster-vol-1',
    title: 'Monster',
    subtitle: 'Herr Dr. Tenma',
    issueNumber: 'Vol. 1',
    universe: 'Manga',
    publisher: 'Shogakukan',
    countryOfOrigin: 'Japan',
    releaseYear: 1994,
    era: 'Modern Age',
    rating: 4.9,
    pages: 216,
    creators: { writer: 'Naoki Urasawa', artist: 'Naoki Urasawa' },
    tags: ['Psychological Thriller', 'Mystery', 'Germany', 'Seinen'],
    synopsis:
      'In 1986 Düsseldorf, neurosurgeon Dr. Kenzo Tenma defies hospital politics to save a young boy’s life over the city’s mayor, only to discover nine years later that the boy grew into a calculating serial killer.',
    culturalImpact: 'A masterclass in literary suspense and moral philosophy across post-Cold War Europe.',
    readingOrderNote: '18 original tankōbon volumes (or 9 Perfect Edition volumes).',
    theme: { primaryHex: '#0D9488', secondaryHex: '#1E293B', glowHex: '#2DD4BF' },
    coverArt: { imageUrl: '/covers/monster-1.jpg', badgeText: 'THRILLER CLASSIC', foilEffect: 'matte-ink' },
    previewPages: [
      { pageNumber: 1, caption: 'Düsseldorf, 1986: all lives are equal.', panelLayout: 'grid-4', accentHex: '#0D9488' },
      { pageNumber: 2, caption: 'The nameless monster looks out the window.', panelLayout: 'splash', accentHex: '#94A3B8' },
    ],
  },

  // ================= EUROPEAN BANDE DESSINÉE =================
  {
    id: 'euro-tintin-blue-lotus',
    slug: 'adventures-of-tintin-the-blue-lotus',
    title: 'The Adventures of Tintin',
    subtitle: 'The Blue Lotus',
    issueNumber: 'Album #5',
    universe: 'European',
    publisher: 'Casterman',
    countryOfOrigin: 'Belgium',
    releaseYear: 1936,
    era: 'Golden Age',
    rating: 4.9,
    pages: 62,
    creators: { writer: 'Hergé', artist: 'Hergé' },
    tags: ['Ligne Claire', 'Adventure', 'Mystery', 'Bande Dessinée'],
    synopsis:
      'Young Belgian reporter Tintin and his terrier Snowy travel to 1930s Shanghai to dismantle an international opium smuggling ring and uncover political sabotage.',
    culturalImpact:
      'Marked Hergé’s commitment to historical realism and refined the “Ligne Claire” (clear line) style that influenced generations of European artists.',
    readingOrderNote: 'Direct sequel to Cigars of the Pharaoh (Album #4).',
    theme: { primaryHex: '#DC2626', secondaryHex: '#FACC15', glowHex: '#F87171' },
    coverArt: { imageUrl: '/covers/tintin-blue-lotus.jpg', badgeText: 'LIGNE CLAIRE', foilEffect: 'vintage-paper' },
    previewPages: [
      { pageNumber: 1, caption: 'Nightfall in Shanghai’s International Settlement.', panelLayout: 'grid-4', accentHex: '#DC2626' },
      { pageNumber: 2, caption: 'The dragon emblem of The Blue Lotus.', panelLayout: 'splash', accentHex: '#FACC15' },
    ],
  },
  {
    id: 'euro-asterix-1',
    slug: 'asterix-the-gaul',
    title: 'Asterix',
    subtitle: 'Asterix the Gaul',
    issueNumber: 'Album #1',
    universe: 'European',
    publisher: 'Dargaud',
    countryOfOrigin: 'France',
    releaseYear: 1961,
    era: 'Silver Age',
    rating: 4.7,
    pages: 48,
    creators: { writer: 'René Goscinny', artist: 'Albert Uderzo' },
    tags: ['Humor', 'Historical', 'Adventure', 'Bande Dessinée'],
    synopsis:
      'In 50 BC, one small village of indomitable Gauls still holds out against Rome, thanks to a magic potion. When the Romans kidnap the druid Getafix, Asterix sets out to rescue him.',
    culturalImpact:
      'One of the best-selling European comic series of all time, translated into more than 100 languages and dialects.',
    readingOrderNote: 'First album; serialized in Pilote from 1959.',
    theme: { primaryHex: '#FACC15', secondaryHex: '#2563EB', glowHex: '#FDE047' },
    coverArt: { imageUrl: '/covers/asterix-1.jpg', badgeText: 'BY TOUTATIS!', foilEffect: 'vintage-paper' },
    previewPages: [
      { pageNumber: 1, caption: 'The year is 50 BC. Gaul is entirely occupied... well, not entirely!', panelLayout: 'splash', accentHex: '#FACC15' },
      { pageNumber: 2, caption: 'A cauldron of magic potion bubbles in the forest.', panelLayout: 'grid-4', accentHex: '#16A34A' },
    ],
  },
  {
    id: 'euro-incal-1',
    slug: 'the-incal',
    title: 'The Incal',
    subtitle: 'The Black Incal',
    issueNumber: 'Vol. 1',
    universe: 'European',
    publisher: 'Les Humanoïdes Associés',
    countryOfOrigin: 'France',
    releaseYear: 1981,
    era: 'Bronze Age',
    rating: 4.9,
    pages: 308,
    creators: { writer: 'Alejandro Jodorowsky', artist: 'Mœbius (Jean Giraud)' },
    tags: ['Sci-Fi', 'Space Opera', 'Surrealism', 'Métal Hurlant'],
    synopsis:
      'Lowly private detective John Difool accidentally receives the Incal, an ancient luminous pyramid of immense cosmic power, triggering a galactic chase across Techno-City.',
    culturalImpact:
      'Mœbius’s visionary architecture and palette shaped modern sci-fi cinema, from Blade Runner to The Fifth Element.',
    readingOrderNote: 'Foundation of the Jodoverse (precedes The Metabarons).',
    theme: { primaryHex: '#06B6D4', secondaryHex: '#EC4899', glowHex: '#22D3EE' },
    coverArt: { imageUrl: '/covers/the-incal.jpg', badgeText: 'MŒBIUS MASTERWORK', foilEffect: 'holographic' },
    previewPages: [
      { pageNumber: 1, caption: 'Falling into the Suicide Alley of Techno-City.', panelLayout: 'splash', accentHex: '#06B6D4' },
      { pageNumber: 2, caption: 'The Light Incal awakens in John Difool’s hands.', panelLayout: 'dynamic-diagonal', accentHex: '#EC4899' },
    ],
    heroFeatured: true,
  },
  {
    id: 'euro-blacksad-1',
    slug: 'blacksad-somewhere-within-the-shadows',
    title: 'Blacksad',
    subtitle: 'Somewhere Within the Shadows',
    issueNumber: 'Vol. 1',
    universe: 'European',
    publisher: 'Dargaud',
    countryOfOrigin: 'Spain / France',
    releaseYear: 2000,
    era: 'Modern Age',
    rating: 4.8,
    pages: 48,
    creators: { writer: 'Juan Díaz Canales', artist: 'Juanjo Guarnido' },
    tags: ['Noir', 'Detective', 'Watercolor', '1950s America'],
    synopsis:
      'In a 1950s America populated by anthropomorphic animals, feline private investigator John Blacksad investigates the murder of famous actress Natalia Wilford.',
    culturalImpact:
      'Celebrated globally for Juanjo Guarnido’s lush, hand-painted watercolor cinematography and classic hardboiled atmosphere.',
    readingOrderNote: 'First volume in the multi-Eisner-winning Blacksad series.',
    theme: { primaryHex: '#D97706', secondaryHex: '#1C1917', glowHex: '#F59E0B' },
    coverArt: { imageUrl: '/covers/blacksad-1.jpg', badgeText: 'WATERCOLOR NOIR', foilEffect: 'matte-ink' },
    previewPages: [
      { pageNumber: 1, caption: 'Rain-slicked streets and jazz in the shadows.', panelLayout: 'splash', accentHex: '#D97706' },
      { pageNumber: 2, caption: 'Every suspect wears a different mask.', panelLayout: 'grid-4', accentHex: '#78716C' },
    ],
  },

  // ================= INDIE / GLOBAL =================
  {
    id: 'indie-saga-1',
    slug: 'saga-1',
    title: 'Saga',
    subtitle: 'Chapter One',
    issueNumber: '#1',
    universe: 'Indie',
    publisher: 'Image Comics',
    countryOfOrigin: 'United States / Canada',
    releaseYear: 2012,
    era: 'Contemporary',
    rating: 4.9,
    pages: 44,
    creators: { writer: 'Brian K. Vaughan', artist: 'Fiona Staples' },
    tags: ['Space Opera', 'Romance', 'Fantasy', 'Creator-Owned'],
    synopsis:
      'Alana and Marko, soldiers from opposite sides of an endless galactic war, fall in love and have a child, then go on the run from both armies to keep their daughter alive.',
    culturalImpact:
      'A flagship of the creator-owned renaissance at Image, winning multiple Eisner and Hugo awards.',
    readingOrderNote: 'Read in order; collected starting with Saga Volume One (#1–#6).',
    theme: { primaryHex: '#F472B6', secondaryHex: '#0F766E', glowHex: '#F9A8D4' },
    coverArt: { imageUrl: '/covers/saga-1.jpg', badgeText: 'CREATOR-OWNED', foilEffect: 'glossy' },
    previewPages: [
      { pageNumber: 1, caption: 'A birth in the middle of an endless war.', panelLayout: 'splash', accentHex: '#F472B6' },
      { pageNumber: 2, caption: 'Wings and horns: a family neither side will allow.', panelLayout: 'dynamic-diagonal', accentHex: '#14B8A6' },
    ],
    heroFeatured: true,
  },
  {
    id: 'indie-twd-1',
    slug: 'the-walking-dead-1',
    title: 'The Walking Dead',
    subtitle: 'Days Gone Bye',
    issueNumber: '#1',
    universe: 'Indie',
    publisher: 'Image Comics',
    countryOfOrigin: 'United States',
    releaseYear: 2003,
    era: 'Modern Age',
    rating: 4.7,
    pages: 32,
    creators: { writer: 'Robert Kirkman', artist: 'Tony Moore' },
    tags: ['Horror', 'Survival', 'Post-Apocalyptic', 'Black & White'],
    synopsis:
      'Small-town deputy Rick Grimes wakes from a coma to find the world overrun by the dead, and sets out across Georgia searching for his wife and son.',
    culturalImpact:
      'Ran 193 issues and spawned one of television’s most-watched drama franchises.',
    readingOrderNote: 'Opens “Days Gone Bye” (#1–#6).',
    theme: { primaryHex: '#A3A3A3', secondaryHex: '#7F1D1D', glowHex: '#E5E5E5' },
    coverArt: { imageUrl: '/covers/twd-1.jpg', badgeText: 'BLACK & WHITE', foilEffect: 'matte-ink' },
    previewPages: [
      { pageNumber: 1, caption: 'An empty hospital corridor. A door marked DON’T OPEN, DEAD INSIDE.', panelLayout: 'grid-4', accentHex: '#A3A3A3' },
      { pageNumber: 2, caption: 'The highway into Atlanta, choked with the dead.', panelLayout: 'splash', accentHex: '#B91C1C' },
    ],
  },
  {
    id: 'indie-hellboy-1',
    slug: 'hellboy-seed-of-destruction-1',
    title: 'Hellboy',
    subtitle: 'Seed of Destruction',
    issueNumber: '#1',
    universe: 'Indie',
    publisher: 'Dark Horse Comics',
    countryOfOrigin: 'United States',
    releaseYear: 1994,
    era: 'Modern Age',
    rating: 4.8,
    pages: 32,
    creators: { writer: 'Mike Mignola & John Byrne', artist: 'Mike Mignola', colorist: 'Mark Chiarello' },
    tags: ['Occult', 'Pulp', 'Folklore', 'Paranormal'],
    synopsis:
      'Summoned to Earth as an infant demon in 1944 and raised by the B.P.R.D., Hellboy investigates his mentor’s death and confronts the sorcerer Rasputin who called him into this world.',
    culturalImpact:
      'Mignola’s monolithic shadows and graphic minimalism made it one of the most imitated art styles in modern comics.',
    readingOrderNote: 'Seed of Destruction #1–#4; the start of the Hellboy saga.',
    theme: { primaryHex: '#DC2626', secondaryHex: '#0C0A09', glowHex: '#F87171' },
    coverArt: { imageUrl: '/covers/hellboy-1.jpg', badgeText: 'DARK HORSE', foilEffect: 'matte-ink' },
    previewPages: [
      { pageNumber: 1, caption: 'East Bromwich, England. December 23rd, 1944.', panelLayout: 'splash', accentHex: '#DC2626' },
      { pageNumber: 2, caption: 'The Right Hand of Doom.', panelLayout: 'dynamic-diagonal', accentHex: '#57534E' },
    ],
  },
  {
    id: 'indie-sin-city',
    slug: 'sin-city-the-hard-goodbye',
    title: 'Sin City',
    subtitle: 'The Hard Goodbye',
    issueNumber: 'Vol. 1',
    universe: 'Indie',
    publisher: 'Dark Horse Comics',
    countryOfOrigin: 'United States',
    releaseYear: 1991,
    era: 'Modern Age',
    rating: 4.7,
    pages: 208,
    creators: { writer: 'Frank Miller', artist: 'Frank Miller' },
    tags: ['Noir', 'Crime', 'High Contrast', 'Black & White'],
    synopsis:
      'Hulking brawler Marv wakes beside the murdered Goldie, the one woman who was ever kind to him, and tears through Basin City’s corrupt elite to find her killer.',
    culturalImpact:
      'Its stark black-and-white chiaroscuro redefined noir in comics and was adapted almost panel-for-panel to film.',
    readingOrderNote: 'Serialized in Dark Horse Presents; first of the Sin City “yarns”.',
    theme: { primaryHex: '#F5F5F4', secondaryHex: '#DC2626', glowHex: '#FFFFFF' },
    coverArt: { imageUrl: '/covers/sin-city-1.jpg', badgeText: 'NOIR YARN', foilEffect: 'matte-ink' },
    previewPages: [
      { pageNumber: 1, caption: 'Rain on the rooftops of Basin City.', panelLayout: 'splash', accentHex: '#F5F5F4' },
      { pageNumber: 2, caption: 'Goldie. A red dress in a white world.', panelLayout: 'grid-4', accentHex: '#DC2626' },
    ],
  },
  {
    id: 'indie-bone-1',
    slug: 'bone-1',
    title: 'Bone',
    subtitle: 'Out from Boneville',
    issueNumber: '#1',
    universe: 'Indie',
    publisher: 'Cartoon Books',
    countryOfOrigin: 'United States',
    releaseYear: 1991,
    era: 'Modern Age',
    rating: 4.8,
    pages: 24,
    creators: { writer: 'Jeff Smith', artist: 'Jeff Smith' },
    tags: ['All-Ages', 'Fantasy', 'Humor', 'Self-Published'],
    synopsis:
      'Run out of Boneville, cousins Fone Bone, Phoney Bone and Smiley Bone are lost in a vast valley of dragons, rat creatures and a mysterious girl named Thorn.',
    culturalImpact:
      'A self-publishing triumph that won ten Eisner Awards and became a gateway comic for a generation of young readers.',
    readingOrderNote: 'Start of the 55-issue saga; collected in nine volumes.',
    theme: { primaryHex: '#FBBF24', secondaryHex: '#15803D', glowHex: '#FDE68A' },
    coverArt: { imageUrl: '/covers/bone-1.jpg', badgeText: 'SELF-PUBLISHED', foilEffect: 'vintage-paper' },
    previewPages: [
      { pageNumber: 1, caption: 'A map, a desert, and three very lost cousins.', panelLayout: 'grid-4', accentHex: '#FBBF24' },
      { pageNumber: 2, caption: 'Stupid, stupid rat creatures!', panelLayout: 'dynamic-diagonal', accentHex: '#15803D' },
    ],
  },
  {
    id: 'indie-maus-1',
    slug: 'maus-my-father-bleeds-history',
    title: 'Maus',
    subtitle: 'My Father Bleeds History',
    issueNumber: 'Vol. 1',
    universe: 'Indie',
    publisher: 'Pantheon Books',
    countryOfOrigin: 'United States',
    releaseYear: 1986,
    era: 'Modern Age',
    rating: 5.0,
    pages: 160,
    creators: { writer: 'Art Spiegelman', artist: 'Art Spiegelman' },
    tags: ['Memoir', 'History', 'Holocaust', 'Literary'],
    synopsis:
      'Art Spiegelman interviews his father Vladek about surviving the Holocaust in Poland, depicting Jews as mice and Nazis as cats, while wrestling with their strained present-day relationship.',
    culturalImpact:
      'The first graphic novel to win a Pulitzer Prize (Special Award, 1992), proving comics could carry the weight of history.',
    readingOrderNote: 'Serialized in RAW from 1980; continues in Maus II: And Here My Troubles Began.',
    theme: { primaryHex: '#D6D3D1', secondaryHex: '#991B1B', glowHex: '#F5F5F4' },
    coverArt: { imageUrl: '/covers/maus-1.jpg', badgeText: 'PULITZER PRIZE', foilEffect: 'vintage-paper' },
    previewPages: [
      { pageNumber: 1, caption: 'Rego Park, N.Y., 1958.', panelLayout: 'grid-4', accentHex: '#D6D3D1' },
      { pageNumber: 2, caption: 'Poland, 1935. A story told at the kitchen table.', panelLayout: 'splash', accentHex: '#991B1B' },
    ],
  },
];

/** Universe-level theming. Drives CSS variables, 3D ambient light colour and filter pills. */
// Real published cover art (Open Library / AniList), regenerated by `npm run catalog`.
for (const c of GLOBAL_COMICS) {
  const url = (COVER_OVERRIDES as Record<string, string>)[c.id];
  if (url) c.coverArt.imageUrl = url;
}

export const UNIVERSE_THEMES: Record<UniverseFilter, UniverseTheme> = {
  All: {
    label: 'Global Vault',
    shortLabel: 'All',
    accentHex: '#F43F5E',
    accentSoftHex: '#7C3AED',
    description: 'Every universe, era and artistic tradition in one 3D archive.',
  },
  Marvel: {
    label: 'Marvel Universe',
    shortLabel: 'Marvel',
    accentHex: '#E23636',
    accentSoftHex: '#F59E0B',
    description: 'Earth-616 heroes, cosmic sagas and Silver Age milestones.',
  },
  DC: {
    label: 'DC Multiverse',
    shortLabel: 'DC',
    accentHex: '#2563EB',
    accentSoftHex: '#38BDF8',
    description: 'Mythic icons, Gotham noir and Vertigo literary classics.',
  },
  Manga: {
    label: 'Japanese Manga',
    shortLabel: 'Manga',
    accentHex: '#F97316',
    accentSoftHex: '#EF4444',
    description: 'Iconic shōnen epics, cyberpunk pioneers and seinen masterpieces.',
  },
  European: {
    label: 'European BD',
    shortLabel: 'Euro BD',
    accentHex: '#06B6D4',
    accentSoftHex: '#EC4899',
    description: 'Franco-Belgian ligne claire, visionary sci-fi and painted noir.',
  },
  Indie: {
    label: 'Indie & Global',
    shortLabel: 'Indie',
    accentHex: '#EAB308',
    accentSoftHex: '#F472B6',
    description: 'Creator-owned revolutions from Image, Dark Horse and the self-publishers.',
  },
};

export const UNIVERSE_FILTERS: UniverseFilter[] = ['All', 'Marvel', 'DC', 'Manga', 'European', 'Indie'];

// ---------- Query helpers ----------

export const getComicBySlug = (slug: string): ComicIssue | undefined =>
  GLOBAL_COMICS.find((c) => c.slug === slug);

export const getComicById = (id: string): ComicIssue | undefined => GLOBAL_COMICS.find((c) => c.id === id);

export const filterByUniverse = (universe: UniverseFilter, comics: ComicIssue[] = GLOBAL_COMICS): ComicIssue[] =>
  universe === 'All' ? comics : comics.filter((c) => c.universe === universe);

/** Accent-insensitive search across title, subtitle, creators, publisher and tags. */
export const searchComics = (query: string, comics: ComicIssue[] = GLOBAL_COMICS): ComicIssue[] => {
  const q = normalize(query.trim());
  if (!q) return comics;
  return comics.filter((c) =>
    normalize(
      [
        c.title,
        c.subtitle,
        c.issueNumber,
        c.publisher,
        c.countryOfOrigin,
        c.era,
        String(c.releaseYear),
        c.creators.writer,
        c.creators.artist,
        c.creators.colorist ?? '',
        ...c.tags,
      ].join(' '),
    ).includes(q),
  );
};

export const getHeroComics = (): ComicIssue[] => GLOBAL_COMICS.filter((c) => c.heroFeatured);

export const countByUniverse = (): Record<UniverseFilter, number> => {
  const counts = { All: GLOBAL_COMICS.length } as Record<UniverseFilter, number>;
  for (const u of UNIVERSE_FILTERS) if (u !== 'All') counts[u] = 0;
  for (const c of GLOBAL_COMICS) counts[c.universe as ComicUniverse] += 1;
  return counts;
};

function normalize(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}
