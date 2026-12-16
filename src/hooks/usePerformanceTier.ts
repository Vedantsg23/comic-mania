import { useEffect, useState } from 'react';

export type PerfTier = 'high' | 'medium' | 'low';

/**
 * Coarse device capability check used to pick DPR, post-processing and particle counts.
 * The R3F <PerformanceMonitor> refines this at runtime in Step 3.
 */
export function detectPerformanceTier(): PerfTier {
  if (typeof window === 'undefined') return 'medium';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency ?? 4;
  const memory = nav.deviceMemory ?? 4;
  const coarse = window.matchMedia('(pointer: coarse)').matches;

  let webgl2 = false;
  try {
    webgl2 = !!document.createElement('canvas').getContext('webgl2');
  } catch {
    webgl2 = false;
  }

  if (!webgl2 || reducedMotion || cores <= 2 || memory <= 2) return 'low';
  if (coarse || cores <= 4 || memory <= 4) return 'medium';
  return 'high';
}

/** True if the browser can create a WebGL2 context. */
export function hasWebGL2(): boolean {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Whether to run the full WebGL experience (hero flight + 3D vault) at all. */
export function canRun3D(): boolean {
  return typeof window !== 'undefined' && hasWebGL2() && !prefersReducedMotion();
}

export function usePerformanceTier(): PerfTier {
  const [tier] = useState<PerfTier>(detectPerformanceTier);
  useEffect(() => {
    document.documentElement.dataset.perf = tier;
  }, [tier]);
  return tier;
}
