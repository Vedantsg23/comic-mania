/**
 * A single graded "slab": the comic sealed in an acrylic case with a grading label,
 * like a collector's CGC slab. Handles its own placement on the carousel, hover tilt
 * physics, selection flip and foil-specific materials.
 */
import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { MAX_DT } from '@/utils/heroProgress';
import type { ComicIssue, FoilEffect } from '@/types/comic';
import { getCoverTexture, getGlowTexture, getSlabLabelTexture } from '@/utils/textures';

const damp = THREE.MathUtils.damp;

export const SLAB = {
  coverW: 1.6,
  coverH: 1.6 * (10.25 / 6.625),
  caseW: 1.86,
  caseH: 3.3,
  caseD: 0.16,
  labelH: 0.42,
} as const;

const COVER_Y = -SLAB.caseH / 2 + 0.12 + SLAB.coverH / 2;
const LABEL_Y = SLAB.caseH / 2 - 0.08 - SLAB.labelH / 2;

export interface SlabPlacement {
  /** Angle on the ring; null hides the slab (filtered out). */
  angle: number | null;
  radius: number;
}

interface ComicSlabMeshProps {
  comic: ComicIssue;
  placement: SlabPlacement;
  selected: boolean;
  dimmed: boolean;
  onSelect: (comic: ComicIssue) => void;
  onHover: (comic: ComicIssue | null) => void;
  /** Returns true if the pointer gesture was a drag (suppresses the click). */
  wasDrag: () => boolean;
}

function coverMaterialProps(foil: FoilEffect): Partial<THREE.MeshPhysicalMaterialParameters> {
  switch (foil) {
    case 'holographic':
      return { roughness: 0.18, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 1, iridescenceIOR: 1.35, iridescenceThicknessMinimum: 120, iridescenceThicknessMaximum: 520 } as Partial<THREE.MeshPhysicalMaterialParameters>;
    case 'glossy':
      return { roughness: 0.28, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08 };
    case 'vintage-paper':
      return { roughness: 0.85, metalness: 0, sheen: 0.6, sheenColor: new THREE.Color('#e8d6a8'), sheenRoughness: 0.8 };
    case 'matte-ink':
    default:
      return { roughness: 0.7, metalness: 0.1, clearcoat: 0.2, clearcoatRoughness: 0.6 };
  }
}

export function ComicSlabMesh({ comic, placement, selected, dimmed, onSelect, onHover, wasDrag }: ComicSlabMeshProps) {
  const outer = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const glowMat = useRef<THREE.MeshBasicMaterial>(null);
  const caseMat = useRef<THREE.MeshPhysicalMaterial>(null);
  const coverMat = useRef<THREE.MeshPhysicalMaterial>(null);

  const cover = useMemo(() => getCoverTexture(comic), [comic]);
  const label = useMemo(() => getSlabLabelTexture(comic), [comic]);
  const coverProps = useMemo(() => coverMaterialProps(comic.coverArt.foilEffect), [comic.coverArt.foilEffect]);
  const glow = useMemo(() => new THREE.Color(comic.theme.glowHex), [comic.theme.glowHex]);

  const s = useMemo(
    () => ({
      hovered: false,
      tiltX: 0,
      tiltY: 0,
      targetTiltX: 0,
      targetTiltY: 0,
      angle: placement.angle ?? 0,
      spin: 0,
      targetSpin: 0,
      wasSelected: false,
      scale: 0.001,
      y: -6,
      local: new THREE.Vector3(),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, MAX_DT);
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;

    // --- placement on the ring (filter transitions animate through here)
    const visible = placement.angle !== null;
    if (visible) s.angle = damp(s.angle, placement.angle!, 5, dt);
    s.scale = damp(s.scale, visible ? 1 : 0.001, visible ? 6 : 9, dt);
    s.y = damp(s.y, visible ? 0 : -5, 5, dt);
    o.position.set(Math.sin(s.angle) * placement.radius, s.y, Math.cos(s.angle) * placement.radius);
    o.rotation.y = s.angle;
    o.scale.setScalar(s.scale);
    o.visible = s.scale > 0.01;

    // --- selection flip: one full turn when the slab becomes selected
    if (selected && !s.wasSelected) s.targetSpin += Math.PI * 2;
    s.wasSelected = selected;
    s.spin = damp(s.spin, s.targetSpin, 3.2, dt);

    // --- hover tilt physics (springy damping toward pointer-derived targets)
    const hoverK = s.hovered && !selected ? 1 : 0;
    s.tiltX = damp(s.tiltX, s.targetTiltX * hoverK, 8, dt);
    s.tiltY = damp(s.tiltY, s.targetTiltY * hoverK, 8, dt);
    i.rotation.set(s.tiltX, s.spin + s.tiltY, 0);
    i.position.z = damp(i.position.z, selected ? 0.9 : s.hovered ? 0.35 : 0, 6, dt);
    i.position.y = damp(i.position.y, selected ? 0.05 : s.hovered ? 0.12 : 0, 6, dt);

    if (glowMat.current) {
      glowMat.current.opacity = damp(glowMat.current.opacity, selected ? 0.55 : s.hovered ? 0.45 : 0, 6, dt);
    }
    const fade = dimmed ? 0.25 : 1;
    if (coverMat.current) {
      coverMat.current.opacity = damp(coverMat.current.opacity, fade, 5, dt);
    }
    if (caseMat.current) caseMat.current.opacity = damp(caseMat.current.opacity, dimmed ? 0.04 : 0.1, 5, dt);
  });

  const handleMove = (e: ThreeEvent<PointerEvent>) => {
    if (!inner.current) return;
    inner.current.worldToLocal(s.local.copy(e.point));
    const nx = THREE.MathUtils.clamp(s.local.x / (SLAB.caseW / 2), -1, 1);
    const ny = THREE.MathUtils.clamp(s.local.y / (SLAB.caseH / 2), -1, 1);
    s.targetTiltY = nx * 0.32;
    s.targetTiltX = -ny * 0.22;
  };

  return (
    <group ref={outer}>
      <group ref={inner}>
        <group
          onPointerOver={(e) => {
            e.stopPropagation();
            s.hovered = true;
            document.body.style.cursor = 'pointer';
            onHover(comic);
          }}
          onPointerOut={() => {
            s.hovered = false;
            s.targetTiltX = s.targetTiltY = 0;
            document.body.style.cursor = '';
            onHover(null);
          }}
          onPointerMove={handleMove}
          onClick={(e) => {
            e.stopPropagation();
            if (wasDrag()) return;
            onSelect(comic);
          }}
        >
          {/* Acrylic case */}
          <mesh castShadow>
            <boxGeometry args={[SLAB.caseW, SLAB.caseH, SLAB.caseD]} />
            <meshPhysicalMaterial
              ref={caseMat}
              color="#dfe7ff"
              roughness={0.04}
              metalness={0}
              clearcoat={1}
              clearcoatRoughness={0.02}
              transparent
              opacity={0.1}
              depthWrite={false}
            />
          </mesh>

          {/* Inner well (black backing behind the book) */}
          <mesh position={[0, 0, -0.02]}>
            <planeGeometry args={[SLAB.caseW - 0.1, SLAB.caseH - 0.1]} />
            <meshStandardMaterial color="#0b0b10" roughness={0.9} />
          </mesh>

          {/* Cover */}
          <mesh position={[0, COVER_Y, 0.02]}>
            <planeGeometry args={[SLAB.coverW, SLAB.coverH]} />
            <meshPhysicalMaterial ref={coverMat} map={cover} transparent {...coverProps} />
          </mesh>

          {/* Back cover (visible during the flip) */}
          <mesh position={[0, COVER_Y, -0.03]} rotation-y={Math.PI}>
            <planeGeometry args={[SLAB.coverW, SLAB.coverH]} />
            <meshStandardMaterial color={comic.theme.secondaryHex} roughness={0.6} />
          </mesh>

          {/* Grading label */}
          <mesh position={[0, LABEL_Y, 0.02]}>
            <planeGeometry args={[SLAB.coverW, SLAB.labelH]} />
            <meshStandardMaterial map={label} roughness={0.5} />
          </mesh>

          {/* Accent glow halo (feeds bloom) */}
          <mesh position={[0, 0, -0.1]}>
            <planeGeometry args={[SLAB.caseW + 1.4, SLAB.caseH + 1.6]} />
            <meshBasicMaterial ref={glowMat} color={glow} alphaMap={getGlowTexture()} transparent opacity={0} toneMapped={false} depthWrite={false} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
