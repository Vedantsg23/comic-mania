/**
 * Scroll-synced kinetic typography for the hero flight. Reads heroProgress every GSAP
 * tick and writes transforms directly to the DOM (no React re-renders while scrolling).
 */
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ChevronDown } from 'lucide-react';
import { heroProgress } from '@/utils/heroProgress';

interface Chapter {
  from: number;
  to: number;
  kicker: string;
  title: string[];
  body?: string;
  align: 'left' | 'right' | 'center';
  sfx?: string;
}

export const HERO_CHAPTERS: Chapter[] = [
  {
    from: 0,
    to: 0.13,
    kicker: 'Global comic discovery vault',
    title: ['Comic', 'Mania'],
    body: 'Marvel, DC, manga, European BD and indie comics, all in one place. Scroll to take flight.',
    align: 'center',
  },
  {
    from: 0.15,
    to: 0.31,
    kicker: 'Chapter 01 · American icons',
    title: ['Capes over', 'the skyline.'],
    body: 'From Ditko’s Spider-Man to Hickman’s Secret Wars and Miller’s Dark Knight.',
    align: 'left',
    sfx: 'THWIP!',
  },
  {
    from: 0.33,
    to: 0.49,
    kicker: 'Chapter 02 · Japan',
    title: ['Neo-Tokyo to', 'the Grand Line.'],
    body: 'Akira, One Piece, Berserk and Monster: the manga that changed the world.',
    align: 'right',
    sfx: 'DOKUN!',
  },
  {
    from: 0.51,
    to: 0.67,
    kicker: 'Chapter 03 · Europe',
    title: ['Ligne claire.', 'Métal hurlant.'],
    body: 'Hergé, Mœbius, Uderzo and Guarnido: the bande dessinée masters.',
    align: 'left',
    sfx: 'ZAP!',
  },
  {
    from: 0.69,
    to: 0.83,
    kicker: 'Chapter 04 · Independent',
    title: ['Creator-owned', 'revolutions.'],
    body: 'Saga, Hellboy, Bone, Sin City and Maus: comics on their creators’ terms.',
    align: 'right',
    sfx: 'KRAKA-BOOM!',
  },
  {
    from: 0.86,
    to: 1.01,
    kicker: 'Portal open',
    title: ['Enter the', 'Vault.'],
    align: 'center',
  },
];

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

export function HeroOverlay() {
  const chapterRefs = useRef<(HTMLDivElement | null)[]>([]);
  const barRef = useRef<HTMLDivElement>(null);
  const sfxRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const inkRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const tick = () => {
      const p = heroProgress.current;
      HERO_CHAPTERS.forEach((c, i) => {
        const el = chapterRefs.current[i];
        if (!el) return;
        const fade = 0.035;
        const vis = i === 0 ? 1 - smooth(c.to - fade, c.to, p) : smooth(c.from, c.from + fade, p) * (1 - smooth(c.to - fade, c.to, p));
        const local = (p - c.from) / (c.to - c.from); // 0..1 across the chapter
        const drift = (local - 0.5) * -60;
        const skew = (1 - vis) * (c.align === 'right' ? 8 : -8);
        el.style.opacity = vis.toFixed(3);
        el.style.transform = `translate3d(0, ${drift.toFixed(1)}px, 0) skewY(${skew.toFixed(2)}deg) scale(${(0.94 + vis * 0.06).toFixed(3)})`;
        el.style.visibility = vis < 0.01 ? 'hidden' : 'visible';
      });
      if (barRef.current) barRef.current.style.transform = `scaleY(${p.toFixed(4)})`;
      if (hintRef.current) hintRef.current.style.opacity = String(1 - smooth(0.01, 0.05, p));
      if (sfxRef.current) {
        const v = Math.min(1, Math.abs(heroProgress.velocity) * 6);
        sfxRef.current.style.opacity = smooth(0.35, 0.7, v).toFixed(3);
        sfxRef.current.style.transform = `translate(-50%, -50%) rotate(-8deg) scale(${(0.8 + v * 0.4).toFixed(3)})`;
      }
      if (flashRef.current) flashRef.current.style.opacity = (smooth(0.9, 0.955, p) * (1 - smooth(0.965, 0.995, p))).toFixed(3);
      if (inkRef.current) inkRef.current.style.opacity = smooth(0.96, 0.998, p).toFixed(3);
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      {HERO_CHAPTERS.map((c, i) => (
        <div
          key={c.kicker}
          ref={(el) => {
            chapterRefs.current[i] = el;
          }}
          className={
            'absolute inset-0 flex flex-col justify-center px-6 will-change-transform sm:px-14 ' +
            (c.align === 'center'
              ? 'items-center text-center'
              : c.align === 'right'
                ? 'items-end text-right'
                : 'items-start text-left')
          }
          style={{ opacity: i === 0 ? 1 : 0 }}
        >
          <p className="mb-4 rounded-full bg-ink-950/70 px-3 py-1 font-mono text-[11px] tracking-[0.35em] text-accent uppercase backdrop-blur-sm sm:text-xs">{c.kicker}</p>
          <h2
            className={
              'font-comic leading-[0.86] text-paper text-ink-stroke ' +
              (i === 0 ? 'text-[19vw] sm:text-[13vw]' : 'text-6xl sm:text-8xl lg:text-9xl')
            }
          >
            {c.title.map((line, li) => (
              <span key={line} className={'block ' + (li === c.title.length - 1 ? 'text-accent' : '')}>
                {line}
              </span>
            ))}
          </h2>
          {c.body && <p className="mt-6 max-w-md text-base text-paper/90 [text-shadow:0_2px_12px_#000,0_0_2px_#000] sm:text-lg">{c.body}</p>}
        </div>
      ))}

      {/* Speed SFX burst, shown on fast scrolls */}
      <div
        ref={sfxRef}
        className="absolute top-[22%] left-1/2 font-comic text-5xl text-[#FACC15] opacity-0 sm:text-7xl"
        style={{ WebkitTextStroke: '3px #000', textShadow: '6px 6px 0 #000' }}
        aria-hidden
      >
        WHOOSH!
      </div>

      {/* Progress rail */}
      <div className="absolute top-1/2 right-4 h-40 w-[3px] -translate-y-1/2 overflow-hidden rounded-full bg-white/10 sm:right-8">
        <div ref={barRef} className="h-full w-full origin-top bg-accent" style={{ transform: 'scaleY(0)' }} />
      </div>

      <div ref={hintRef} className="absolute bottom-8 left-1/2 flex -translate-x-1/2 flex-col items-center gap-1 text-paper/70">
        <span className="font-mono text-[11px] tracking-[0.3em] uppercase">Scroll to fly</span>
        <ChevronDown className="size-5 animate-bounce" />
      </div>

      {/* Portal white-out, then fade to ink so the hero hands over seamlessly to the vault */}
      <div ref={flashRef} className="absolute inset-0 bg-paper opacity-0" aria-hidden />
      <div ref={inkRef} className="absolute inset-0 bg-ink-900 opacity-0" aria-hidden />
    </div>
  );
}
