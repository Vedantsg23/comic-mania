/**
 * Atmospheric editorial section: a timeline of the multiverse with layered parallax.
 * Giant year numerals, halftone plates and the issue cards drift at different speeds
 * (GSAP ScrollTrigger scrub), giving the page print-like depth below the 3D vault.
 */
import { useLayoutEffect, useMemo, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { GLOBAL_COMICS, UNIVERSE_THEMES } from '@/data/comics';
import { useVaultStore } from '@/hooks/useVaultStore';
import { useUniverseStore } from '@/hooks/useUniverseTheme';
import { useLenis } from '@/components/layout/SmoothScrollProvider';
import { getProceduralCoverUrl } from '@/utils/proceduralCover';
import type { ComicIssue } from '@/types/comic';

gsap.registerPlugin(ScrollTrigger);

export function LoreTimeline({ fontsReady }: { fontsReady: boolean }) {
  const root = useRef<HTMLElement>(null);
  const comics = useMemo(() => [...GLOBAL_COMICS].sort((a, b) => a.releaseYear - b.releaseYear), []);

  useLayoutEffect(() => {
    if (!root.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((el) => {
        const speed = Number(el.dataset.parallax);
        gsap.fromTo(
          el,
          { yPercent: -speed * 50 },
          {
            yPercent: speed * 50,
            ease: 'none',
            scrollTrigger: { trigger: el.closest('[data-row]') ?? el, start: 'top bottom', end: 'bottom top', scrub: true },
          },
        );
      });
      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
        gsap.from(el, {
          opacity: 0,
          y: 60,
          rotate: el.dataset.reveal === 'left' ? -3 : 3,
          duration: 1,
          ease: 'expo.out',
          scrollTrigger: { trigger: el, start: 'top 85%' },
        });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="timeline" aria-labelledby="timeline-title" className="relative overflow-hidden py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <p className="font-mono text-xs tracking-[0.35em] text-accent uppercase">Lore archive</p>
        <h2 id="timeline-title" className="mt-3 font-comic text-6xl leading-[0.9] text-paper text-ink-stroke sm:text-8xl">
          A timeline of <span className="text-accent">the multiverse</span>
        </h2>
        <p className="mt-5 max-w-xl text-paper/70">
          Ninety years of sequential art, from Hergé’s Shanghai to Hickman’s Battleworld. Tap any issue to fly to it in the vault.
        </p>
      </div>

      <div className="relative mx-auto mt-20 max-w-6xl px-4 sm:px-6">
        {/* Spine */}
        <div className="absolute top-0 bottom-0 left-6 w-px bg-gradient-to-b from-transparent via-white/20 to-transparent sm:left-1/2" />
        <ol className="space-y-24 sm:space-y-32">
          {comics.map((c, i) => (
            <TimelineRow key={c.id} comic={c} side={i % 2 ? 'right' : 'left'} fontsReady={fontsReady} />
          ))}
        </ol>
      </div>
    </section>
  );
}

function TimelineRow({ comic, side, fontsReady }: { comic: ComicIssue; side: 'left' | 'right'; fontsReady: boolean }) {
  const select = useVaultStore((s) => s.select);
  const setUniverse = useUniverseStore((s) => s.setUniverse);
  const lenis = useLenis();
  const cover = useMemo(() => (fontsReady ? getProceduralCoverUrl(comic, 300) : undefined), [comic, fontsReady]);
  const accent = UNIVERSE_THEMES[comic.universe].accentHex;

  const flyTo = () => {
    setUniverse('All');
    useVaultStore.getState().setQuery('');
    const el = document.getElementById('vault');
    if (el) {
      if (lenis) lenis.scrollTo(el, { duration: 1.4 });
      else el.scrollIntoView({ behavior: 'smooth' });
    }
    window.setTimeout(() => select(comic.id), 900);
  };

  return (
    <li data-row className="relative grid items-center gap-6 pl-14 sm:grid-cols-2 sm:gap-16 sm:pl-0">
      {/* Giant year (slow layer) */}
      <span
        data-parallax="0.6"
        aria-hidden
        className={
          'pointer-events-none absolute -top-10 font-comic text-[28vw] leading-none text-white/[0.035] select-none sm:text-[16rem] ' +
          (side === 'left' ? 'right-0 sm:right-[2%]' : 'left-10 sm:left-[2%]')
        }
      >
        {comic.releaseYear}
      </span>

      {/* Node on the spine */}
      <span className="absolute top-1/2 left-6 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-black sm:left-1/2" style={{ background: accent, boxShadow: `0 0 18px ${accent}` }} />

      <div className={side === 'right' ? 'sm:order-2' : ''} data-reveal={side}>
        <button type="button" onClick={flyTo} className="group relative block w-40 sm:mx-auto sm:w-52" aria-label={`Fly to ${comic.title} in the vault`}>
          {/* Halftone plate (fast layer) */}
          <span
            data-parallax="-0.35"
            aria-hidden
            className="absolute -inset-6 -z-10 rounded-lg opacity-60"
            style={{ backgroundImage: `radial-gradient(${accent} 1.4px, transparent 2px)`, backgroundSize: '10px 10px' }}
          />
          {cover ? (
            <img src={cover} alt="" className="aspect-[6.625/10.25] w-full rounded-md shadow-slab transition-transform duration-500 group-hover:-translate-y-2 group-hover:-rotate-2" />
          ) : (
            <span className="block aspect-[6.625/10.25] w-full animate-pulse rounded-md bg-ink-700" />
          )}
        </button>
      </div>

      <div className={side === 'right' ? 'sm:order-1 sm:text-right' : ''} data-reveal={side === 'left' ? 'right' : 'left'}>
        <p className="font-mono text-xs tracking-[0.3em] uppercase" style={{ color: accent }}>
          {comic.releaseYear} · {comic.era} · {comic.countryOfOrigin}
        </p>
        <h3 className="mt-2 font-comic text-4xl leading-[0.95] text-paper sm:text-5xl">
          {comic.title} <span style={{ color: comic.theme.glowHex }}>{comic.issueNumber}</span>
        </h3>
        <p className="mt-3 text-paper/75">{comic.culturalImpact}</p>
        <p className="mt-3 text-sm text-paper/50">
          <span className="font-semibold text-paper/70">Reading order:</span> {comic.readingOrderNote}
        </p>
        <button type="button" onClick={flyTo} className="mt-4 inline-flex items-center gap-1 font-heading text-sm font-bold text-accent hover:underline">
          Open in vault <ArrowUpRight className="size-4" />
        </button>
      </div>
    </li>
  );
}
