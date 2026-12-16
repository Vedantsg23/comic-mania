/**
 * Step 5: 3D page-flip reader.
 *
 * Pages are printed on two-sided "leaves" hinged at the spine. Flipping rotates a leaf
 * 180° around its spine edge in CSS 3D (preserve-3d + backface culling) while a moving
 * shadow and a slight lift sell the paper bend. Two-page spreads on desktop, single page
 * on mobile. Zoom up to 2.5x with drag-to-pan; swipe, arrow keys or buttons to turn.
 */
import { useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react';
import { getComicById } from '@/data/comics';
import { useVaultStore } from '@/hooks/useVaultStore';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useComicCover } from '@/hooks/useComicCover';
import { MOTION } from '@/styles/tokens';
import type { ComicIssue, ComicPagePreview } from '@/types/comic';

type Page =
  | { kind: 'cover'; comic: ComicIssue }
  | { kind: 'story'; comic: ComicIssue; page: ComicPagePreview }
  | { kind: 'credits'; comic: ComicIssue }
  | { kind: 'notes'; comic: ComicIssue }
  | { kind: 'back'; comic: ComicIssue };

const ZOOMS = [1, 1.5, 2, 2.5];
const RATIO = 10.25 / 6.625;

function buildPages(comic: ComicIssue): Page[] {
  const pages: Page[] = [{ kind: 'cover', comic }, { kind: 'credits', comic }];
  comic.previewPages.forEach((page) => pages.push({ kind: 'story', comic, page }));
  // Leaves are two-sided, so pad with an editorial notes page to keep an even count.
  if (pages.length % 2 === 0) pages.push({ kind: 'notes', comic });
  pages.push({ kind: 'back', comic });
  return pages;
}

function useViewport() {
  const [vp, setVp] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  useEffect(() => {
    const on = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return vp;
}

export function PageFlipReader() {
  const readerOpen = useVaultStore((s) => s.readerOpen);
  const selectedId = useVaultStore((s) => s.selectedId);
  const comic = selectedId ? getComicById(selectedId) : undefined;
  return <AnimatePresence>{readerOpen && comic && <ReaderModal key={comic.id} comic={comic} />}</AnimatePresence>;
}

function ReaderModal({ comic }: { comic: ComicIssue }) {
  const close = useVaultStore((s) => s.closeReader);
  const isDesktop = useMediaQuery('(min-width: 900px)');
  const { w, h } = useViewport();
  const pages = useMemo(() => buildPages(comic), [comic]);
  const leaves = pages.length / 2;
  const [flipped, setFlipped] = useState(0);
  const [zoomIdx, setZoomIdx] = useState(0);
  const zoom = ZOOMS[zoomIdx]!;

  // Page size: fit a spread (desktop) or a single page (mobile) into the viewport.
  const ph = Math.min(h * 0.74, ((isDesktop ? w * 0.86 : w * 0.88) / (isDesktop ? 2 : 1)) * RATIO);
  const pw = ph / RATIO;

  const next = useCallback(() => setFlipped((f) => Math.min(leaves, f + 1)), [leaves]);
  const prev = useCallback(() => setFlipped((f) => Math.max(0, f - 1)), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
      else if (e.key === '+' || e.key === '=') setZoomIdx((z) => Math.min(ZOOMS.length - 1, z + 1));
      else if (e.key === '-') setZoomIdx((z) => Math.max(0, z - 1));
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [close, next, prev]);

  // Visible page numbers for the counter
  const leftPage = flipped * 2; // page index shown on the left (back of last flipped leaf)
  const counter = isDesktop
    ? flipped === 0
      ? `Cover`
      : flipped === leaves
        ? `Back cover`
        : `Pages ${leftPage}–${leftPage + 1} of ${pages.length}`
    : `Page ${Math.min(flipped * 2 + 1, pages.length)} of ${pages.length}`;

  // Desktop: centre the closed book, then the open spread
  const bookShift = isDesktop ? (flipped === 0 ? -pw / 2 : flipped === leaves ? pw / 2 : 0) : 0;

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`${comic.title} ${comic.issueNumber} preview`}
      data-lenis-prevent
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      className="fixed inset-0 z-[70] flex flex-col bg-ink-950/92 backdrop-blur-md"
    >
      <div className="halftone pointer-events-none absolute inset-0" aria-hidden />

      {/* Top bar */}
      <div className="relative z-10 flex items-center gap-3 px-4 py-3 sm:px-6">
        <p className="truncate font-comic text-xl text-paper sm:text-2xl">
          {comic.title} <span style={{ color: comic.theme.glowHex }}>{comic.issueNumber}</span>
        </p>
        <span className="hidden font-mono text-xs text-paper/50 sm:inline">{counter}</span>
        <div className="ml-auto flex items-center gap-1">
          <ToolBtn label="Zoom out" onClick={() => setZoomIdx((z) => Math.max(0, z - 1))} disabled={zoomIdx === 0}>
            <ZoomOut className="size-4" />
          </ToolBtn>
          <span className="w-12 text-center font-mono text-xs text-paper/70">{Math.round(zoom * 100)}%</span>
          <ToolBtn label="Zoom in" onClick={() => setZoomIdx((z) => Math.min(ZOOMS.length - 1, z + 1))} disabled={zoomIdx === ZOOMS.length - 1}>
            <ZoomIn className="size-4" />
          </ToolBtn>
          <ToolBtn label="Close preview" onClick={close}>
            <X className="size-4" />
          </ToolBtn>
        </div>
      </div>

      {/* Stage */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden">
        <motion.div
          key={zoomIdx === 0 ? 'fit' : 'zoom'}
          drag={zoom > 1}
          dragMomentum={false}
          dragElastic={0.1}
          dragConstraints={{ left: -pw * zoom, right: pw * zoom, top: -ph * (zoom - 1), bottom: ph * (zoom - 1) }}
          onPanEnd={(_, info) => {
            if (zoom > 1) return;
            if (info.offset.x < -50) next();
            else if (info.offset.x > 50) prev();
          }}
          animate={{ scale: zoom }}
          transition={{ duration: 0.45, ease: MOTION.ease.outExpo }}
          className={zoom > 1 ? 'cursor-grab active:cursor-grabbing' : ''}
          style={{ touchAction: 'none' }}
        >
          <motion.div
            animate={{ x: bookShift }}
            transition={{ duration: 0.8, ease: MOTION.ease.cinematic }}
            className="relative"
            style={{ width: isDesktop ? pw * 2 : pw, height: ph, perspective: 2200 }}
          >
            {Array.from({ length: leaves }, (_, i) => (
              <Leaf
                key={i}
                index={i}
                flipped={i < flipped}
                z={i < flipped ? i + 1 : leaves - i + 1}
                width={pw}
                height={ph}
                spineX={isDesktop ? pw : 0}
                front={<PageFace page={pages[i * 2]!} index={i * 2} />}
                back={<PageFace page={pages[i * 2 + 1]!} index={i * 2 + 1} />}
                onClick={() => (i < flipped ? prev() : next())}
              />
            ))}
          </motion.div>
        </motion.div>

        <NavBtn side="left" onClick={prev} disabled={flipped === 0} />
        <NavBtn side="right" onClick={next} disabled={flipped === leaves} />
      </div>

      <p className="relative pb-4 text-center font-mono text-[11px] tracking-widest text-paper/50 uppercase">
        {isDesktop ? 'Click a page or use ← → to turn · + / − to zoom' : `${counter} · swipe to turn`}
      </p>
    </motion.div>
  );
}

function Leaf({
  index,
  flipped,
  z,
  width,
  height,
  spineX,
  front,
  back,
  onClick,
}: {
  index: number;
  flipped: boolean;
  z: number;
  width: number;
  height: number;
  spineX: number;
  front: ReactNode;
  back: ReactNode;
  onClick: () => void;
}) {
  const [turning, setTurning] = useState(false);
  const face: CSSProperties = {
    position: 'absolute',
    inset: 0,
    backfaceVisibility: 'hidden',
    WebkitBackfaceVisibility: 'hidden',
    overflow: 'hidden',
  };
  return (
    <motion.div
      role="button"
      tabIndex={-1}
      aria-label={flipped ? 'Previous page' : 'Next page'}
      onClick={onClick}
      initial={false}
      animate={{ rotateY: flipped ? -180 : 0, z: turning ? 30 : 0 }}
      transition={{ rotateY: { duration: 0.9, ease: [0.45, 0.05, 0.25, 1] }, z: { duration: 0.45 } }}
      onAnimationStart={() => setTurning(true)}
      onAnimationComplete={() => setTurning(false)}
      className="absolute top-0 cursor-pointer"
      style={{
        left: spineX,
        width,
        height,
        zIndex: turning ? 100 : z,
        transformOrigin: 'left center',
        transformStyle: 'preserve-3d',
      }}
      data-leaf={index}
    >
      <div style={face} className="rounded-r-md shadow-[0_20px_50px_-10px_rgba(0,0,0,0.8)]">
        {front}
        {/* Spine shading + turning shadow */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-black/35 to-transparent" />
        <motion.div
          className="pointer-events-none absolute inset-0 bg-gradient-to-l from-black/60 via-black/10 to-transparent"
          initial={false}
          animate={{ opacity: turning ? [0, 0.9, 0] : 0 }}
          transition={{ duration: 0.9 }}
        />
      </div>
      <div style={{ ...face, transform: 'rotateY(180deg)' }} className="rounded-l-md shadow-[0_20px_50px_-10px_rgba(0,0,0,0.8)]">
        {back}
        <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-black/35 to-transparent" />
        <motion.div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/60 via-black/10 to-transparent"
          initial={false}
          animate={{ opacity: turning ? [0, 0.9, 0] : 0 }}
          transition={{ duration: 0.9 }}
        />
      </div>
    </motion.div>
  );
}

// ------------------------------------------------------------------ page art

function PageFace({ page, index }: { page: Page; index: number }) {
  switch (page.kind) {
    case 'cover':
      return <CoverPage comic={page.comic} />;
    case 'credits':
      return <CreditsPage comic={page.comic} index={index} />;
    case 'back':
      return <BackCover comic={page.comic} />;
    case 'notes':
      return <NotesPage comic={page.comic} index={index} />;
    case 'story':
      return <StoryPage comic={page.comic} page={page.page} index={index} />;
  }
}

function Paper({ children, index }: { children: ReactNode; index?: number }) {
  return (
    <div className="relative h-full w-full bg-newsprint p-[4%] text-black">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{ backgroundImage: 'radial-gradient(#000 0.8px, transparent 1.2px)', backgroundSize: '5px 5px' }}
      />
      {children}
      {index !== undefined && <span className="absolute right-[4%] bottom-[1.5%] font-mono text-[10px] text-black/50">{index}</span>}
    </div>
  );
}

function CoverPage({ comic }: { comic: ComicIssue }) {
  const { src, onError } = useComicCover(comic, 520);
  return <img src={src} onError={onError} referrerPolicy="no-referrer" alt={`${comic.title} cover`} className="h-full w-full object-cover" draggable={false} />;
}

function BackCover({ comic }: { comic: ComicIssue }) {
  return (
    <div className="relative flex h-full w-full flex-col justify-between p-[8%]" style={{ background: comic.theme.secondaryHex }}>
      <div className="halftone-accent pointer-events-none absolute inset-0 opacity-70" aria-hidden />
      <p className="relative font-comic text-[clamp(18px,3.2vh,34px)] leading-none text-paper text-ink-stroke">
        Continue the story in the Comic Mania vault.
      </p>
      <div className="relative flex items-end justify-between">
        <span className="font-comic text-2xl text-paper">
          Comic<span style={{ color: comic.theme.glowHex }}>Mania</span>
        </span>
        <div className="flex h-10 items-end gap-[2px] bg-white p-1" aria-hidden>
          {Array.from({ length: 28 }, (_, i) => (
            <span key={i} className="bg-black" style={{ width: (i * 7) % 3 === 0 ? 3 : 1, height: '100%' }} />
          ))}
        </div>
      </div>
    </div>
  );
}

function NotesPage({ comic, index }: { comic: ComicIssue; index: number }) {
  return (
    <Paper index={index}>
      <div className="relative flex h-full flex-col border-[3px] border-black p-[7%]" style={{ background: '#FFF8E7' }}>
        <p className="font-comic text-[clamp(20px,4vh,40px)] leading-none" style={{ color: comic.theme.primaryHex }}>
          Editor’s notes
        </p>
        <p className="mt-4 text-[clamp(10px,1.6vh,14px)] leading-snug">{comic.culturalImpact}</p>
        <p className="mt-4 border-l-4 pl-3 text-[clamp(10px,1.5vh,13px)] italic" style={{ borderColor: comic.theme.primaryHex }}>
          {comic.readingOrderNote}
        </p>
        <ul className="mt-auto flex flex-wrap gap-1.5">
          {comic.tags.map((t) => (
            <li key={t} className="border-2 border-black bg-white px-2 py-0.5 font-heading text-[clamp(8px,1.2vh,11px)] font-bold uppercase">
              {t}
            </li>
          ))}
        </ul>
      </div>
    </Paper>
  );
}

function CreditsPage({ comic, index }: { comic: ComicIssue; index: number }) {
  return (
    <Paper index={index}>
      <div className="relative flex h-full flex-col border-[3px] border-black bg-white p-[7%]">
        <p className="font-mono text-[10px] tracking-[0.3em] uppercase" style={{ color: comic.theme.primaryHex }}>
          {comic.publisher} presents
        </p>
        <h3 className="mt-2 font-comic text-[clamp(22px,4.5vh,46px)] leading-[0.9]">{comic.subtitle}</h3>
        <p className="mt-4 text-[clamp(10px,1.6vh,14px)] leading-snug">{comic.synopsis}</p>
        <div className="mt-auto space-y-1 border-t-2 border-black pt-3 font-heading text-[clamp(9px,1.4vh,13px)] uppercase">
          <p>
            <b>Story</b> {comic.creators.writer}
          </p>
          <p>
            <b>Art</b> {comic.creators.artist}
          </p>
          {comic.creators.colorist && (
            <p>
              <b>Colors</b> {comic.creators.colorist}
            </p>
          )}
          <p className="pt-1 text-black/60">
            {comic.countryOfOrigin} · {comic.releaseYear}
          </p>
        </div>
      </div>
    </Paper>
  );
}

function StoryPage({ comic, page, index }: { comic: ComicIssue; page: ComicPagePreview; index: number }) {
  const accent = page.accentHex;
  const sfx = ['KRAK!', 'BLAM!', 'FWOOSH!', 'ZZZAP!', 'DOOM!'][(page.pageNumber + comic.id.length) % 5]!;
  return (
    <Paper index={index}>
      {page.panelLayout === 'splash' && (
        <div className="relative h-full">
          <Panel accent={accent} variant={0} className="h-full" sfx={sfx} />
          <Caption text={page.caption} className="absolute top-[3%] left-[3%] max-w-[70%]" />
        </div>
      )}
      {page.panelLayout === 'grid-4' && (
        <div className="grid h-full grid-cols-2 grid-rows-2 gap-[3%]">
          <div className="relative">
            <Panel accent={accent} variant={1} className="h-full" />
            <Caption text={page.caption} className="absolute top-[4%] left-[4%] max-w-[88%]" />
          </div>
          <Panel accent={comic.theme.secondaryHex} variant={2} className="h-full" bubble="…!" />
          <Panel accent={comic.theme.primaryHex} variant={3} className="h-full" />
          <Panel accent={accent} variant={0} className="h-full" sfx={sfx} />
        </div>
      )}
      {page.panelLayout === 'dynamic-diagonal' && (
        <div className="relative h-full">
          <Panel accent={accent} variant={2} className="absolute inset-0" clip="polygon(0 0, 100% 0, 100% 34%, 0 52%)" sfx={sfx} />
          <Panel accent={comic.theme.primaryHex} variant={1} className="absolute inset-0" clip="polygon(0 55%, 100% 37%, 100% 70%, 0 86%)" />
          <Panel accent={comic.theme.secondaryHex} variant={3} className="absolute inset-0" clip="polygon(0 89%, 100% 73%, 100% 100%, 0 100%)" />
          <Caption text={page.caption} className="absolute top-[3%] left-[3%] max-w-[70%]" />
        </div>
      )}
    </Paper>
  );
}

/** Abstract, copyright-free panel art: bursts, skylines, speed-lines and halftone fades. */
function Panel({
  accent,
  variant,
  className,
  clip,
  sfx,
  bubble,
}: {
  accent: string;
  variant: number;
  className?: string;
  clip?: string;
  sfx?: string;
  bubble?: string;
}) {
  const bg: Record<number, string> = {
    0: `repeating-conic-gradient(from 0deg at 50% 60%, ${accent} 0deg 6deg, #111 6deg 12deg)`,
    1: `linear-gradient(180deg, ${accent} 0%, #0b0b10 100%)`,
    2: `repeating-linear-gradient(100deg, #111 0 14px, ${accent} 14px 16px)`,
    3: `radial-gradient(circle at 30% 30%, ${accent} 0%, #111 70%)`,
  };
  return (
    <div className={(className?.includes('absolute') ? '' : 'relative ') + 'overflow-hidden border-[3px] border-black ' + (className ?? '')} style={{ background: bg[variant % 4], clipPath: clip }}>
      <div
        className="pointer-events-none absolute inset-0 opacity-30 mix-blend-overlay"
        style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1.6px)', backgroundSize: '7px 7px' }}
      />
      {variant === 1 && (
        <div className="absolute inset-x-0 bottom-0 flex h-1/2 items-end gap-[3%] px-[4%]">
          {[55, 80, 40, 95, 65, 30, 75].map((hgt, i) => (
            <span key={i} className="flex-1 bg-black" style={{ height: `${hgt}%` }} />
          ))}
        </div>
      )}
      {variant === 3 && (
        <div className="absolute bottom-[8%] left-1/2 h-[55%] w-[34%] -translate-x-1/2 rounded-t-full bg-black" />
      )}
      {sfx && (
        <span
          className="absolute right-[6%] bottom-[10%] -rotate-12 font-comic text-[clamp(22px,5vh,56px)] text-[#FACC15]"
          style={{ WebkitTextStroke: '2px #000', textShadow: '3px 3px 0 #000' }}
        >
          {sfx}
        </span>
      )}
      {bubble && (
        <span className="absolute top-[10%] right-[8%] rounded-[50%] border-2 border-black bg-white px-3 py-1.5 font-comic text-sm">
          {bubble}
        </span>
      )}
    </div>
  );
}

function Caption({ text, className }: { text: string; className?: string }) {
  return (
    <p className={'border-2 border-black bg-[#FDE68A] px-2 py-1 font-heading text-[clamp(9px,1.5vh,14px)] font-bold leading-tight uppercase ' + (className ?? '')}>
      {text}
    </p>
  );
}

function ToolBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="rounded-full border border-white/10 bg-ink-800/80 p-2 text-paper transition-colors hover:border-accent disabled:opacity-30"
    >
      {children}
    </button>
  );
}

function NavBtn({ side, onClick, disabled }: { side: 'left' | 'right'; onClick: () => void; disabled: boolean }) {
  const Icon = side === 'left' ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      aria-label={side === 'left' ? 'Previous page' : 'Next page'}
      onClick={onClick}
      disabled={disabled}
      className={
        'glass absolute top-1/2 z-[200] -translate-y-1/2 rounded-full p-3 transition-opacity hover:border-accent disabled:opacity-0 ' +
        (side === 'left' ? 'left-3 sm:left-6' : 'right-3 sm:right-6')
      }
    >
      <Icon className="size-5" />
    </button>
  );
}
