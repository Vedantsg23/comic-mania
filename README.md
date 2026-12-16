<div align="center">

# COMIC MANIA

### A 3D global comic discovery vault

**Fly through a WebGL multiverse, then browse Marvel, DC, Japanese manga, European bande dessinée and indie comics in an interactive 3D archive.**

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-R3F_9-000000?style=for-the-badge&logo=threedotjs&logoColor=white)](https://r3f.docs.pmnd.rs/)
[![GSAP](https://img.shields.io/badge/GSAP-ScrollTrigger-88CE02?style=for-the-badge&logo=greensock&logoColor=black)](https://gsap.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)

### [🚀 Live demo: comic-mania.vercel.app](https://comic-mania.vercel.app)

[Animations](#animations) · [Features](#features) · [Architecture](#architecture) · [Getting started](#getting-started)

<img src="docs/hero-flight.gif" alt="Scroll-driven superhero flight through a halftone comic city" width="860" />

</div>

---

## Overview

Comic Mania turns a flat comic catalogue into a tactile, cinematic 3D experience. A scroll-driven camera flies like a superhero along a spline through a halftone skyline of floating comic panels, then lands in a spatial vault where every issue is a physical slab you can drag, tilt, focus and open.

It is built as a portfolio piece: strongly typed data, a CSS-variable theme engine shared by the DOM and WebGL, performance tiers for low-end devices, and no external assets required to run.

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

### 📖 3. Page-flip reader

<img src="docs/page-flip.gif" alt="3D page-turn reader" width="860" />

Two-sided CSS 3D leaves hinge on the spine (`preserve-3d` + back-face culling), lift slightly mid-turn and cast a moving shadow. Spreads on desktop, single pages with swipe on mobile, zoom to 250% with drag-to-pan, and keyboard control (← → + −).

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
| 📖 | **Page-flip reader** | Glassmorphic detail drawer with creators, cultural impact and reading order, plus a 3D page-turn preview with zoom. |
| 🔖 | **My Pull List** | Bookmarks persisted to `localStorage`, with read/unread state. |
| 🔎 | **Instant search** | Accent-insensitive search over titles, creators, publishers, years and tags (`moebius` finds *Mœbius*). |
| 🖼️ | **Procedural covers** | A seeded `<canvas>` generator draws halftone covers (masthead, burst badge, foil finish) so the app runs with zero image assets. |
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
comic-mania-3d/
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
│   │   │   ├── PageFlipReader.tsx       # 3D page-turn preview with zoom
│   │   │   ├── PullListDrawer.tsx       # Bookmarked reading queue
│   │   │   ├── LoreTimeline.tsx         # Parallax editorial timeline
│   │   │   └── ComicGridFallback.tsx    # DOM vault for no-WebGL / reduced motion
│   │   └── layout/
│   │       └── SmoothScrollProvider.tsx # Lenis + GSAP ticker + ScrollTrigger sync
│   ├── data/
│   │   └── comics.ts                # 22 curated issues, universe themes, query helpers
│   ├── hooks/
│   │   ├── usePullList.ts           # Persistent bookmarks (zustand/persist)
│   │   ├── useUniverseTheme.ts      # Universe store + CSS variable sync
│   │   ├── useVaultStore.ts         # Selection, reader and search state
│   │   ├── useVisibleComics.ts      # Filter + search selector
│   │   └── usePerformanceTier.ts    # high / medium / low tier, WebGL2 + reduced-motion checks
│   ├── services/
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

`src/data/comics.ts` ships 22 landmark issues:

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
git clone https://github.com/<your-username>/comic-mania-3d.git
cd comic-mania-3d
npm install
npm run dev        # http://localhost:5173
```

| Script | Purpose |
| :-- | :-- |
| `npm run dev` | Vite dev server with HMR |
| `npm run build` | Type-check (`tsc -b`) and production build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Type-check only |

### Optional: live data

The app runs entirely on the bundled dataset. To pull cover art from ComicVine, copy `.env.example` to `.env.local`, set `VITE_DATA_SOURCE=comicvine` and point `VITE_COMICVINE_PROXY_URL` at a small serverless proxy that adds your API key (ComicVine does not allow browser CORS).

### Cover images

Drop images into `public/covers/` using the filenames in `comics.ts` (for example `asm-33.jpg`). Anything missing falls back to a procedural cover. Only commit artwork you have the rights to use.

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
- [x] Detail drawer, page-flip reader, Pull List and parallax timeline
- [ ] Real cover art via the ComicVine proxy adapter
- [ ] Shareable deep links (`/issue/:slug`)

## Credits and disclaimer

Comic titles, characters and publisher names belong to their respective owners and are referenced here for educational and portfolio purposes only. This project is not affiliated with or endorsed by Marvel, DC, Kodansha, Shueisha, Hakusensha, Shogakukan, Casterman, Dargaud, Les Humanoïdes Associés, Image, Dark Horse, Pantheon or Cartoon Books. No copyrighted cover art is included.

## License

MIT
