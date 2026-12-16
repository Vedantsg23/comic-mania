import { useMemo } from 'react';
import { filterByUniverse, searchComics } from '@/data/comics';
import { useUniverseStore } from '@/hooks/useUniverseTheme';
import { useVaultStore } from '@/hooks/useVaultStore';
import type { ComicIssue } from '@/types/comic';

/** Issues currently shown in the vault: universe filter + search query. */
export function useVisibleComics(): ComicIssue[] {
  const universe = useUniverseStore((s) => s.universe);
  const query = useVaultStore((s) => s.query);
  return useMemo(() => searchComics(query, filterByUniverse(universe)), [universe, query]);
}
