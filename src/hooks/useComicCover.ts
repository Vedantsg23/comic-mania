import { useEffect, useMemo, useState } from 'react';
import type { ComicIssue } from '@/types/comic';
import { getProceduralCoverUrl, hasRealCover } from '@/utils/proceduralCover';

/**
 * DOM cover source: the real published cover when available, otherwise (or if it fails
 * to load) the procedural halftone cover. Pass ready=false to defer canvas drawing until fonts load.
 */
export function useComicCover(comic: ComicIssue, width = 360, ready = true): { src: string | undefined; onError: () => void } {
  const real = hasRealCover(comic);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [comic.id]);
  const procedural = useMemo(() => (ready && (!real || failed) ? getProceduralCoverUrl(comic, width) : undefined), [comic, width, ready, real, failed]);
  return { src: real && !failed ? comic.coverArt.imageUrl : procedural, onError: () => setFailed(true) };
}
