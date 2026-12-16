/**
 * Step 3: Scroll-driven superhero flight.
 *
 * A CatmullRomCurve3 "rollercoaster" rail runs through a halftone skyline. Scroll
 * progress (Lenis -> ScrollTrigger -> heroProgress.target) is damped into the camera's
 * position on the rail. The camera:
 *   - looks slightly ahead along the curve,
 *   - banks into turns (roll derived from how fast the tangent rotates),
 *   - widens its FOV and adds chromatic aberration with speed,
 *   - drifts with the pointer for parallax.
 * Floating comic panels, speed-lines, ink motes and a portal tunnel line the route.
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GLOBAL_COMICS } from '@/data/comics';
import { useUniverseStore } from '@/hooks/useUniverseTheme';
import type { PerfTier } from '@/hooks/usePerformanceTier';
import { UNIVERSE_THEMES } from '@/data/comics';
import { INK } from '@/styles/tokens';
import { heroProgress, MAX_DT } from '@/utils/heroProgress';
import { getCoverTexture, getDotTexture, getWindowTexture } from '@/utils/textures';
import { SceneContainer } from './SceneContainer';
import { MultiverseParticles, SpeedLines } from './MultiverseParticles';

const damp = THREE.MathUtils.damp;

/** Flight path control points: weaves, climbs and dives through the city, ending in the portal. */
const PATH_POINTS: [number, number, number][] = [
  [0, 7, 24],
  [0, 5, 4],
  [-9, 2.5, -22],
  [-2, 9, -46],
  [12, 4, -70],
  [15, 0.5, -92],
  [3, -1, -112],
  [-11, 4, -134],
  [-8, 12, -156],
  [5, 6, -178],
  [9, 2, -198],
  [2, 2, -218],
  [0, 2, -240],
  [0, 2, -275],
];

const PORTAL_START = 0.86;

function useFlightCurve() {
  return useMemo(
    () => new THREE.CatmullRomCurve3(PATH_POINTS.map((p) => new THREE.Vector3(...p)), false, 'centripetal', 0.5),
    [],
  );
}

/** Deterministic RNG so the city is identical on every visit. */
function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------------ camera rig

function CameraRig({ curve, aberration }: { curve: THREE.CatmullRomCurve3; aberration: THREE.Vector2 }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const pointer = useThree((s) => s.pointer);
  const light = useRef<THREE.PointLight>(null);
  const state = useMemo(
    () => ({
      roll: 0,
      px: 0,
      py: 0,
      pos: new THREE.Vector3(),
      ahead: new THREE.Vector3(),
      t1: new THREE.Vector3(),
      t2: new THREE.Vector3(),
      right: new THREE.Vector3(),
      up: new THREE.Vector3(),
      fwd: new THREE.Vector3(),
      color: new THREE.Color(),
    }),
    [],
  );

  useFrame((frame, rawDt) => {
    const dt = Math.min(rawDt, MAX_DT);
    const prev = heroProgress.current;
    heroProgress.current = damp(heroProgress.current, heroProgress.target, 3.2, dt);
    const instVel = (heroProgress.current - prev) / Math.max(dt, 1e-4);
    heroProgress.velocity = damp(heroProgress.velocity, instVel, 6, dt);
    const speed = Math.min(Math.abs(heroProgress.velocity), 0.6);

    const t = THREE.MathUtils.clamp(heroProgress.current, 0, 1) * 0.985 + 0.001;
    curve.getPointAt(t, state.pos);
    curve.getPointAt(Math.min(t + 0.012, 1), state.ahead);

    // Banking: y-component of tangent(t) x tangent(t + dt) measures turn rate and direction.
    curve.getTangentAt(t, state.t1);
    curve.getTangentAt(Math.min(t + 0.035, 1), state.t2);
    const turn = state.t1.z * state.t2.x - state.t1.x * state.t2.z;
    const targetRoll = THREE.MathUtils.clamp(turn * 3.2, -0.6, 0.6);
    state.roll = damp(state.roll, targetRoll, 3, dt);

    // Pointer parallax in camera space
    state.px = damp(state.px, pointer.x, 2.5, dt);
    state.py = damp(state.py, pointer.y, 2.5, dt);
    state.fwd.subVectors(state.ahead, state.pos).normalize();
    state.right.crossVectors(state.fwd, THREE.Object3D.DEFAULT_UP).normalize();
    state.up.crossVectors(state.right, state.fwd).normalize();

    // High-speed buffeting
    const shake = speed * 0.08;
    const time = frame.clock.elapsedTime;
    camera.position
      .copy(state.pos)
      .addScaledVector(state.right, state.px * 0.9 + Math.sin(time * 23) * shake)
      .addScaledVector(state.up, state.py * 0.5 + Math.cos(time * 19) * shake);
    camera.lookAt(state.ahead);
    camera.rotateZ(state.roll);

    const fov = 58 + speed * 38;
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = damp(camera.fov, fov, 5, dt);
      camera.updateProjectionMatrix();
    }
    aberration.set(speed * 0.006, speed * 0.004);

    if (light.current) {
      light.current.position.copy(camera.position).addScaledVector(state.fwd, 6);
      const u = useUniverseStore.getState();
      state.color.set(u.activeAccent ?? UNIVERSE_THEMES[u.universe].accentHex);
      light.current.color.lerp(state.color, 1 - Math.exp(-3 * dt));
    }
  });

  return <pointLight ref={light} intensity={60} distance={45} decay={1.6} />;
}

// ------------------------------------------------------------------ skyline

function Skyline({ curve, count }: { curve: THREE.CatmullRomCurve3; count: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const samples = useMemo(() => curve.getSpacedPoints(300), [curve]);

  const buildings = useMemo(() => {
    const rand = rng(1938);
    const out: { x: number; z: number; w: number; d: number; h: number; tint: number }[] = [];
    let guard = 0;
    while (out.length < count && guard++ < count * 20) {
      const x = (rand() - 0.5) * 140;
      const z = 40 - rand() * 330;
      const w = 3 + rand() * 6;
      const d = 3 + rand() * 6;
      // Keep the flight corridor clear (xz distance to nearest path sample)
      let min = Infinity;
      for (const s of samples) {
        const dx = s.x - x;
        const dz = s.z - z;
        const dd = dx * dx + dz * dz;
        if (dd < min) min = dd;
      }
      const clearance = Math.max(w, d) * 0.75 + 5;
      if (Math.sqrt(min) < clearance) continue;
      const nearFactor = THREE.MathUtils.clamp(1 - Math.sqrt(min) / 60, 0, 1);
      const h = 8 + rand() * 26 + nearFactor * 22 + (rand() > 0.93 ? 30 : 0);
      out.push({ x, z, w, d, h, tint: rand() });
    }
    return out;
  }, [count, samples]);

  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    buildings.forEach((b, i) => {
      o.position.set(b.x, -14 + b.h / 2, b.z);
      o.scale.set(b.w, b.h, b.d);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      c.setHSL(0.6 + b.tint * 0.12, 0.25, 0.08 + b.tint * 0.06);
      m.setColorAt(i, c);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [buildings]);

  const windows = useMemo(() => {
    const t = getWindowTexture().clone();
    t.repeat.set(1, 2);
    t.needsUpdate = true;
    return t;
  }, []);

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, buildings.length]} frustumCulled={false}>
      <boxGeometry />
      <meshStandardMaterial
        color="#ffffff"
        roughness={0.85}
        metalness={0.2}
        emissiveMap={windows}
        emissive="#ffcf8a"
        emissiveIntensity={1.6}
      />
    </instancedMesh>
  );
}

// ------------------------------------------------------------------ floating covers

function FloatingPanels({ curve, count }: { curve: THREE.CatmullRomCurve3; count: number }) {
  const comics = useMemo(() => {
    const featured = GLOBAL_COMICS.filter((c) => c.heroFeatured);
    const rest = GLOBAL_COMICS.filter((c) => !c.heroFeatured);
    return [...featured, ...rest].slice(0, count);
  }, [count]);

  const placements = useMemo(() => {
    const rand = rng(1966);
    const fwd = new THREE.Vector3();
    const right = new THREE.Vector3();
    return comics.map((comic, i) => {
      const t = 0.05 + (i / comics.length) * (PORTAL_START - 0.08);
      const p = curve.getPointAt(t);
      curve.getTangentAt(t, fwd);
      right.crossVectors(fwd, THREE.Object3D.DEFAULT_UP).normalize();
      const side = i % 2 === 0 ? 1 : -1;
      const pos = p
        .clone()
        .addScaledVector(right, side * (3.2 + rand() * 2.2))
        .add(new THREE.Vector3(0, (rand() - 0.4) * 3, 0));
      // Face back toward where the camera approaches from
      const lookFrom = curve.getPointAt(Math.max(t - 0.04, 0));
      return { comic, pos, lookFrom, tilt: (rand() - 0.5) * 0.5, phase: rand() * Math.PI * 2 };
    });
  }, [comics, curve]);

  return (
    <group>
      {placements.map(({ comic, pos, lookFrom, tilt, phase }) => (
        <FloatingPanel key={comic.id} comicIndex={GLOBAL_COMICS.indexOf(comic)} pos={pos} lookFrom={lookFrom} tilt={tilt} phase={phase} />
      ))}
    </group>
  );
}

function FloatingPanel({
  comicIndex,
  pos,
  lookFrom,
  tilt,
  phase,
}: {
  comicIndex: number;
  pos: THREE.Vector3;
  lookFrom: THREE.Vector3;
  tilt: number;
  phase: number;
}) {
  const ref = useRef<THREE.Group>(null);
  const comic = GLOBAL_COMICS[comicIndex]!;
  const tex = useMemo(() => getCoverTexture(comic), [comic]);

  useEffect(() => {
    const g = ref.current;
    if (!g) return;
    g.position.copy(pos);
    g.lookAt(lookFrom);
    g.rotateZ(tilt);
  }, [pos, lookFrom, tilt]);

  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.elapsedTime + phase;
    g.position.y = pos.y + Math.sin(t * 0.8) * 0.35;
    g.rotation.z = tilt + Math.sin(t * 0.5) * 0.05;
  });

  return (
    <group ref={ref}>
      {/* Ink border (comic panel frame) */}
      <mesh position={[0, 0, -0.03]}>
        <planeGeometry args={[2.35, 3.5]} />
        <meshBasicMaterial color="#000" />
      </mesh>
      <mesh>
        <planeGeometry args={[2.1, 3.25]} />
        <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.55} roughness={0.4} />
      </mesh>
      {/* Accent glow card behind for bloom */}
      <mesh position={[0, 0, -0.06]}>
        <planeGeometry args={[2.7, 3.85]} />
        <meshBasicMaterial color={comic.theme.glowHex} transparent opacity={0.35} toneMapped={false} />
      </mesh>
    </group>
  );
}

// ------------------------------------------------------------------ portal tunnel

function PortalTunnel({ curve }: { curve: THREE.CatmullRomCurve3 }) {
  const group = useRef<THREE.Group>(null);
  const rings = useMemo(() => {
    const out: { pos: THREE.Vector3; look: THREE.Vector3; r: number }[] = [];
    const n = 16;
    for (let i = 0; i < n; i++) {
      const t = PORTAL_START + (i / (n - 1)) * (0.995 - PORTAL_START);
      out.push({ pos: curve.getPointAt(t), look: curve.getPointAt(Math.min(t + 0.01, 1)), r: 5.5 - i * 0.18 });
    }
    return out;
  }, [curve]);
  const mats = useRef<THREE.MeshBasicMaterial[]>([]);
  const color = useMemo(() => new THREE.Color(), []);

  useFrame(({ clock }, dt) => {
    const g = group.current;
    if (!g) return;
    g.children.forEach((child, i) => {
      child.rotation.z += dt * (i % 2 ? 0.6 : -0.4);
    });
    const u = useUniverseStore.getState();
    color.set(UNIVERSE_THEMES[u.universe].accentHex);
    mats.current.forEach((m, i) => {
      m.color.lerp(color, 1 - Math.exp(-3 * dt));
      m.opacity = 0.55 + Math.sin(clock.elapsedTime * 3 + i * 0.6) * 0.25;
    });
  });

  return (
    <group ref={group}>
      {rings.map((r, i) => (
        <mesh
          key={i}
          position={r.pos}
          onUpdate={(m) => {
            m.lookAt(r.look);
          }}
        >
          <torusGeometry args={[r.r, i % 3 === 0 ? 0.12 : 0.05, 8, 96]} />
          <meshBasicMaterial
            ref={(m) => {
              if (m) mats.current[i] = m;
            }}
            color="#F43F5E"
            transparent
            toneMapped={false}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}
      {/* White-out disc: the camera flies into it as the hero hands over to the vault */}
      <mesh position={curve.getPointAt(1)}>
        <circleGeometry args={[7, 48]} />
        <meshBasicMaterial color="#FFF5E1" toneMapped={false} />
      </mesh>
    </group>
  );
}

// ------------------------------------------------------------------ backdrop

function HalftoneMoon() {
  const tex = useMemo(() => {
    const s = 512;
    const c = document.createElement('canvas');
    c.width = c.height = s;
    const ctx = c.getContext('2d')!;
    const step = 9;
    for (let y = 0; y < s; y += step) {
      for (let x = 0; x < s; x += step) {
        const d = Math.hypot(x - s / 2, y - s / 2) / (s / 2);
        if (d > 1) continue;
        const r = (1 - d * d) * step * 0.5 + 0.8;
        ctx.fillStyle = '#FFF5E1';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  return (
    <mesh position={[40, 70, -330]}>
      <planeGeometry args={[110, 110]} />
      <meshBasicMaterial map={tex} transparent fog={false} toneMapped={false} opacity={0.9} />
    </mesh>
  );
}

function Ground() {
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, -14, -120]}>
      <planeGeometry args={[400, 500]} />
      <meshStandardMaterial color={INK[850]} roughness={0.35} metalness={0.6} />
    </mesh>
  );
}

function SceneLighting() {
  const amb = useRef<THREE.HemisphereLight>(null);
  const color = useMemo(() => new THREE.Color(), []);
  useFrame((_, dt) => {
    if (!amb.current) return;
    const u = useUniverseStore.getState();
    color.set(UNIVERSE_THEMES[u.universe].accentSoftHex);
    amb.current.groundColor.lerp(color, 1 - Math.exp(-2 * dt));
  });
  return (
    <>
      <fog attach="fog" args={[INK[900], 25, 150]} />
      <hemisphereLight ref={amb} args={['#8fa3ff', '#7c3aed', 0.55]} />
      <directionalLight position={[40, 80, -200]} intensity={1.4} color="#cfd8ff" />
    </>
  );
}

// ------------------------------------------------------------------ public component

const COUNTS: Record<PerfTier, { buildings: number; panels: number; motes: number; lines: number }> = {
  high: { buildings: 520, panels: 16, motes: 2400, lines: 110 },
  medium: { buildings: 320, panels: 12, motes: 1200, lines: 70 },
  low: { buildings: 160, panels: 8, motes: 500, lines: 30 },
};

export default function HeroFlightCanvas({ tier, className }: { tier: PerfTier; className?: string }) {
  const aberration = useMemo(() => new THREE.Vector2(0, 0), []);
  const n = COUNTS[tier];

  return (
    <SceneContainer
      tier={tier}
      className={className}
      label="A camera flies through a night-time comic book city past floating comic covers into a glowing portal."
      camera={{ fov: 58, position: [0, 7, 24], far: 600 }}
      effects={{ bloom: 1.25, bloomThreshold: 0.6, vignette: 0.8, noise: 0.3, aberration }}
    >
      <FlightWorld counts={n} aberration={aberration} />
    </SceneContainer>
  );
}

function FlightWorld({
  counts,
  aberration,
}: {
  counts: (typeof COUNTS)[PerfTier];
  aberration: THREE.Vector2;
}) {
  const curve = useFlightCurve();
  // Touch the dot texture early so the first frame doesn't hitch.
  useMemo(() => getDotTexture(), []);
  return (
    <>
      <SceneLighting />
      <CameraRig curve={curve} aberration={aberration} />
      <HalftoneMoon />
      <Ground />
      <Skyline curve={curve} count={counts.buildings} />
      <FloatingPanels curve={curve} count={counts.panels} />
      <PortalTunnel curve={curve} />
      <MultiverseParticles curve={curve} count={counts.motes} />
      <SpeedLines count={counts.lines} />
    </>
  );
}
