/**
 * Step 4: Interactive 3D comic vault.
 *
 * Slabs sit on a rotating cylinder. Drag (mouse or touch), horizontal wheel, arrow keys or
 * the prev/next buttons spin the ring with inertia, then it snaps to the nearest issue.
 * Hover tilts a slab toward the pointer; clicking flies the camera to it, spins the slab
 * and opens the detail drawer. Universe filters and search reflow the ring.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { MAX_DT } from '@/utils/heroProgress';
import { ChevronLeft, ChevronRight, Hand } from 'lucide-react';
import { GLOBAL_COMICS, UNIVERSE_THEMES } from '@/data/comics';
import { useVisibleComics } from '@/hooks/useVisibleComics';
import { useUniverseStore } from '@/hooks/useUniverseTheme';
import { useVaultStore } from '@/hooks/useVaultStore';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import type { PerfTier } from '@/hooks/usePerformanceTier';
import type { ComicIssue } from '@/types/comic';
import { ComicSlabMesh, SLAB, type SlabPlacement } from './ComicSlabMesh';
import { MultiverseParticles } from './MultiverseParticles';
import { SceneContainer } from './SceneContainer';

const damp = THREE.MathUtils.damp;
const TAU = Math.PI * 2;

/** Mutable interaction state shared by the DOM gesture layer and the R3F frame loop. */
interface Controls {
  rot: number;
  targetRot: number;
  velocity: number;
  dragging: boolean;
  dragDistance: number;
  lastInteraction: number;
  hovering: boolean;
}

interface RingLayout {
  angles: Map<string, number>;
  radius: number;
  order: ComicIssue[];
}

function computeLayout(visible: ComicIssue[]): RingLayout {
  const n = visible.length;
  const spacing = SLAB.caseW * 1.32;
  const minRadius = 6.2;
  const fullRing = n * spacing >= TAU * minRadius;
  const radius = fullRing ? (n * spacing) / TAU : minRadius;
  const step = fullRing ? TAU / Math.max(n, 1) : spacing / radius;
  const angles = new Map<string, number>();
  visible.forEach((c, i) => {
    const a = fullRing ? i * step : (i - (n - 1) / 2) * step;
    angles.set(c.id, a);
  });
  return { angles, radius, order: visible };
}

/** Rotation that brings `angle` to the front, choosing the equivalent closest to `from`. */
function frontRotation(angle: number, from: number): number {
  const base = -angle;
  return base + Math.round((from - base) / TAU) * TAU;
}


// ------------------------------------------------------------------ scene

function VaultScene({
  layout,
  controls,
  isDesktop,
  tier,
  onFrontChange,
}: {
  layout: RingLayout;
  controls: Controls;
  isDesktop: boolean;
  tier: PerfTier;
  onFrontChange: (id: string | null) => void;
}) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const ring = useRef<THREE.Group>(null);
  const accentLight = useRef<THREE.SpotLight>(null);
  const rimLight = useRef<THREE.PointLight>(null);
  const haloMat = useRef<THREE.MeshBasicMaterial>(null);
  const selectedId = useVaultStore((s) => s.selectedId);
  const select = useVaultStore((s) => s.select);
  const setActiveAccent = useUniverseStore((s) => s.setActiveAccent);
  const frontRef = useRef<string | null>(null);
  // Start already aimed at the overview pose so the first frames are framed correctly.
  const look = useMemo(() => new THREE.Vector3(0, -1, 0), []); // eslint-disable-line react-hooks/exhaustive-deps
  const camTarget = useMemo(() => new THREE.Vector3(), []);
  const lookTarget = useMemo(() => new THREE.Vector3(), []);
  const color = useMemo(() => new THREE.Color(), []);

  // Bring the selected issue to the front
  useEffect(() => {
    if (!selectedId) return;
    const a = layout.angles.get(selectedId);
    if (a === undefined) return;
    controls.targetRot = frontRotation(a, controls.rot);
    controls.velocity = 0;
  }, [selectedId, layout, controls]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, MAX_DT);
    const now = performance.now();
    const R = layout.radius;

    // --- ring rotation: inertia -> snap -> idle drift
    if (!controls.dragging && !selectedId) {
      if (Math.abs(controls.velocity) > 0.0004) {
        controls.targetRot += controls.velocity;
        controls.velocity *= Math.pow(0.9, dt * 60);
      } else if (now - controls.lastInteraction > 5000 && !controls.hovering) {
        controls.targetRot -= dt * 0.05; // idle drift
      } else if (layout.order.length) {
        // snap to nearest issue
        let best = controls.targetRot;
        let bestD = Infinity;
        for (const a of layout.angles.values()) {
          const r = frontRotation(a, controls.targetRot);
          const d = Math.abs(r - controls.targetRot);
          if (d < bestD) {
            bestD = d;
            best = r;
          }
        }
        controls.targetRot = damp(controls.targetRot, best, 6, dt);
      }
    }
    controls.rot = damp(controls.rot, controls.targetRot, controls.dragging ? 14 : 5, dt);
    if (ring.current) ring.current.rotation.y = controls.rot;

    // --- which issue faces the camera?
    let frontId: string | null = null;
    let bestCos = -Infinity;
    for (const [id, a] of layout.angles) {
      const cos = Math.cos(a + controls.rot);
      if (cos > bestCos) {
        bestCos = cos;
        frontId = id;
      }
    }
    if (frontId !== frontRef.current) {
      frontRef.current = frontId;
      onFrontChange(frontId);
    }

    // --- camera: overview vs focused on the selected slab
    const aspect = size.width / Math.max(size.height, 1);
    const fit = 1 / Math.min(1, aspect * 0.9); // pull back on portrait screens
    if (selectedId) {
      if (isDesktop) {
        camTarget.set(1.45, 0.1, R + 7);
        lookTarget.set(1.45, 0.05, R);
      } else {
        camTarget.set(0, -1.7, R + 5.6 * fit);
        lookTarget.set(0, -1.7, R);
      }
    } else {
      camTarget.set(0, 2.6, R + 10 * fit);
      lookTarget.set(0, -1, 0);
    }
    const k = selectedId ? 3.2 : 2.4;
    camera.position.x = damp(camera.position.x, camTarget.x, k, dt);
    camera.position.y = damp(camera.position.y, camTarget.y, k, dt);
    camera.position.z = damp(camera.position.z, camTarget.z, k, dt);
    look.x = damp(look.x, lookTarget.x, k, dt);
    look.y = damp(look.y, lookTarget.y, k, dt);
    look.z = damp(look.z, lookTarget.z, k, dt);
    camera.lookAt(look);

    // --- theme lights follow the universe / hovered issue
    const u = useUniverseStore.getState();
    color.set(u.activeAccent ?? UNIVERSE_THEMES[u.universe].accentHex);
    const lerp = 1 - Math.exp(-3 * dt);
    accentLight.current?.color.lerp(color, lerp);
    rimLight.current?.color.lerp(color, lerp);
    haloMat.current?.color.lerp(color, lerp);
    if (accentLight.current) accentLight.current.target.position.set(0, 0, R);
  });

  const onSelect = useCallback(
    (c: ComicIssue) => {
      controls.lastInteraction = performance.now();
      select(selectedId === c.id ? null : c.id);
    },
    [controls, select, selectedId],
  );

  const onHover = useCallback(
    (c: ComicIssue | null) => {
      controls.hovering = !!c;
      if (!useVaultStore.getState().selectedId) setActiveAccent(c ? c.theme.glowHex : null);
    },
    [controls, setActiveAccent],
  );

  const wasDrag = useCallback(() => controls.dragDistance > 6, [controls]);

  return (
    <>
      <fog attach="fog" args={['#07070A', 9, 26 + layout.radius]} />
      <ambientLight intensity={0.35} />
      <spotLight ref={accentLight} position={[0, 7, layout.radius + 5]} angle={0.6} penumbra={0.8} intensity={120} distance={30} />
      <pointLight ref={rimLight} position={[0, 2, layout.radius - 3]} intensity={25} distance={14} />
      <directionalLight position={[-6, 8, 10]} intensity={0.8} />

      {/* Studio reflections for the acrylic + foil (local Lightformers, no HDRI download) */}
      <Environment resolution={tier === 'high' ? 256 : 128} frames={1}>
        <Lightformer form="rect" intensity={3} position={[0, 5, 6]} scale={[10, 1.5, 1]} />
        <Lightformer form="rect" intensity={2} position={[-6, 1, 3]} rotation-y={Math.PI / 2.5} scale={[6, 3, 1]} />
        <Lightformer form="ring" intensity={2.5} color="#ff6b9a" position={[6, 2, 2]} scale={2.5} />
        <Lightformer form="rect" intensity={1.2} color="#7c9cff" position={[0, -3, 4]} scale={[8, 1, 1]} />
      </Environment>

      <group ref={ring} position={[0, 0, 0]}>
        {GLOBAL_COMICS.map((comic) => {
          const angle = layout.angles.get(comic.id);
          const placement: SlabPlacement = { angle: angle ?? null, radius: layout.radius };
          return (
            <ComicSlabMesh
              key={comic.id}
              comic={comic}
              placement={placement}
              selected={selectedId === comic.id}
              dimmed={!!selectedId && selectedId !== comic.id}
              onSelect={onSelect}
              onHover={onHover}
              wasDrag={wasDrag}
            />
          );
        })}
      </group>

      {/* Floor: glossy ink with an accent halo ring */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -SLAB.caseH / 2 - 0.35, 0]}>
        <circleGeometry args={[layout.radius + 14, 96]} />
        <meshStandardMaterial color="#0a0a0f" roughness={0.25} metalness={0.7} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, -SLAB.caseH / 2 - 0.33, 0]}>
        <ringGeometry args={[layout.radius - 0.05, layout.radius + 0.05, 160]} />
        <meshBasicMaterial ref={haloMat} color="#F43F5E" toneMapped={false} transparent opacity={0.8} />
      </mesh>

      <MultiverseParticles count={tier === 'low' ? 250 : 700} radius={layout.radius + 10} />
    </>
  );
}

// ------------------------------------------------------------------ public component

export default function ComicVault3D({ tier, className }: { tier: PerfTier; className?: string }) {
  const visible = useVisibleComics();
  const layout = useMemo(() => computeLayout(visible), [visible]);
  const isDesktop = useMediaQuery('(min-width: 768px)');
  const selectedId = useVaultStore((s) => s.selectedId);
  const select = useVaultStore((s) => s.select);
  const [frontId, setFrontId] = useState<string | null>(null);
  const controls = useRef<Controls>({
    rot: 0,
    targetRot: 0,
    velocity: 0,
    dragging: false,
    dragDistance: 0,
    lastInteraction: 0,
    hovering: false,
  }).current;
  const lastX = useRef(0);

  // Reflow sweep when the filter/search changes; drop a selection that's no longer visible.
  const firstLayout = useRef(true);
  useEffect(() => {
    if (firstLayout.current) {
      firstLayout.current = false;
      return;
    }
    controls.rot += 1.1;
    controls.targetRot = 0;
    controls.velocity = 0;
    controls.lastInteraction = performance.now();
    const sel = useVaultStore.getState().selectedId;
    if (sel && !layout.angles.has(sel)) select(null);
  }, [layout, controls, select]);

  const stepBy = useCallback(
    (dir: 1 | -1) => {
      if (!layout.order.length) return;
      const idx = Math.max(0, layout.order.findIndex((c) => c.id === (selectedId ?? frontId)));
      const next = layout.order[(idx + dir + layout.order.length) % layout.order.length]!;
      controls.lastInteraction = performance.now();
      if (selectedId) select(next.id);
      else controls.targetRot = frontRotation(layout.angles.get(next.id)!, controls.targetRot);
    },
    [layout, selectedId, frontId, select, controls],
  );

  const front = useMemo(() => GLOBAL_COMICS.find((c) => c.id === frontId) ?? null, [frontId]);

  return (
    <div
      className={'relative select-none ' + (className ?? '')}
      style={{ touchAction: 'pan-y' }}
      tabIndex={0}
      aria-roledescription="carousel"
      aria-label="3D comic vault. Use left and right arrow keys to browse and Enter to open an issue."
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') stepBy(1);
        else if (e.key === 'ArrowLeft') stepBy(-1);
        else if (e.key === 'Enter' && frontId && !selectedId) select(frontId);
        else if (e.key === 'Escape' && selectedId) select(null);
      }}
      onPointerDown={(e) => {
        controls.dragging = true;
        controls.dragDistance = 0;
        controls.velocity = 0;
        lastX.current = e.clientX;
      }}
      onPointerMove={(e) => {
        if (!controls.dragging) return;
        const dx = e.clientX - lastX.current;
        lastX.current = e.clientX;
        controls.dragDistance += Math.abs(dx);
        if (controls.dragDistance > 6) {
          if (useVaultStore.getState().selectedId) select(null);
          const k = 0.0055;
          controls.targetRot += dx * k;
          controls.velocity = dx * k * 0.9;
          controls.lastInteraction = performance.now();
        }
      }}
      onPointerUp={() => {
        controls.dragging = false;
      }}
      onPointerLeave={() => {
        controls.dragging = false;
      }}
      onPointerCancel={() => {
        controls.dragging = false;
      }}
      onWheel={(e) => {
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
          controls.targetRot -= e.deltaX * 0.003;
          controls.lastInteraction = performance.now();
        }
      }}
    >
      <SceneContainer
        tier={tier}
        className="absolute inset-0"
        label="A rotating ring of comic books sealed in acrylic collector slabs."
        camera={{ fov: 40, position: [0, 2.6, layout.radius + 10 * (isDesktop ? 1 : 1.6)], far: 200 }}
        effects={{ bloom: 0.7, bloomThreshold: 0.75, vignette: 0.7, noise: 0.18 }}
      >
        <VaultScene layout={layout} controls={controls} isDesktop={isDesktop} tier={tier} onFrontChange={setFrontId} />
      </SceneContainer>

      {/* Front-issue caption + controls */}
      <div
        className={
          'pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 pb-6 transition-opacity duration-500 ' +
          (selectedId ? 'opacity-0' : 'opacity-100')
        }
      >
        {front && (
          <div className="text-center">
            <p className="font-mono text-[11px] tracking-[0.3em] text-accent uppercase">
              {front.universe} · {front.releaseYear}
            </p>
            <p className="font-comic text-3xl text-paper text-ink-stroke sm:text-4xl">
              {front.title} <span className="text-accent">{front.issueNumber}</span>
            </p>
          </div>
        )}
        <div className="pointer-events-auto flex items-center gap-3">
          <button type="button" onClick={() => stepBy(-1)} aria-label="Previous issue" className="glass rounded-full p-3 hover:border-accent">
            <ChevronLeft className="size-5" />
          </button>
          <span className="hidden items-center gap-2 font-mono text-[11px] tracking-widest text-paper/60 uppercase sm:flex">
            <Hand className="size-4" /> Drag to spin · click to open
          </span>
          <button type="button" onClick={() => stepBy(1)} aria-label="Next issue" className="glass rounded-full p-3 hover:border-accent">
            <ChevronRight className="size-5" />
          </button>
        </div>
      </div>

      {visible.length === 0 && (
        <div className="absolute inset-0 grid place-items-center">
          <p className="font-comic text-3xl text-paper/70">No issues in this corner of the multiverse.</p>
        </div>
      )}

      {/* Screen-reader / keyboard list of issues */}
      <ul className="sr-only">
        {visible.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => select(c.id)}>
              Open {c.title} {c.issueNumber}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
