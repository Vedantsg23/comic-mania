import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { UNIVERSE_THEMES } from '@/data/comics';
import { useUniverseStore } from '@/hooks/useUniverseTheme';
import { heroProgress, MAX_DT } from '@/utils/heroProgress';
import { getDotTexture } from '@/utils/textures';

/** Halftone "ink motes" scattered in a tube around a curve, gently drifting. */
export function MultiverseParticles({
  curve,
  count,
  radius = 22,
}: {
  curve?: THREE.Curve<THREE.Vector3>;
  count: number;
  radius?: number;
}) {
  const points = useRef<THREE.Points>(null);
  const mat = useRef<THREE.PointsMaterial>(null);
  const color = useMemo(() => new THREE.Color(), []);

  const geometry = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const v = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      if (curve) curve.getPointAt(Math.random(), v);
      else v.set(0, 0, 0);
      const r = 2 + Math.random() * radius;
      const a = Math.random() * Math.PI * 2;
      pos[i * 3] = v.x + Math.cos(a) * r;
      pos[i * 3 + 1] = v.y + Math.sin(a) * r * 0.6;
      pos[i * 3 + 2] = v.z + (Math.random() - 0.5) * 8;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, [count, curve, radius]);

  useFrame(({ clock }, dt) => {
    if (points.current) points.current.position.y = Math.sin(clock.elapsedTime * 0.3) * 0.6;
    if (mat.current) {
      const u = useUniverseStore.getState();
      color.set(UNIVERSE_THEMES[u.universe].accentHex);
      mat.current.color.lerp(color, 1 - Math.exp(-2 * dt));
    }
  });

  return (
    <points ref={points} geometry={geometry} frustumCulled={false}>
      <pointsMaterial
        ref={mat}
        size={0.32}
        map={getDotTexture()}
        transparent
        opacity={0.85}
        depthWrite={false}
        sizeAttenuation
        blending={THREE.AdditiveBlending}
        toneMapped={false}
        color="#F43F5E"
      />
    </points>
  );
}

/**
 * Speed-lines locked to the camera. They stream past faster (and stretch longer) as
 * scroll velocity rises, so a quick flick of the wheel feels like a superhero burst.
 */
export function SpeedLines({ count }: { count: number }) {
  const camera = useThree((s) => s.camera);
  const group = useRef<THREE.Group>(null);
  const mesh = useRef<THREE.InstancedMesh>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const color = useMemo(() => new THREE.Color(), []);
  const lines = useMemo(
    () =>
      Array.from({ length: count }, () => {
        const a = Math.random() * Math.PI * 2;
        const r = 1.6 + Math.random() * 6;
        return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.7, z: -Math.random() * 60, s: 0.6 + Math.random() * 0.8 };
      }),
    [count],
  );
  const o = useMemo(() => new THREE.Object3D(), []);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, MAX_DT);
    const g = group.current;
    const m = mesh.current;
    if (!g || !m) return;
    g.position.copy(camera.position);
    g.quaternion.copy(camera.quaternion);
    const speed = Math.min(Math.abs(heroProgress.velocity), 0.6);
    const travel = (6 + speed * 260) * dt;
    const len = 0.6 + speed * 40;
    lines.forEach((l, i) => {
      l.z += travel * l.s;
      if (l.z > 4) l.z -= 64;
      o.position.set(l.x, l.y, l.z);
      o.scale.set(0.02, 0.02, len * l.s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    if (mat.current) {
      mat.current.opacity = 0.12 + speed * 1.4;
      const u = useUniverseStore.getState();
      color.set(UNIVERSE_THEMES[u.universe].accentHex);
      mat.current.color.lerp(color, 1 - Math.exp(-3 * dt));
    }
  });

  return (
    <group ref={group}>
      <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
        <boxGeometry />
        <meshBasicMaterial
          ref={mat}
          color="#F43F5E"
          transparent
          opacity={0.2}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </instancedMesh>
    </group>
  );
}
