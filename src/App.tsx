/**
 * Comic Mania app shell.
 *
 *   Navbar (filters, search, pull list)
 *   HeroSection      scroll-driven 3D flight (Step 3)
 *   Vault            3D comic carousel (Step 4) or DOM grid fallback
 *   LibrarySection   catalogue + live APIs + full public-domain issues
 *   LoreTimeline     parallax editorial timeline
 *   Drawer / Reader / Pull List overlays (Step 5)
 */
import { lazy, Suspense, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SmoothScrollProvider } from '@/components/layout/SmoothScrollProvider';
import { Navbar } from '@/components/ui/Navbar';
import { HeroSection } from '@/components/ui/HeroSection';
import { ComicDetailDrawer } from '@/components/ui/ComicDetailDrawer';
import { PageFlipReader } from '@/components/ui/PageFlipReader';
import { PullListDrawer } from '@/components/ui/PullListDrawer';
import { LoreTimeline } from '@/components/ui/LoreTimeline';
import { ComicGridFallback } from '@/components/ui/ComicGridFallback';
import { LibrarySection } from '@/components/library/LibrarySection';
import { LibraryDrawer } from '@/components/library/LibraryDrawer';
import { IssueReader } from '@/components/library/IssueReader';
import { BookReader } from '@/components/library/BookReader';
import { useUniverseTheme, useUniverseThemeSync } from '@/hooks/useUniverseTheme';
import { canRun3D, usePerformanceTier } from '@/hooks/usePerformanceTier';
import { useFontsReady } from '@/hooks/useFontsReady';
import { countByUniverse } from '@/data/comics';
import { MOTION } from '@/styles/tokens';

const ComicVault3D = lazy(() => import('@/components/canvas/ComicVault3D'));
const COUNTS = countByUniverse();

export default function App() {
  useUniverseThemeSync();
  const tier = usePerformanceTier();
  const enable3D = useMemo(canRun3D, []);
  const fontsReady = useFontsReady();
  const { universe, theme } = useUniverseTheme();

  return (
    <SmoothScrollProvider>
      <div id="top" />
      <div className="cm-ambient" aria-hidden />
      <div className="cm-grain" aria-hidden />
      <div className="cm-vignette" aria-hidden />

      <Navbar />

      <main>
        {/* Canvas textures are drawn from web fonts, so wait for them before mounting WebGL. */}
        {fontsReady || !enable3D ? <HeroSection tier={tier} enable3D={enable3D} /> : <div className="h-svh" />}

        <section id="vault" aria-labelledby="vault-title" className="relative scroll-mt-0 pt-[calc(var(--cm-nav-h)+3.5rem)] lg:pt-[calc(var(--cm-nav-h)+1rem)]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-4 px-4 sm:px-6">
            <div>
              <p className="font-mono text-xs tracking-[0.35em] text-accent uppercase">
                {theme.label} · {COUNTS[universe]} issues
              </p>
              <h2 id="vault-title" className="mt-2 font-comic text-5xl leading-[0.9] text-paper text-ink-stroke sm:text-7xl">
                The <span className="text-accent">Vault</span>
              </h2>
            </div>
            <AnimatePresence mode="wait">
              <motion.p
                key={universe}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: MOTION.duration.ui, ease: MOTION.ease.outExpo }}
                className="max-w-sm text-paper/70 sm:text-right"
              >
                {theme.description}
              </motion.p>
            </AnimatePresence>
          </div>

          {enable3D && fontsReady ? (
            <Suspense fallback={<div className="h-[min(86svh,860px)]" />}>
              <ComicVault3D tier={tier} className="mt-4 h-[min(86svh,860px)] min-h-[520px] w-full outline-none" />
            </Suspense>
          ) : (
            <div className="mt-10">
              <ComicGridFallback fontsReady={fontsReady} />
            </div>
          )}
        </section>

        <LibrarySection />

        <LoreTimeline fontsReady={fontsReady} />
      </main>

      <footer className="border-t border-white/10 py-10 text-center text-sm text-paper/50">
        <p className="font-comic text-2xl text-paper">
          Comic<span className="text-accent">Mania</span>
        </p>
        <p className="mt-2">Built with React Three Fiber, GSAP and Lenis. Comic titles and cover art belong to their respective owners.</p>
        <p className="mt-1">Catalogue data: AniList, MyAnimeList (Jikan), Open Library. Public-domain scans: Internet Archive.</p>
      </footer>

      <ComicDetailDrawer />
      <PageFlipReader />
      <PullListDrawer />
      <LibraryDrawer />
      <IssueReader />
      <BookReader />
    </SmoothScrollProvider>
  );
}
