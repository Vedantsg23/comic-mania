import { useEffect, type ReactNode } from 'react';
import { AnimatePresence, motion, type Variants } from 'framer-motion';
import { BookOpen, Bookmark, ExternalLink, BookmarkCheck, ChevronLeft, ChevronRight, Globe, Star, X } from 'lucide-react';
import { getComicById, UNIVERSE_THEMES } from '@/data/comics';
import { useVaultStore } from '@/hooks/useVaultStore';
import { useIsPulled, usePullList } from '@/hooks/usePullList';
import { useUniverseStore } from '@/hooks/useUniverseTheme';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useVisibleComics } from '@/hooks/useVisibleComics';
import { useComicCover } from '@/hooks/useComicCover';
import { MOTION } from '@/styles/tokens';
import { OFFICIAL_READERS } from '@/services/library';
import type { LibraryLink } from '@/types/library';
import type { ComicIssue } from '@/types/comic';

/**
 * Glassmorphic detail drawer. Slides in from the right on desktop (the 3D camera shifts
 * left to keep the slab in view) and rises as a bottom sheet on mobile.
 */
export function ComicDetailDrawer() {
  const selectedId = useVaultStore((s) => s.selectedId);
  const comic = selectedId ? getComicById(selectedId) : undefined;
  const select = useVaultStore((s) => s.select);
  const setActiveAccent = useUniverseStore((s) => s.setActiveAccent);
  const isDesktop = useMediaQuery('(min-width: 768px)');

  // The focused issue's glow re-tints the whole UI while the drawer is open.
  useEffect(() => {
    setActiveAccent(comic ? comic.theme.glowHex : null);
  }, [comic, setActiveAccent]);

  useEffect(() => {
    if (!comic) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') select(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [comic, select]);

  const variants = isDesktop
    ? { hidden: { x: '105%', opacity: 0.6 }, shown: { x: 0, opacity: 1 } }
    : { hidden: { y: '105%', opacity: 0.6 }, shown: { y: 0, opacity: 1 } };

  return (
    <AnimatePresence>
      {comic && (
        <motion.aside
          key="drawer"
          role="dialog"
          aria-modal="false"
          aria-label={`${comic.title} ${comic.issueNumber} details`}
          data-lenis-prevent
          initial="hidden"
          animate="shown"
          exit="hidden"
          variants={variants}
          transition={{ duration: 0.6, ease: MOTION.ease.outExpo }}
          className={
            'glass-accent fixed z-50 overflow-y-auto overscroll-contain shadow-2xl ' +
            (isDesktop
              ? 'top-[calc(var(--cm-nav-h)+1rem)] right-4 bottom-4 w-[min(440px,calc(100vw-2rem))] rounded-2xl'
              : 'inset-x-0 bottom-0 max-h-[52svh] rounded-t-3xl')
          }
        >
          <DrawerContent comic={comic} />
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function DrawerContent({ comic }: { comic: ComicIssue }) {
  const select = useVaultStore((s) => s.select);
  const readers = readersFor(comic);
  const visible = useVisibleComics();
  const pulled = useIsPulled(comic.id);
  const toggle = usePullList((s) => s.toggle);
  const thumb = useComicCover(comic, 240);
  const idx = visible.findIndex((c) => c.id === comic.id);
  const go = (d: number) => {
    if (!visible.length) return;
    select(visible[(idx + d + visible.length) % visible.length]!.id);
  };

  const stagger = {
    hidden: {},
    shown: { transition: { staggerChildren: 0.05, delayChildren: 0.15 } },
  };
  const item = {
    hidden: { opacity: 0, y: 14 },
    shown: { opacity: 1, y: 0, transition: { duration: 0.45, ease: MOTION.ease.outExpo } },
  };

  return (
    <motion.div key={comic.id} variants={stagger} initial="hidden" animate="shown" className="relative p-6 sm:p-7">
      <div className="halftone-accent pointer-events-none absolute inset-x-0 top-0 h-48 opacity-50" aria-hidden />

      {/* Header row */}
      <motion.div variants={item} className="relative flex items-center gap-2">
        <span
          className="rounded-full px-3 py-1 font-heading text-[11px] font-bold tracking-wider text-black uppercase"
          style={{ background: UNIVERSE_THEMES[comic.universe].accentHex }}
        >
          {UNIVERSE_THEMES[comic.universe].label}
        </span>
        <span className="font-mono text-[11px] tracking-widest text-paper/60 uppercase">{comic.era}</span>
        <div className="ml-auto flex gap-1">
          <IconBtn label="Previous issue" onClick={() => go(-1)}>
            <ChevronLeft className="size-4" />
          </IconBtn>
          <IconBtn label="Next issue" onClick={() => go(1)}>
            <ChevronRight className="size-4" />
          </IconBtn>
          <IconBtn label="Close details" onClick={() => select(null)}>
            <X className="size-4" />
          </IconBtn>
        </div>
      </motion.div>

      <motion.div variants={item} className="relative mt-5 flex gap-4">
        <img src={thumb.src} onError={thumb.onError} referrerPolicy="no-referrer" alt="" className="w-24 shrink-0 rounded-md shadow-slab md:hidden" />
        <div>
          <h2 className="font-comic text-4xl leading-[0.92] text-paper text-ink-stroke sm:text-5xl">
            {comic.title} <span className="text-accent-active">{comic.issueNumber}</span>
          </h2>
          <p className="mt-2 font-heading text-lg text-paper/80 italic">“{comic.subtitle}”</p>
          <div className="mt-3 flex items-center gap-1" aria-label={`Rated ${comic.rating} out of 5`}>
            {Array.from({ length: 5 }, (_, i) => (
              <Star
                key={i}
                className="size-4"
                style={{ color: comic.theme.glowHex, fill: i < Math.round(comic.rating) ? comic.theme.glowHex : 'transparent' }}
              />
            ))}
            <span className="ml-2 font-mono text-sm text-paper/70">{comic.rating.toFixed(1)}</span>
          </div>
        </div>
      </motion.div>

      {/* Actions */}
      <motion.div variants={item} className="relative mt-6 grid grid-cols-2 gap-3">
        <a
          href={readers[0]?.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 rounded-xl py-3 text-center font-heading font-bold text-black transition-transform hover:-translate-y-0.5"
          style={{ background: comic.theme.glowHex, boxShadow: `4px 4px 0 #000` }}
        >
          <BookOpen className="size-4" /> Read
        </a>
        <button
          type="button"
          onClick={() => toggle(comic.id)}
          className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-ink-900/50 py-3 font-heading font-bold transition-colors hover:border-accent"
        >
          {pulled ? <BookmarkCheck className="size-4 text-accent-active" /> : <Bookmark className="size-4" />}
          {pulled ? 'In Pull List' : 'Add to Pull List'}
        </button>
      </motion.div>

      <motion.dl variants={item} className="relative mt-7 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <Meta k="Publisher" v={comic.publisher} />
        <Meta k="Released" v={String(comic.releaseYear)} />
        <Meta k="Origin" v={comic.countryOfOrigin} icon />
        <Meta k="Pages" v={String(comic.pages)} />
        <Meta k="Writer" v={comic.creators.writer} />
        <Meta k="Artist" v={comic.creators.artist} />
        {comic.creators.colorist && <Meta k="Colorist" v={comic.creators.colorist} />}
      </motion.dl>

      <Section title="Synopsis" variants={item}>
        <p>{comic.synopsis}</p>
      </Section>

      <Section title="Why it matters" variants={item}>
        <p>{comic.culturalImpact}</p>
      </Section>

      <Section title="Reading order" variants={item}>
        <ReadingOrder comic={comic} />
      </Section>

      <motion.details variants={item} className="group relative mt-7" open>
        <summary className="cursor-pointer list-none font-mono text-[11px] tracking-[0.3em] text-paper/50 uppercase hover:text-paper">
          <span className="group-open:hidden">+</span>
          <span className="hidden group-open:inline">−</span> Read it on
        </summary>
        <ul className="mt-3 flex flex-wrap gap-2">
          {readers.map((l) => (
            <li key={l.url}>
              <a
                href={l.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-ink-900/50 px-3 py-1.5 text-xs font-semibold text-paper transition-colors hover:border-accent"
              >
                {l.label} <ExternalLink className="size-3" />
              </a>
            </li>
          ))}
        </ul>
      </motion.details>

      <motion.ul variants={item} className="relative mt-6 flex flex-wrap gap-2">
        {comic.tags.map((t) => (
          <li key={t} className="rounded-full border border-white/10 px-3 py-1 text-xs text-paper/70">
            #{t}
          </li>
        ))}
      </motion.ul>
    </motion.div>
  );
}

/** Reading-order timeline entry for the issue. */
function ReadingOrder({ comic }: { comic: ComicIssue }) {
  return (
    <ol className="relative mt-1 space-y-3 border-l-2 pl-5" style={{ borderColor: comic.theme.glowHex }}>
      <li className="relative">
        <span className="absolute top-1.5 -left-[27px] size-3 rounded-full border-2 border-black" style={{ background: comic.theme.glowHex }} />
        <p className="font-heading font-bold text-paper">
          {comic.title} {comic.issueNumber}
        </p>
        <p className="text-paper/70">{comic.readingOrderNote}</p>
      </li>
    </ol>
  );
}

function Section({ title, children, variants }: { title: string; children: ReactNode; variants: Variants }) {
  return (
    <motion.section variants={variants} className="relative mt-7">
      <h3 className="mb-2 font-mono text-[11px] tracking-[0.3em] text-accent-active uppercase">{title}</h3>
      <div className="text-[15px] leading-relaxed text-paper/85">{children}</div>
    </motion.section>
  );
}

function Meta({ k, v, icon }: { k: string; v: string; icon?: boolean }) {
  return (
    <div>
      <dt className="font-mono text-[10px] tracking-widest text-paper/50 uppercase">{k}</dt>
      <dd className="mt-0.5 flex items-center gap-1 font-medium text-paper">
        {icon && <Globe className="size-3.5 text-paper/50" />}
        {v}
      </dd>
    </div>
  );
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="rounded-full border border-white/10 bg-ink-900/40 p-2 hover:border-accent">
      {children}
    </button>
  );
}

const KINDLE: LibraryLink = { label: 'Kindle & comiXology', url: 'https://www.amazon.com/kindle-dbs/comics-store/home' };
const DARK_HORSE: LibraryLink = { label: 'Dark Horse Digital', url: 'https://digital.darkhorse.com/' };

/** Official places to read each vault issue, best first. */
const VAULT_READERS: Record<string, LibraryLink[]> = {
  'manga-akira-1': [{ label: 'Kodansha', url: 'https://kodansha.us/series/akira/' }, KINDLE],
  'manga-one-piece-1': [
    { label: 'MANGA Plus', url: 'https://mangaplus.shueisha.co.jp/titles/100020' },
    { label: 'VIZ Shonen Jump', url: 'https://www.viz.com/shonenjump/chapters/one-piece' },
  ],
  'manga-berserk-1': [DARK_HORSE, { label: 'Young Animal', url: 'https://younganimal.com/series/f68f676b354d4/' }],
  'manga-monster-1': [{ label: 'VIZ', url: 'https://www.viz.com/monster' }, KINDLE],
  'euro-blacksad-1': [{ label: 'Europe Comics', url: 'https://www.europecomics.com/' }, KINDLE],
  'euro-incal-1': [{ label: 'Humanoids', url: 'https://www.humanoids.com/' }, KINDLE],
  'indie-hellboy-1': [DARK_HORSE, KINDLE],
  'indie-sin-city': [DARK_HORSE, KINDLE],
};

function readersFor(comic: ComicIssue): LibraryLink[] {
  if (VAULT_READERS[comic.id]) return VAULT_READERS[comic.id]!;
  if (comic.universe === 'Marvel' || comic.universe === 'DC') return OFFICIAL_READERS[comic.universe];
  return [KINDLE];
}
