/**
 * Shared mutable scroll state for the hero flight. Written by ScrollTrigger, read every
 * frame by the camera rig and the overlay. Kept outside React to avoid re-renders at 60fps.
 */
export const heroProgress = {
  /** Raw ScrollTrigger progress 0..1. */
  target: 0,
  /** Damped progress the camera actually uses. */
  current: 0,
  /** Signed scroll velocity (progress units / second), damped. */
  velocity: 0,
};

/**
 * `?capture` in the URL makes the 3D scenes tolerate very low frame rates (used to record
 * the README GIFs in a headless browser). Has no effect in normal use.
 */
export const CAPTURE_MODE = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('capture');
export const MAX_DT = CAPTURE_MODE ? 0.5 : 1 / 20;
