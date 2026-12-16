<div align="center">

# COMIC MANIA

### A 3D global comic discovery vault

**Fly through a WebGL multiverse, browse Marvel, DC, manga, manhwa, European bande dessinée and indie comics in an interactive 3D archive, and read 4,315 complete comics, manga volumes and novels right in the browser.**

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-R3F_9-000000?style=for-the-badge&logo=threedotjs&logoColor=white)](https://r3f.docs.pmnd.rs/)
[![GSAP](https://img.shields.io/badge/GSAP-ScrollTrigger-88CE02?style=for-the-badge&logo=greensock&logoColor=black)](https://gsap.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)

### [🚀 Live demo: comic-mania.vercel.app](https://comic-mania.vercel.app)

[Animations](#animations) · [Library](#the-library) · [Features](#features) · [Architecture](#architecture) · [Getting started](#getting-started)

<img src="docs/hero-flight.gif" alt="Scroll-driven superhero flight through a halftone comic city" width="860" />

</div>

---

## Overview

Comic Mania turns a flat comic catalogue into a tactile, cinematic 3D experience. A scroll-driven camera flies like a superhero along a spline through a halftone skyline of floating comic panels, then lands in a spatial vault where every issue is a physical slab you can drag, tilt, focus and open.

Below the vault sits **the Library**: a searchable catalogue with real cover art that streams from public APIs (MyAnimeList, AniList, Open Library) for well over 100,000 browsable titles, plus **4,315 titles you can read in full in the app**: 1,415 public-domain Golden Age comic issues, 88 volumes and chapters of free-licensed manga and webcomics, and 2,812 classic novels (74,724 comic pages in total). Everything is read inside the site; copyrighted titles get an info page with synopsis and details, with official links only as an optional extra.

It is built as a portfolio piece: strongly typed data, a CSS-variable theme engine shared by the DOM and WebGL, performance tiers for low-end devices, and a legal-first content policy (metadata and official links for licensed work, full pages only for public-domain comics).

## The Library

| | What you get | Source |
| :-- | :-- | :-- |
| 📚 | **Golden Age comics**: 34 series, 1,415 complete issues (including Quality Comics heroes now owned by DC: Plastic Man, Blackhawk, Doll Man, Kid Eternity), readable in-app (single page, two-page spread or vertical scroll, zoom 100–300 %, drag to pan, swipe, keyboard, saved progress, next issue) | Public-domain scans streamed from the [Internet Archive](https://archive.org) |
| 🎌 | **Free manga and webcomics**: *Give My Regards to Black Jack* (13 volumes, released for free reuse by Shuho Sato), *Pepper&Carrot* (39 episodes, CC BY), *Twokinds* (34 chapters, CC BY-NC-SA), *Diesel Sweeties* (CC BY-NC) | [Internet Archive](https://archive.org), [peppercarrot.com](https://www.peppercarrot.com) |
| 📖 | **2,812 classic novels** in a book reader with chapters, contents, font size, dark / sepia / light themes and saved place: *Frankenstein*, *Dracula*, *Sherlock Holmes*, *Pride and Prejudice*, *Moby Dick*, Verne, Wells, Dickens, Twain… | [Project Gutenberg](https://www.gutenberg.org), served through a cached Vercel function |
| 🍥 | **Manga, manhwa and manhua**: 450 bundled titles with covers, scores, genres and synopses, then endless live browsing and search | [AniList](https://anilist.co), [MyAnimeList](https://myanimelist.net) via [Jikan](https://jikan.moe) |
| 🦸 | **Marvel, DC, European and indie** graphic novels with covers, creators and descriptions, plus endless live browsing | [Open Library](https://openlibrary.org) |
| 🔗 | **Where to read**: every licensed title links to official readers (MANGA Plus, VIZ, WEBTOON, Marvel Unlimited, DC Universe Infinite, Libby, Hoopla) | Publisher sites |

Golden Age series included: Daredevil Comics, Silver Streak Comics, Boy Comics, Crime Does Not Pay, Crime and Punishment, Cat-Man Comics, Amazing-Man Comics, Hit Comics, Crack Comics, Smash Comics, Police Comics, Plastic Man, Feature Comics, Doll Man, National Comics, Military Comics, Modern Comics, Blackhawk, Kid Eternity, Blue Bolt, Target Comics, Black Terror, Web of Evil, Shocking Mystery Cases, Startling Terror Tales, Dark Mysteries, Mister Mystery, Web of Mystery, Journey into Fear, Tales of Horror, Captain Science and Atomic War!

The snapshot is rebuilt with `npm run catalog` (`scripts/fetch-catalog.mjs`, `fetch-public-domain.py`, `fetch-open-comics.py`, `fetch-books.py`). Deep links: `/#library` and `/#read/<series>` (for example `/#read/daredevil-comics`).

## Animations

### 🎢 1. Superhero flight (scroll-driven 3D camera)

<img src="docs/hero-flight.gif" alt="Hero flight" width="860" />

Scrolling drives a camera along a `CatmullRomCurve3` rail through a procedurally built halftone city.

- **Banking:** the camera rolls into every turn. Roll comes from the cross product of the curve tangent now and slightly ahead, so sharper turns lean harder.
- **Speed feel:** a fast scroll widens the FOV, adds chromatic aberration and screen shake, stretches the camera-locked speed-lines and pops a **WHOOSH!** SFX.
- **Pointer parallax:** the camera drifts toward the mouse in its own right/up axes.
- **Kinetic chapters:** five story beats (Marvel/DC, manga, European BD, indie, portal) fade, skew and drift in sync with progress. No React re-renders; styles are written on the GSAP ticker.
- **Portal hand-off:** the rail ends in a ring tunnel and a white-out that fades to ink just as the vault scrolls in.

### 🪐 2. The 3D Vault (carousel, filters, focus)

<img src="docs/vault.gif" alt="3D vault: drag spin, universe filter, focus" width="860" />

- **Drag inertia + snap:** drag or swipe to spin the ring. Momentum decays, then it snaps to the nearest slab. After 5 s idle it drifts on its own.
- **Hover tilt physics:** each acrylic slab tilts toward the pointer, lifts and glows in the issue’s colour, which also tints the whole scene.
- **Focus transition:** clicking a slab rotates it to the front, spins it a full turn, dollies the camera in and offsets it so the slab sits beside the glass detail drawer.
- **Universe re-flow:** switching `All / Marvel / DC / Manga / Euro BD / Indie` sweeps the ring, fades filtered-out slabs down and away, and cross-fades lights, fog, halo and every CSS accent token.

<img src="docs/vault-focus.jpg" alt="Focused issue with detail drawer" width="860" />

### 📖 3. Full-issue reader

<img src="docs/reader.gif" alt="Reading a public-domain Golden Age comic page by page, with zoom" width="860" />

Real, complete public-domain comics: every page of every issue, streamed from the Internet Archive. Single pages, two-page spreads or vertical scroll; zoom to 300% with buttons, `+`/`−`, Ctrl+scroll or double-click, drag to pan, swipe on mobile, and your place is saved per issue. Copyrighted titles in the vault never show invented pages: their drawer links straight to the official and library readers.

### 🗞️ 4. Parallax lore timeline

<img src="docs/timeline.jpg" alt="Parallax timeline" width="860" />

Every issue sorted by year with layered GSAP `scrub` parallax: giant year numerals, halftone plates and cards move at different speeds. “Open in vault” flies back up and focuses the issue.

<p align="center"><img src="docs/mobile.jpg" alt="Mobile bottom sheet" width="300" /></p>

---

## Features

| | Feature | Details |
| :-- | :-- | :-- |
| 🎢 | **Scroll-linked 3D flight** | A `CatmullRomCurve3` camera rail driven by Lenis + GSAP `ScrollTrigger`. The camera banks into turns (roll from curve curvature), dives and weaves past floating covers, speed-lines and halftone particles. |
| 🪐 | **Spatial comic vault** | Curved cylindrical carousel of 3D slabs with drag inertia, pointer-tilt physics, specular foil highlights and a camera dolly that focuses the selected issue. |
| 🎨 | **Universe theming** | `All`, `Marvel`, `DC`, `Manga`, `Euro BD`, `Indie` re-tint CSS tokens, ambient lights, fog and bloom together in about 700 ms. Hovering an issue lends its own glow to the scene. |
| 🔗 | **Detail drawer** | Glassmorphic drawer with creators, cultural impact, reading order and links to official readers (Marvel Unlimited, DC Universe Infinite, MANGA Plus, Libby and more). |
| 📚 | **The Library** | Tabs for Read free, Everything, Manga, Manhwa, Marvel, DC, European and Indie; genre filter, four sort orders, infinite scroll and live API search. |
| 📰 | **Full-issue reader** | Complete comics and manga with page prefetching, spreads, vertical scroll, zoom in/out (buttons, `+`/`−`, Ctrl+scroll, double-click, drag to pan), swipe and per-issue progress. |
| 📖 | **Book reader** | Novels split into chapters with a contents panel, adjustable text size, three reading themes and saved place. |
| 🔖 | **My Pull List** | Bookmarks for vault issues and Library titles, persisted to `localStorage`, with read/unread state. |
| 🔎 | **Instant search** | Accent-insensitive search over titles, creators, publishers, years and tags (`moebius` finds *Mœbius*). |
| 🖼️ | **Real covers** | Published covers hotlinked from Open Library and AniList on the 3D slabs and in the DOM, with a seeded procedural halftone cover as fallback. |
| ⚡ | **Performance tiers** | Detects WebGL2, cores, memory and reduced-motion to pick DPR, particle counts and post-processing. `PerformanceMonitor` lowers resolution on frame drops, off-screen canvases stop rendering, and three.js is lazy-loaded. |

## Tech stack

| Layer | Technology |
| :-- | :-- |
| Framework | React 19, TypeScript 5.9, Vite 8 |
| 3D / WebGL | Three.js r187, `@react-three/fiber` 9, `@react-three/drei` 10, `@react-three/postprocessing` 3 |
| Motion and scroll | GSAP 3 (`ScrollTrigger`), Framer Motion, Lenis |
| Styling | Tailwind CSS 4 (CSS-first `@theme` tokens), custom halftone / grain / glass utilities |
| State | Zustand (universe theme, pull list with `persist`) |
| Icons | lucide-react |

## Architecture

```text
User scroll / pointer
   │
   ├─► Lenis inertia ─► GSAP ticker + ScrollTrigger ─► progress (0..1) ─► Spline camera rig (hero flight)
   │
   └─► R3F raycaster / drag ─► carousel angle + inertia ─► focus camera tween ─► detail drawer + reader

Zustand stores
   ├─ useUniverseStore  ─► <html data-universe> + --cm-* CSS vars ─► Tailwind utilities
   │                     └► R3F lights / fog / bloom read the same store
   └─ usePullList       ─► localStorage ("comic-mania:pull-list")
```

### Project structure

```text
comic-mania/
├── api/                             # Vercel functions: book.js (novel text), img.js (cover proxy)
├── scripts/                         # npm run catalog: snapshot builders
├── public/
│   ├── covers/                      # Optional cover images (procedural fallback if missing)
│   ├── textures/                    # Optional paper / halftone / HDRI textures
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── canvas/                  # React Three Fiber (WebGL)
│   │   │   ├── SceneContainer.tsx       # Canvas, adaptive DPR, Bloom/Aberration/Noise/Vignette, off-screen pause
│   │   │   ├── HeroFlightCanvas.tsx     # Spline flight: banking camera, skyline, floating covers, portal
│   │   │   ├── MultiverseParticles.tsx  # Speed-lines + halftone ink motes
│   │   │   ├── ComicVault3D.tsx         # Cylindrical carousel, drag inertia, snap, focus camera
│   │   │   └── ComicSlabMesh.tsx        # Acrylic slab, foil materials, hover tilt, selection spin
│   │   ├── ui/
│   │   │   ├── Navbar.tsx               # Filter pills, ⌘K search, Pull List counter
│   │   │   ├── HeroSection.tsx          # Scroll track + ScrollTrigger + static fallback
│   │   │   ├── HeroOverlay.tsx          # Scroll-synced kinetic typography + SFX
│   │   │   ├── ComicDetailDrawer.tsx    # Glass drawer / mobile bottom sheet
│   │   │   ├── PullListDrawer.tsx       # Bookmarked reading queue
│   │   │   ├── LoreTimeline.tsx         # Parallax editorial timeline
│   │   │   └── ComicGridFallback.tsx    # DOM vault for no-WebGL / reduced motion
│   │   ├── library/
│   │   │   ├── LibrarySection.tsx       # Tabs, search, genre/sort, infinite grid, legal reading links
│   │   │   ├── useLibraryFeed.ts        # Bundled snapshot first, then live API pages
│   │   │   ├── LibraryDrawer.tsx        # Title details, official links, issue list with progress
│   │   │   ├── IssueReader.tsx          # Comic / manga reader (page / spread / scroll, zoom, pan)
│   │   │   ├── BookReader.tsx           # Novel reader (chapters, contents, themes, font size)
│   │   │   └── Cover.tsx                # Lazy cover with typographic fallback
│   │   └── layout/
│   │       └── SmoothScrollProvider.tsx # Lenis + GSAP ticker + ScrollTrigger sync
│   ├── data/
│   │   ├── comics.ts                # 22 curated issues, universe themes, query helpers
│   │   ├── catalog.json             # 554-title snapshot (AniList + Open Library)
│   │   ├── publicDomain.json        # 1,415 readable Golden Age issues (Internet Archive)
│   │   ├── openComics.json          # Free-licensed manga and webcomics
│   │   ├── books.json               # 2,812 public-domain novels (Project Gutenberg)
│   │   └── coverOverrides.json      # Real covers for the curated vault issues
│   ├── hooks/
│   │   ├── usePullList.ts           # Persistent bookmarks (zustand/persist)
│   │   ├── useUniverseTheme.ts      # Universe store + CSS variable sync
│   │   ├── useVaultStore.ts         # Selection, reader and search state
│   │   ├── useVisibleComics.ts      # Filter + search selector
│   │   └── usePerformanceTier.ts    # high / medium / low tier, WebGL2 + reduced-motion checks
│   ├── services/
│   │   ├── library.ts               # AniList, Jikan, Open Library and archive.org adapters
│   │   └── comicDataSource.ts       # Mock source + optional ComicVine adapter
│   ├── styles/
│   │   └── tokens.ts                # JS mirror of CSS tokens for WebGL + motion
│   ├── types/
│   │   └── comic.ts                 # Domain types
│   ├── utils/
│   │   ├── proceduralCover.ts       # Seeded halftone canvas cover generator
│   │   ├── textures.ts              # Cached THREE textures (covers, labels, windows, glow)
│   │   └── heroProgress.ts          # Shared scroll state read every frame
│   ├── App.tsx
│   ├── main.tsx
│   ├── index.css                    # Tailwind v4 @theme tokens, halftone/grain/glass utilities
│   └── vite-env.d.ts
├── index.html
├── package.json
├── tsconfig.json / tsconfig.app.json / tsconfig.node.json
└── vite.config.ts
```

> Tailwind CSS 4 is configured in CSS (`@theme` in `src/index.css`) via the `@tailwindcss/vite` plugin, so there is no `tailwind.config.ts`.

## Dataset

`src/data/catalog.json` (554 titles), `src/data/publicDomain.json` (1,415 issues), `src/data/openComics.json` (88 parts), `src/data/books.json` (2,812 novels) and `src/data/coverOverrides.json` are generated snapshots. `src/data/comics.ts` ships the 22 landmark issues in the 3D vault:

| Universe | Issues |
| :-- | :-- |
| Marvel | Amazing Spider-Man #33, Uncanny X-Men #137, Infinity Gauntlet #1, Secret Wars (2015) #1 |
| DC | The Dark Knight Returns #1, Watchmen #1, All-Star Superman #1, The Sandman #8 |
| Manga | Akira, One Piece, Berserk, Monster (Vol. 1 each) |
| European BD | Tintin: The Blue Lotus, Asterix the Gaul, The Incal, Blacksad |
| Indie / Global | Saga #1, The Walking Dead #1, Hellboy: Seed of Destruction #1, Sin City: The Hard Goodbye, Bone #1, Maus |

Each record carries creators, era, rating, synopsis, cultural impact, reading-order note, a three-colour theme (`primaryHex`, `secondaryHex`, `glowHex`), cover finish (`holographic`, `matte-ink`, `glossy`, `vintage-paper`) and preview page layouts.

## Getting started

Requires Node.js 20.19+ (or 22.12+).

```bash
git clone https://github.com/Vedantsg23/comic-mania.git
cd comic-mania
npm install
npm run dev        # http://localhost:5173
```

| Script | Purpose |
| :-- | :-- |
| `npm run dev` | Vite dev server with HMR |
| `npm run build` | Type-check (`tsc -b`) and production build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Type-check only |
| `npm run catalog` | Refresh the Library snapshot from AniList, Open Library and the Internet Archive |

### Live data

No API keys are needed. The Library calls AniList, Jikan and Open Library from the browser (all CORS-enabled) and streams comic pages from archive.org. Two small Vercel functions live in `api/`: `book.js` (Gutenberg text, CDN-cached) and `img.js` (a CORS image proxy so the 3D covers can use real artwork); `vite dev` and `vite preview` serve them locally too. Set `VITE_USE_COVER_IMAGES=false` to force procedural covers on the 3D slabs.

## Performance and accessibility

- Device tier (`high` / `medium` / `low`) picks DPR, particle counts and whether post-processing runs; `data-perf="low"` also drops backdrop blur and film grain.
- `prefers-reduced-motion` disables Lenis smoothing and CSS animation; the hero flight becomes a static composition.
- three.js and post-processing ship in lazily loaded chunks; each canvas pauses its frame loop when scrolled off-screen.
- Interactive elements are real buttons with labels, visible focus rings and `aria-pressed` filter state.

## Controls

| Where | Input | Action |
| :-- | :-- | :-- |
| Hero | Scroll / swipe | Fly the camera along the rail |
| Hero | Mouse | Parallax look-around |
| Vault | Drag / swipe / shift-wheel | Spin the ring |
| Vault | ← → / Enter / Esc | Browse, open, close |
| Anywhere | ⌘K / Ctrl+K | Focus search |
| Reader | ← → / + − / Esc | Turn pages, zoom, close |

## Deployment

Live at **https://comic-mania.vercel.app**, deployed on Vercel from `main` (Vite preset: `npm run build`, output `dist/`). Every push to `main` redeploys.

## Roadmap

- [x] Project structure, dataset, theme tokens and procedural covers
- [x] Scroll-driven hero flight with banking, speed effects and fallbacks
- [x] 3D vault with drag inertia, hover tilt, focus camera and universe filtering
- [x] Detail drawer with official reader links, Pull List and parallax timeline
- [x] Real cover art (Open Library / AniList)
- [x] Library with live catalogue APIs and 4,315 titles readable in full
- [ ] Shareable deep links (`/issue/:slug`)

## Credits and disclaimer

Comic titles, characters and publisher names belong to their respective owners and are referenced here for educational and portfolio purposes only. This project is not affiliated with or endorsed by Marvel, DC, Kodansha, Shueisha, Hakusensha, Shogakukan, Casterman, Dargaud, Les Humanoïdes Associés, Image, Dark Horse, Pantheon or Cartoon Books. Cover art is hotlinked from Open Library, AniList and MyAnimeList and is not stored in this repository. Full pages are shown only for public-domain comics hosted by the Internet Archive, Creative Commons or freely licensed webcomics (Pepper&Carrot, Black Jack ni Yoroshiku, Twokinds, Diesel Sweeties) and public-domain novels from Project Gutenberg; licensed titles link to official readers.

## License

MIT
