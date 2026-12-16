import { Suspense, useRef, useState, type ReactNode } from 'react';
import { advance, Canvas } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { Bloom, ChromaticAberration, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import * as THREE from 'three';
import { useInView } from '@/hooks/useInView';
import type { PerfTier } from '@/hooks/usePerformanceTier';
import { INK } from '@/styles/tokens';
import { CAPTURE_MODE, heroProgress } from '@/utils/heroProgress';

// `?capture`: the README recorder steps frames itself with a fixed timestep, so the GIFs
// play back smoothly regardless of how slowly the headless GPU renders.
if (CAPTURE_MODE && typeof window !== 'undefined') {
  Object.assign(window, { __cmAdvance: (t: number) => advance(t, true), __cmHero: heroProgress });
}

export interface SceneEffects {
  bloom?: number;
  bloomThreshold?: number;
  vignette?: number;
  noise?: number;
  /** Ref whose .x/.y the scene can mutate each frame (e.g. speed-driven aberration). */
  aberration?: THREE.Vector2;
}

interface SceneContainerProps {
  children: ReactNode;
  tier: PerfTier;
  camera?: { fov?: number; position?: [number, number, number]; near?: number; far?: number };
  effects?: SceneEffects;
  className?: string;
  /** Accessible description of what the canvas shows. */
  label: string;
}

const DPR: Record<PerfTier, [number, number]> = {
  high: [1, 2],
  medium: [1, 1.5],
  low: [0.75, 1],
};

/**
 * Shared R3F canvas: tier-based DPR, adaptive resolution on frame drops, post-processing
 * (Bloom / Vignette / Noise / Chromatic aberration) and a frame loop that pauses while
 * the canvas is off-screen so the hero and vault never render at the same time.
 */
export function SceneContainer({ children, tier, camera, effects, className, label }: SceneContainerProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const inView = useInView(wrapRef, '100px');
  const [dpr, setDpr] = useState(CAPTURE_MODE ? 1 : DPR[tier][1]);
  const [effectsOn, setEffectsOn] = useState(tier !== 'low');

  return (
    <div ref={wrapRef} className={className} role="img" aria-label={label}>
      <Canvas
        frameloop={CAPTURE_MODE || !inView ? 'never' : 'always'}
        dpr={dpr}
        camera={{ fov: 55, near: 0.1, far: 400, position: [0, 0, 10], ...camera }}
        gl={{ antialias: !effectsOn, powerPreference: 'high-performance', alpha: false, stencil: false }}
        onCreated={({ gl, scene }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
          scene.background = new THREE.Color(INK[900]);
        }}
      >
        {!CAPTURE_MODE && <PerformanceMonitor
          bounds={() => [45, 58]}
          flipflops={3}
          onDecline={() => {
            setDpr((d) => Math.max(DPR[tier][0], d - 0.25));
          }}
          onIncline={() => setDpr((d) => Math.min(DPR[tier][1], d + 0.25))}
          onFallback={() => {
            setDpr(DPR.low[1]);
            setEffectsOn(false);
          }}
        />}
        <Suspense fallback={null}>{children}</Suspense>
        {effectsOn && effects && (
          <EffectComposer multisampling={tier === 'high' ? 4 : 0} enableNormalPass={false}>
            <Bloom
              intensity={effects.bloom ?? 1}
              luminanceThreshold={effects.bloomThreshold ?? 0.55}
              luminanceSmoothing={0.2}
              mipmapBlur
            />
            <ChromaticAberration
              blendFunction={BlendFunction.NORMAL}
              offset={effects.aberration ?? new THREE.Vector2(0, 0)}
              radialModulation
              modulationOffset={0.3}
            />
            <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={CAPTURE_MODE ? 0 : (effects.noise ?? 0.25)} />
            <Vignette eskil={false} offset={0.25} darkness={effects.vignette ?? 0.75} />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
}
