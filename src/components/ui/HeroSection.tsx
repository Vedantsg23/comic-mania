import { lazy, Suspense, useEffect, useRef } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { HeroOverlay } from './HeroOverlay';
import { heroProgress } from '@/utils/heroProgress';
import type { PerfTier } from '@/hooks/usePerformanceTier';
import { useUniverseTheme } from '@/hooks/useUniverseTheme';

const HeroFlightCanvas = lazy(() => import('@/components/canvas/HeroFlightCanvas'));

/**
 * Tall scroll track (the "rollercoaster") with a sticky full-viewport stage.
 * ScrollTrigger maps the track to heroProgress.target; the camera rig damps toward it.
 */
export function HeroSection({ tier, enable3D }: { tier: PerfTier; enable3D: boolean }) {
  const trackRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!enable3D || !trackRef.current) return;
    const st = ScrollTrigger.create({
      trigger: trackRef.current,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        heroProgress.target = self.progress;
      },
    });
    heroProgress.target = st.progress;
    return () => st.kill();
  }, [enable3D]);

  if (!enable3D) return <StaticHero />;

  return (
    <section ref={trackRef} id="flight" aria-label="Hero flight" className="relative h-[700svh]">
      <div className="sticky top-0 h-svh w-full overflow-hidden">
        <Suspense fallback={<div className="absolute inset-0 bg-ink-900" />}>
          <HeroFlightCanvas tier={tier} className="absolute inset-0" />
        </Suspense>
        <div className="halftone pointer-events-none absolute inset-0" aria-hidden />
        <HeroOverlay />
      </div>
    </section>
  );
}

/** Reduced-motion / no-WebGL fallback: a static editorial hero. */
function StaticHero() {
  const { theme } = useUniverseTheme();
  return (
    <section className="relative mx-auto mt-[calc(var(--cm-nav-h)+2rem)] max-w-7xl px-4 sm:px-6">
      <div className="relative overflow-hidden rounded-xl panel-frame p-8 sm:p-14">
        <div className="halftone-accent pointer-events-none absolute inset-0 opacity-60" aria-hidden />
        <div className="speedlines pointer-events-none absolute inset-0 opacity-30" aria-hidden />
        <p className="relative font-mono text-xs tracking-[0.3em] text-accent uppercase">Global comic discovery vault</p>
        <h1 className="relative mt-3 font-comic text-6xl leading-[0.9] text-paper text-ink-stroke sm:text-8xl">
          Every universe.
          <br />
          <span className="text-accent">One vault.</span>
        </h1>
        <p className="relative mt-5 max-w-xl text-lg text-paper-dim">{theme.description}</p>
        <a href="#vault" className="relative mt-8 inline-block rounded-full bg-accent px-6 py-3 font-heading font-bold text-black">
          Browse the vault
        </a>
      </div>
    </section>
  );
}
