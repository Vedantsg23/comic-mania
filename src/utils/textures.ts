/**
 * Shared, cached THREE textures generated on <canvas>: comic covers, slab grading
 * labels, building window grids and soft halftone dots. Generated once per id and reused
 * by the hero flight and the vault so GPU uploads happen only once.
 */
import * as THREE from 'three';
import type { ComicIssue } from '@/types/comic';
import { generateProceduralCover, hasRealCover, resolveCoverSource } from '@/utils/proceduralCover';

const USE_COVER_IMAGES = import.meta.env.VITE_USE_COVER_IMAGES !== 'false';
const coverCache = new Map<string, THREE.Texture>();
const labelCache = new Map<string, THREE.Texture>();

function finish<T extends THREE.Texture>(tex: T, anisotropy = 8): T {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Cover texture: procedural immediately, swapped for the real published cover once it loads (CORS-enabled hosts). */
export function getCoverTexture(comic: ComicIssue): THREE.Texture {
  const cached = coverCache.get(comic.id);
  if (cached) return cached;
  const tex: THREE.Texture = finish(new THREE.Texture(generateProceduralCover(comic, { width: 512 })));
  coverCache.set(comic.id, tex);
  if (USE_COVER_IMAGES && hasRealCover(comic)) {
    void resolveCoverSource(comic).then((src) => {
      if (src instanceof HTMLImageElement) {
        // The real cover differs in size from the placeholder: free the GPU copy so it is
        // re-allocated at the new size instead of being partially overwritten.
        tex.dispose();
        tex.image = src;
        tex.needsUpdate = true;
      }
    });
  }
  return tex;
}

/** Drop cached covers (call after web fonts load so canvases redraw with the right typefaces). */
export function resetCoverTextures(): void {
  coverCache.forEach((t) => t.dispose());
  coverCache.clear();
}

/** Grading-label strip shown at the top of each acrylic slab (CGC-style). */
export function getSlabLabelTexture(comic: ComicIssue): THREE.Texture {
  const cached = labelCache.get(comic.id);
  if (cached) return cached;
  const w = 512;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#F5F1E6';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = comic.theme.primaryHex;
  ctx.fillRect(0, 0, w, 22);
  ctx.fillStyle = '#000';
  ctx.font = "700 14px 'Space Grotesk', Arial, sans-serif";
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.fillText(`COMIC MANIA VAULT · ${comic.universe.toUpperCase()}`, 12, 11);

  // Grade box (rating x2 => 10-point scale)
  const grade = Math.min(10, comic.rating * 2).toFixed(1);
  ctx.fillStyle = '#000';
  ctx.fillRect(w - 110, 30, 98, 88);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.font = "48px 'Bangers', Impact, sans-serif";
  ctx.fillText(grade, w - 61, 72);
  ctx.font = "700 11px 'Space Grotesk', Arial, sans-serif";
  ctx.fillText('VAULT GRADE', w - 61, 104);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#111';
  ctx.font = "30px 'Bangers', Impact, sans-serif";
  ctx.fillText(`${comic.title} ${comic.issueNumber}`.slice(0, 30), 14, 52);
  ctx.font = "600 15px 'Space Grotesk', Arial, sans-serif";
  ctx.fillStyle = '#333';
  ctx.fillText(`${comic.publisher} · ${comic.releaseYear} · ${comic.era}`.slice(0, 52), 14, 84);
  ctx.fillText(`${comic.creators.writer} / ${comic.creators.artist}`.slice(0, 52), 14, 106);

  const tex = finish(new THREE.CanvasTexture(c));
  labelCache.set(comic.id, tex);
  return tex;
}

let windowTex: THREE.Texture | null = null;
/** Emissive window grid for skyline buildings. */
export function getWindowTexture(): THREE.Texture {
  if (windowTex) return windowTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 64, 256);
  for (let y = 4; y < 256; y += 10) {
    for (let x = 4; x < 64; x += 10) {
      const r = Math.random();
      if (r > 0.62) continue;
      const v = r < 0.08 ? 255 : 120 + Math.floor(Math.random() * 100);
      ctx.fillStyle = `rgb(${v}, ${Math.floor(v * 0.86)}, ${Math.floor(v * 0.6)})`;
      ctx.fillRect(x, y, 5, 6);
    }
  }
  windowTex = new THREE.CanvasTexture(c);
  windowTex.wrapS = windowTex.wrapT = THREE.RepeatWrapping;
  windowTex.colorSpace = THREE.SRGBColorSpace;
  windowTex.magFilter = THREE.NearestFilter;
  return windowTex;
}

let dotTex: THREE.Texture | null = null;
/** Soft round sprite for halftone ink motes. */
export function getDotTexture(): THREE.Texture {
  if (dotTex) return dotTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.7, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  dotTex = new THREE.CanvasTexture(c);
  return dotTex;
}

let glowTex: THREE.Texture | null = null;
/** Soft rounded-rectangle glow used behind hovered / selected slabs. */
export function getGlowTexture(): THREE.Texture {
  if (glowTex) return glowTex;
  const w = 128;
  const h = 192;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  // Alpha falls off smoothly with distance from an inner rectangle (signed-distance glow).
  const img = ctx.createImageData(w, h);
  const pad = 30;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = Math.max(pad - x, 0, x - (w - pad));
      const dy = Math.max(pad - y, 0, y - (h - pad));
      const d = Math.hypot(dx, dy) / pad;
      const a = Math.max(0, 1 - d);
      const v = Math.round(a * a * 255);
      const i = (y * w + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}
