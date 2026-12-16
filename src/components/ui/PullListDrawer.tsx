import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bookmark, Check, Trash2, X } from 'lucide-react';
import { getComicById } from '@/data/comics';
import { usePullList } from '@/hooks/usePullList';
import { useVaultStore } from '@/hooks/useVaultStore';
import { useUniverseStore } from '@/hooks/useUniverseTheme';
import { useLenis } from '@/components/layout/SmoothScrollProvider';
import { useComicCover } from '@/hooks/useComicCover';
import { useLibraryStore } from '@/hooks/useLibraryStore';
import type { PullListEntry } from '@/hooks/usePullList';
import type { LibraryItem } from '@/types/library';
import { MOTION } from '@/styles/tokens';
import type { ComicIssue } from '@/types/comic';

/** "My Pull List": the bookmarked reading queue, persisted in localStorage. */
export function PullListDrawer() {
  const isOpen = usePullList((s) => s.isOpen);
  const setOpen = usePullList((s) => s.setOpen);
  const entries = usePullList((s) => s.entries);
  const clear = usePullList((s) => s.clear);
  const readCount = entries.filter((e) => e.read).length;

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, setOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            key="scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-[2px]"
          />
          <motion.aside
            key="pull"
            role="dialog"
            aria-modal="true"
            aria-label="My Pull List"
            data-lenis-prevent
            initial={{ x: '-105%' }}
            animate={{ x: 0 }}
            exit={{ x: '-105%' }}
            transition={{ duration: 0.55, ease: MOTION.ease.outExpo }}
            className="glass fixed inset-y-0 left-0 z-[61] flex w-[min(400px,92vw)] flex-col"
          >
            <div className="flex items-center gap-3 border-b border-white/10 p-5">
              <Bookmark className="size-5 text-accent" />
              <div>
                <h2 className="font-comic text-3xl leading-none text-paper">My Pull List</h2>
                <p className="mt-1 font-mono text-[11px] tracking-widest text-paper/50 uppercase">
                  {entries.length} saved · {readCount} read
                </p>
              </div>
              <button type="button" aria-label="Close Pull List" onClick={() => setOpen(false)} className="ml-auto rounded-full border border-white/10 p-2 hover:border-accent">
                <X className="size-4" />
              </button>
            </div>

            {entries.length > 0 && (
              <div className="h-1 bg-white/5">
                <motion.div className="h-full bg-accent" animate={{ width: `${(readCount / entries.length) * 100}%` }} />
              </div>
            )}

            <div className="flex-1 overflow-y-auto overscroll-contain p-4">
              {entries.length === 0 ? (
                <div className="mt-16 text-center">
                  <p className="font-comic text-3xl text-paper/70">Your pull box is empty.</p>
                  <p className="mt-2 text-sm text-paper/50">Open an issue in the vault or a title in the Library and add it to your Pull List.</p>
                </div>
              ) : (
                <motion.ul layout className="space-y-3">
                  <AnimatePresence initial={false}>
                    {entries.map((e) => {
                      if (e.meta) return <LibraryPullItem key={e.id} entry={e} />;
                      const comic = getComicById(e.id);
                      return comic ? <PullItem key={e.id} comic={comic} read={e.read} /> : null;
                    })}
                  </AnimatePresence>
                </motion.ul>
              )}
            </div>

            {entries.length > 0 && (
              <div className="border-t border-white/10 p-4">
                <button type="button" onClick={clear} className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 py-2.5 text-sm text-paper/70 hover:border-red-500 hover:text-red-400">
                  <Trash2 className="size-4" /> Clear list
                </button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function PullItem({ comic, read }: { comic: ComicIssue; read: boolean }) {
  const remove = usePullList((s) => s.remove);
  const markRead = usePullList((s) => s.markRead);
  const setOpen = usePullList((s) => s.setOpen);
  const select = useVaultStore((s) => s.select);
  const setUniverse = useUniverseStore((s) => s.setUniverse);
  const lenis = useLenis();
  const thumb = useComicCover(comic, 160);

  const open = () => {
    setOpen(false);
    setUniverse('All');
    useVaultStore.getState().setQuery('');
    const el = document.getElementById('vault');
    if (el) {
      if (lenis) lenis.scrollTo(el, { duration: 1.2 });
      else el.scrollIntoView({ behavior: 'smooth' });
    }
    window.setTimeout(() => select(comic.id), 700);
  };

  return (
    <motion.li
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -40, height: 0, marginTop: 0 }}
      className="flex gap-3 rounded-xl border border-white/5 bg-ink-900/40 p-2.5"
    >
      <button type="button" onClick={open} className="shrink-0" aria-label={`Open ${comic.title}`}>
        <img src={thumb.src} onError={thumb.onError} referrerPolicy="no-referrer" alt="" className={'w-14 rounded shadow-slab ' + (read ? 'opacity-50 grayscale' : '')} />
      </button>
      <div className="min-w-0 flex-1">
        <button type="button" onClick={open} className="block max-w-full truncate text-left font-heading font-bold text-paper hover:text-accent">
          {comic.title} <span className="text-paper/50">{comic.issueNumber}</span>
        </button>
        <p className="truncate text-xs text-paper/50">
          {comic.creators.writer} · {comic.releaseYear}
        </p>
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            onClick={() => markRead(comic.id, !read)}
            className={'flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ' + (read ? 'border-accent text-accent' : 'border-white/10 text-paper/70 hover:border-accent')}
          >
            <Check className="size-3" /> {read ? 'Read' : 'Mark read'}
          </button>
          <button type="button" onClick={() => remove(comic.id)} className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-paper/60 hover:border-red-500 hover:text-red-400">
            Remove
          </button>
        </div>
      </div>
    </motion.li>
  );
}

function LibraryPullItem({ entry }: { entry: PullListEntry }) {
  const remove = usePullList((s) => s.remove);
  const markRead = usePullList((s) => s.markRead);
  const setOpen = usePullList((s) => s.setOpen);
  const meta = entry.meta!;
  const open = () => {
    setOpen(false);
    if (meta.item) useLibraryStore.getState().open(meta.item as LibraryItem);
  };
  return (
    <motion.li
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -40, height: 0, marginTop: 0 }}
      className="flex gap-3 rounded-xl border border-white/5 bg-ink-900/40 p-2.5"
    >
      <button type="button" onClick={open} className="shrink-0" aria-label={`Open ${meta.title}`}>
        <img src={meta.cover} alt="" referrerPolicy="no-referrer" className={'aspect-[2/3] w-14 rounded object-cover shadow-slab ' + (entry.read ? 'opacity-50 grayscale' : '')} />
      </button>
      <div className="min-w-0 flex-1">
        <button type="button" onClick={open} className="block max-w-full truncate text-left font-heading font-bold text-paper hover:text-accent">
          {meta.title}
        </button>
        <p className="truncate text-xs text-paper/50 capitalize">{meta.subtitle}</p>
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            onClick={() => markRead(entry.id, !entry.read)}
            className={'flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ' + (entry.read ? 'border-accent text-accent' : 'border-white/10 text-paper/70 hover:border-accent')}
          >
            <Check className="size-3" /> {entry.read ? 'Read' : 'Mark read'}
          </button>
          <button type="button" onClick={() => remove(entry.id)} className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-paper/60 hover:border-red-500 hover:text-red-400">
            Remove
          </button>
        </div>
      </div>
    </motion.li>
  );
}
