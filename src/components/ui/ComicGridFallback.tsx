import { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bookmark, BookmarkCheck, Star } from 'lucide-react';
import { useVisibleComics } from '@/hooks/useVisibleComics';
import { useIsPulled, usePullList } from '@/hooks/usePullList';
import { useUniverseStore } from '@/hooks/useUniverseTheme';
import { useVaultStore } from '@/hooks/useVaultStore';
import { getProceduralCoverUrl } from '@/utils/proceduralCover';
import { MOTION } from '@/styles/tokens';
import type { ComicIssue } from '@/types/comic';

/** DOM vault used when WebGL is unavailable or reduced motion is requested. */
export function ComicGridFallback({ fontsReady }: { fontsReady: boolean }) {
  const comics = useVisibleComics();
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <motion.ul layout className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        <AnimatePresence mode="popLayout">
          {comics.map((c) => (
            <CoverCard key={c.id} comic={c} fontsReady={fontsReady} />
          ))}
        </AnimatePresence>
      </motion.ul>
      {comics.length === 0 && <p className="mt-16 text-center font-comic text-3xl text-paper/60">No issues match your search.</p>}
    </div>
  );
}

function CoverCard({ comic, fontsReady }: { comic: ComicIssue; fontsReady: boolean }) {
  const pulled = useIsPulled(comic.id);
  const toggle = usePullList((s) => s.toggle);
  const select = useVaultStore((s) => s.select);
  const setActiveAccent = useUniverseStore((s) => s.setActiveAccent);
  const cover = useMemo(() => (fontsReady ? getProceduralCoverUrl(comic, 360) : undefined), [comic, fontsReady]);

  return (
    <motion.li
      layout
      initial={{ opacity: 0, scale: 0.92, rotateX: 12 }}
      animate={{ opacity: 1, scale: 1, rotateX: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: MOTION.duration.ui, ease: MOTION.ease.outExpo }}
      onPointerEnter={() => setActiveAccent(comic.theme.glowHex)}
      onPointerLeave={() => !useVaultStore.getState().selectedId && setActiveAccent(null)}
      className="group [perspective:900px]"
    >
      <div className="relative transition-transform duration-500 ease-(--ease-out-expo) group-hover:[transform:rotateY(-8deg)_rotateX(4deg)_translateZ(12px)]">
        <button type="button" onClick={() => select(comic.id)} className="block w-full" aria-label={`Open ${comic.title} ${comic.issueNumber}`}>
          {cover ? (
            <img src={cover} alt="" className="aspect-[6.625/10.25] w-full rounded-(--radius-slab) object-cover shadow-slab" loading="lazy" />
          ) : (
            <span className="block aspect-[6.625/10.25] w-full animate-pulse rounded-(--radius-slab) bg-ink-700" />
          )}
        </button>
        <button
          type="button"
          onClick={() => toggle(comic.id)}
          aria-label={pulled ? `Remove ${comic.title} from Pull List` : `Add ${comic.title} to Pull List`}
          className="glass absolute top-2 right-2 rounded-full p-2 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
        >
          {pulled ? <BookmarkCheck className="size-4 text-accent" /> : <Bookmark className="size-4" />}
        </button>
      </div>
      <div className="mt-3">
        <p className="truncate font-heading text-sm font-bold">
          {comic.title} <span className="text-paper/50">{comic.issueNumber}</span>
        </p>
        <p className="flex items-center gap-1.5 text-xs text-paper/50">
          {comic.publisher} · {comic.releaseYear}
          <Star className="ml-auto size-3 fill-current text-accent" />
          {comic.rating.toFixed(1)}
        </p>
      </div>
    </motion.li>
  );
}
