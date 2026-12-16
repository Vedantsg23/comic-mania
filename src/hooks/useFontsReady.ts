import { useEffect, useState } from 'react';
import { ensureCoverFonts } from '@/utils/proceduralCover';

/** Resolves once the comic web fonts are loaded, so canvas covers render with the right typefaces. */
export function useFontsReady(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    void ensureCoverFonts().then(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, []);
  return ready;
}
