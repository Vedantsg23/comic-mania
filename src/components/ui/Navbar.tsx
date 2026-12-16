import { useEffect, useRef, useState } from 'react';
import { LayoutGroup, motion } from 'framer-motion';
import { Bookmark, Library, Search, X } from 'lucide-react';
import clsx from 'clsx';
import { countByUniverse, UNIVERSE_FILTERS, UNIVERSE_THEMES } from '@/data/comics';
import { useUniverseTheme } from '@/hooks/useUniverseTheme';
import { usePullList } from '@/hooks/usePullList';
import { useVaultStore } from '@/hooks/useVaultStore';
import { useLenis } from '@/components/layout/SmoothScrollProvider';

const COUNTS = countByUniverse();

/** Sticky glass navbar: universe filter pills, instant search (⌘K / Ctrl+K) and the Pull List counter. */
export function Navbar() {
  const { universe, setUniverse } = useUniverseTheme();
  const query = useVaultStore((s) => s.query);
  const setQuery = useVaultStore((s) => s.setQuery);
  const pulled = usePullList((s) => s.entries.length);
  const setPullOpen = usePullList((s) => s.setOpen);
  const lenis = useLenis();
  const inputRef = useRef<HTMLInputElement>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const goTo = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: 0, duration: 1.6 });
    else el.scrollIntoView({ behavior: 'smooth' });
  };

  const goToVault = () => {
    const el = document.getElementById('vault');
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: 0, duration: 1.6 });
    else el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header
      className={clsx(
        'fixed inset-x-0 top-0 z-40 transition-[background,border-color] duration-500',
        scrolled ? 'glass border-x-0 border-t-0' : 'border-b border-transparent bg-transparent',
      )}
    >
      <div className="mx-auto flex h-(--cm-nav-h) max-w-7xl items-center gap-3 px-4 sm:px-6">
        <a href="#top" className="shrink-0 font-comic text-2xl text-paper text-accent-shadow sm:text-3xl">
          Comic<span className="text-accent">Mania</span>
        </a>

        <LayoutGroup id="nav-pills">
          <nav aria-label="Universe filter" className="mx-auto hidden items-center gap-1 lg:flex">
            {UNIVERSE_FILTERS.map((u) => (
              <Pill key={u} u={u} active={u === universe} onClick={() => setUniverse(u)} />
            ))}
          </nav>
        </LayoutGroup>

        <label className="relative ml-auto hidden w-60 md:block lg:ml-0">
          <span className="sr-only">Search comics</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-paper/50" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && goToVault()}
            placeholder="Search…"
            className="w-full rounded-full border border-white/10 bg-ink-800/80 py-2 pr-14 pl-9 text-sm placeholder:text-paper/40 focus:border-accent focus:outline-none"
          />
          {query ? (
            <button type="button" aria-label="Clear search" onClick={() => setQuery('')} className="absolute top-1/2 right-3 -translate-y-1/2 text-paper/60 hover:text-paper">
              <X className="size-4" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 font-mono text-[10px] text-paper/40">⌘K</kbd>
          )}
        </label>

        <button
          type="button"
          onClick={() => goTo('library')}
          className="ml-auto flex shrink-0 items-center gap-2 rounded-full border border-white/10 bg-ink-900/40 px-3 py-2 text-sm font-semibold transition-colors hover:border-accent md:ml-0 sm:px-4"
        >
          <Library className="size-4 text-accent" />
          <span className="hidden sm:inline">Library</span>
        </button>

        <button
          type="button"
          onClick={() => setPullOpen(true)}
          className="flex shrink-0 items-center gap-2 rounded-full border border-white/10 bg-ink-900/40 px-3 py-2 text-sm font-semibold transition-colors hover:border-accent sm:px-4"
        >
          <Bookmark className="size-4 text-accent" />
          <span className="hidden sm:inline">Pull List</span>
          <motion.span
            key={pulled}
            initial={{ scale: 1.6 }}
            animate={{ scale: 1 }}
            className="rounded-full bg-accent px-2 text-xs font-bold text-black"
          >
            {pulled}
          </motion.span>
        </button>
      </div>

      {/* Mobile / tablet: scrollable pills + search row */}
      <div className="flex flex-col gap-2 px-4 pb-3 lg:hidden">
        <LayoutGroup id="nav-pills-mobile">
          <nav aria-label="Universe filter" className="-mx-1 flex gap-1 overflow-x-auto px-1 [scrollbar-width:none]">
            {UNIVERSE_FILTERS.map((u) => (
              <Pill key={u} u={u} active={u === universe} onClick={() => setUniverse(u)} compact />
            ))}
          </nav>
        </LayoutGroup>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search titles, creators, tags…"
          aria-label="Search comics"
          className="w-full rounded-full border border-white/10 bg-ink-800/80 px-4 py-2 text-sm placeholder:text-paper/40 focus:border-accent focus:outline-none md:hidden"
        />
      </div>
    </header>
  );
}

function Pill({ u, active, onClick, compact }: { u: (typeof UNIVERSE_FILTERS)[number]; active: boolean; onClick: () => void; compact?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={clsx(
        'relative shrink-0 rounded-full font-heading font-bold tracking-wide uppercase transition-colors',
        compact ? 'px-3.5 py-1.5 text-xs' : 'px-4 py-2 text-xs',
        active ? 'text-black' : 'text-paper/70 hover:text-paper',
      )}
    >
      {active && (
        <motion.span
          layoutId="universe-pill"
          className="absolute inset-0 rounded-full"
          style={{ background: UNIVERSE_THEMES[u].accentHex }}
          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
        />
      )}
      <span className="relative">
        {UNIVERSE_THEMES[u].shortLabel}
        <span className="ml-1 opacity-60">{COUNTS[u]}</span>
      </span>
    </button>
  );
}
