/**
 * Procedural halftone comic cover generator.
 *
 * Draws a print-style cover onto an offscreen <canvas> from a ComicIssue's theme,
 * title, issue number and badge. Used:
 *   - as the texture for 3D slabs (wrap with THREE.CanvasTexture), and
 *   - as an <img> src fallback in the DOM (canvas.toDataURL()).
 *
 * Output is deterministic per comic id (seeded RNG), and cached.
 */
import type { ComicIssue } from '@/types/comic';

export interface CoverOptions {
  /** Pixel width; height follows the 2:3 US comic ratio (6.625" x 10.25" ≈ 0.646). */
  width?: number;
  /** Device pixel ratio multiplier for crisp textures. */
  scale?: number;
}

const COVER_RATIO = 10.25 / 6.625;
const cache = new Map<string, HTMLCanvasElement>();

export function getCoverAspect(): number {
  return 1 / COVER_RATIO;
}

export function generateProceduralCover(comic: ComicIssue, opts: CoverOptions = {}): HTMLCanvasElement {
  const width = Math.round((opts.width ?? 512) * (opts.scale ?? 1));
  const key = `${comic.id}@${width}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const height = Math.round(width * COVER_RATIO);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const rand = mulberry32(hashString(comic.id));
  const u = width / 512; // unit scale so layout is resolution-independent
  const { primaryHex, secondaryHex, glowHex } = comic.theme;

  // 1. Base: diagonal two-tone split
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, shade(secondaryHex, -0.35));
  bg.addColorStop(1, shade(secondaryHex, -0.7));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // 2. Radiating burst from a random focal point
  const fx = width * (0.3 + rand() * 0.4);
  const fy = height * (0.42 + rand() * 0.18);
  const rays = 28;
  for (let i = 0; i < rays; i++) {
    const a0 = (i / rays) * Math.PI * 2;
    const a1 = a0 + (Math.PI * 2) / rays / 2;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + Math.cos(a0) * height * 1.5, fy + Math.sin(a0) * height * 1.5);
    ctx.lineTo(fx + Math.cos(a1) * height * 1.5, fy + Math.sin(a1) * height * 1.5);
    ctx.closePath();
    ctx.fillStyle = withAlpha(primaryHex, 0.22);
    ctx.fill();
  }

  // 3. Halftone dot field: dot radius falls off with distance from the focal point
  const step = 11 * u;
  ctx.fillStyle = withAlpha(glowHex, 0.55);
  const maxD = Math.hypot(width, height) * 0.6;
  for (let y = 0; y < height + step; y += step) {
    const rowOffset = (Math.round(y / step) % 2) * (step / 2);
    for (let x = -step; x < width + step; x += step) {
      const px = x + rowOffset;
      const d = Math.hypot(px - fx, y - fy);
      const r = Math.max(0, (1 - d / maxD) * step * 0.42);
      if (r < 0.4) continue;
      ctx.beginPath();
      ctx.arc(px, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4. Hero glyph: a bold silhouette-ish emblem built from the title initial
  const initial = (comic.title.replace(/^The\s+/i, '')[0] ?? '?').toUpperCase();
  ctx.save();
  ctx.translate(fx, fy);
  ctx.rotate((rand() - 0.5) * 0.25);
  const emblemR = 120 * u;
  ctx.beginPath();
  starPath(ctx, 0, 0, 14, emblemR, emblemR * 0.72);
  ctx.fillStyle = primaryHex;
  ctx.fill();
  ctx.lineWidth = 7 * u;
  ctx.strokeStyle = '#000';
  ctx.stroke();
  ctx.font = `${150 * u}px ${displayFont()}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10 * u;
  ctx.strokeText(initial, 0, 8 * u);
  ctx.fillStyle = '#FFF5E1';
  ctx.fillText(initial, 0, 8 * u);
  ctx.restore();

  // 5. Masthead band
  const mastH = 132 * u;
  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, width, mastH);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, mastH, width, 6 * u);

  // Corner box: universe + issue number
  const boxW = 104 * u;
  ctx.fillStyle = '#FFF5E1';
  ctx.fillRect(14 * u, 14 * u, boxW, mastH - 28 * u);
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 4 * u;
  ctx.strokeRect(14 * u, 14 * u, boxW, mastH - 28 * u);
  ctx.fillStyle = '#000';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = `700 ${15 * u}px ${headingFont()}`;
  ctx.fillText(comic.universe.toUpperCase(), 14 * u + boxW / 2, 24 * u);
  ctx.font = `${44 * u}px ${displayFont()}`;
  ctx.fillText(comic.issueNumber.replace('Vol. ', 'V').replace('Album ', ''), 14 * u + boxW / 2, 46 * u);

  // Title, auto-fit to the remaining masthead width
  const titleX = 14 * u + boxW + 16 * u;
  const titleMaxW = width - titleX - 18 * u;
  const title = comic.title.replace(/^The\s+/i, '').toUpperCase();
  const lines = wrapText(ctx, title, titleMaxW, 64 * u, 2);
  let fontSize = 64 * u;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  for (; fontSize > 22 * u; fontSize -= 2 * u) {
    ctx.font = `${fontSize}px ${displayFont()}`;
    if (lines.every((l) => ctx.measureText(l).width <= titleMaxW)) break;
  }
  const lineH = fontSize * 0.92;
  const titleTop = mastH / 2 - (lines.length * lineH) / 2 + lineH * 0.82;
  lines.forEach((line, i) => {
    const y = titleTop + i * lineH;
    ctx.lineWidth = 8 * u;
    ctx.strokeStyle = '#000';
    ctx.strokeText(line, titleX, y);
    ctx.fillStyle = '#FFF5E1';
    ctx.fillText(line, titleX, y);
  });

  // 6. Subtitle caption box (bottom-left)
  const capPad = 14 * u;
  ctx.font = `700 ${22 * u}px ${headingFont()}`;
  const capLines = wrapText(ctx, comic.subtitle, width * 0.62, 22 * u, 3);
  const capH = capLines.length * 26 * u + capPad * 2;
  const capY = height - capH - 64 * u;
  ctx.fillStyle = '#FDE68A';
  ctx.fillRect(20 * u, capY, width * 0.62 + capPad * 2, capH);
  ctx.lineWidth = 4 * u;
  ctx.strokeStyle = '#000';
  ctx.strokeRect(20 * u, capY, width * 0.62 + capPad * 2, capH);
  ctx.fillStyle = '#000';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  capLines.forEach((l, i) => ctx.fillText(l, 20 * u + capPad, capY + capPad + i * 26 * u));

  // 7. Badge burst (top-right below masthead)
  ctx.save();
  ctx.translate(width - 92 * u, mastH + 88 * u);
  ctx.rotate(0.18);
  ctx.beginPath();
  starPath(ctx, 0, 0, 16, 74 * u, 58 * u);
  ctx.fillStyle = '#FACC15';
  ctx.fill();
  ctx.lineWidth = 4 * u;
  ctx.strokeStyle = '#000';
  ctx.stroke();
  ctx.fillStyle = '#000';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${19 * u}px ${displayFont()}`;
  const badgeLines = wrapText(ctx, comic.coverArt.badgeText, 96 * u, 19 * u, 3);
  badgeLines.forEach((l, i) => ctx.fillText(l, 0, (i - (badgeLines.length - 1) / 2) * 20 * u));
  ctx.restore();

  // 8. Footer: creators + year strip
  ctx.fillStyle = '#000';
  ctx.fillRect(0, height - 46 * u, width, 46 * u);
  ctx.fillStyle = '#FFF5E1';
  ctx.font = `600 ${15 * u}px ${headingFont()}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const credit = `${comic.creators.writer} · ${comic.creators.artist}`.toUpperCase();
  ctx.fillText(truncate(ctx, credit, width - 120 * u), 18 * u, height - 23 * u);
  ctx.textAlign = 'right';
  ctx.fillStyle = primaryHex;
  ctx.fillText(String(comic.releaseYear), width - 18 * u, height - 23 * u);

  // 9. Finish: foil / paper treatment
  applyFinish(ctx, comic, width, height, rand);

  cache.set(key, canvas);
  return canvas;
}

/** True when the issue has real published cover art (hotlinked from Open Library / AniList). */
export const hasRealCover = (comic: ComicIssue): boolean => /^https?:\/\//.test(comic.coverArt.imageUrl);

/** Data URL helper for DOM <img> fallbacks. */
export function getProceduralCoverUrl(comic: ComicIssue, width = 360): string {
  return generateProceduralCover(comic, { width }).toDataURL('image/webp', 0.9);
}

/**
 * Resolve the cover: try the real image in /public/covers, fall back to procedural.
 * Returns an image/canvas source usable by THREE.Texture or ctx.drawImage.
 */
export async function resolveCoverSource(
  comic: ComicIssue,
  width = 512,
): Promise<HTMLImageElement | HTMLCanvasElement> {
  if (!hasRealCover(comic)) return generateProceduralCover(comic, { width });
  try {
    const img = new Image();
    img.decoding = 'async';
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    // Same-origin proxy so WebGL can use the texture whatever CORS headers the cover host sends.
    img.src = `/api/img?url=${encodeURIComponent(comic.coverArt.imageUrl)}`;
    await img.decode();
    return img;
  } catch {
    return generateProceduralCover(comic, { width });
  }
}

export function clearCoverCache(): void {
  cache.clear();
}

let fontsPromise: Promise<void> | null = null;

/**
 * Canvas text does not wait for web fonts. Call (and await) this before generating
 * covers so mastheads render in Bangers / Space Grotesk instead of the fallback.
 */
export function ensureCoverFonts(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return Promise.resolve();
  fontsPromise ??= Promise.all([
    document.fonts.load("64px 'Bangers'"),
    document.fonts.load("700 22px 'Space Grotesk'"),
    document.fonts.load("600 15px 'Space Grotesk'"),
  ])
    .then(() => {
      cache.clear();
    })
    .catch(() => undefined);
  return fontsPromise;
}

// ---------------------------------------------------------------- helpers

function applyFinish(
  ctx: CanvasRenderingContext2D,
  comic: ComicIssue,
  w: number,
  h: number,
  rand: () => number,
): void {
  switch (comic.coverArt.foilEffect) {
    case 'vintage-paper': {
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = 'rgba(233, 214, 170, 0.35)';
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
      // Speckle + edge wear
      for (let i = 0; i < 900; i++) {
        ctx.fillStyle = `rgba(80, 60, 30, ${rand() * 0.12})`;
        ctx.fillRect(rand() * w, rand() * h, 1.5, 1.5);
      }
      const edge = ctx.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 0.75);
      edge.addColorStop(0, 'rgba(0,0,0,0)');
      edge.addColorStop(1, 'rgba(70,45,10,0.35)');
      ctx.fillStyle = edge;
      ctx.fillRect(0, 0, w, h);
      break;
    }
    case 'holographic': {
      ctx.globalCompositeOperation = 'overlay';
      const g = ctx.createLinearGradient(0, 0, w, h);
      ['#ff0080', '#ffd400', '#00ffa3', '#00b3ff', '#b100ff'].forEach((c, i, a) =>
        g.addColorStop(i / (a.length - 1), c),
      );
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      break;
    }
    case 'glossy': {
      const g = ctx.createLinearGradient(0, 0, w * 0.6, h * 0.6);
      g.addColorStop(0, 'rgba(255,255,255,0.22)');
      g.addColorStop(0.35, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      break;
    }
    case 'matte-ink': {
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = 'rgba(20, 20, 28, 0.18)';
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
      break;
    }
  }
}

function starPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, spikes: number, outer: number, inner: number) {
  let rot = -Math.PI / 2;
  const step = Math.PI / spikes;
  ctx.moveTo(cx + Math.cos(rot) * outer, cy + Math.sin(rot) * outer);
  for (let i = 0; i < spikes; i++) {
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * inner, cy + Math.sin(rot) * inner);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * outer, cy + Math.sin(rot) * outer);
  }
  ctx.closePath();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxW: number, _size: number, maxLines: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = `${kept[maxLines - 1]}…`;
    return kept;
  }
  return lines;
}

function truncate(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxW) t = t.slice(0, -1);
  return `${t}…`;
}

function displayFont(): string {
  return "'Bangers', Impact, 'Arial Black', sans-serif";
}
function headingFont(): string {
  return "'Space Grotesk', Inter, Arial, sans-serif";
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = Number.parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function withAlpha(hex: string, a: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

/** amount in [-1, 1]: negative darkens, positive lightens. */
function shade(hex: string, amount: number): string {
  const [r, g, b] = hexToRgb(hex);
  const f = (c: number) => Math.round(amount < 0 ? c * (1 + amount) : c + (255 - c) * amount);
  return `rgb(${f(r)}, ${f(g)}, ${f(b)})`;
}

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
