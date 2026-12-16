/**
 * GET /api/img?url=<cover image URL>
 * CORS-enabled, CDN-cached image proxy for the 3D covers (WebGL textures need CORS, and
 * not every cover host sends it). Only known cover hosts are allowed.
 */
const ALLOWED = /^(?:covers\.openlibrary\.org|s4\.anilist\.co|archive\.org|ia\d+\.us\.archive\.org|www\.gutenberg\.org|cdn\.myanimelist\.net|www\.peppercarrot\.com)$/;

export async function GET(request) {
  const raw = new URL(request.url).searchParams.get('url') ?? '';
  let target;
  try {
    target = new URL(raw);
  } catch {
    return new Response('Bad url', { status: 400 });
  }
  if (target.protocol !== 'https:' || !ALLOWED.test(target.hostname)) return new Response('Host not allowed', { status: 403 });

  const upstream = await fetch(target, { headers: { 'User-Agent': 'comic-mania-covers/1.0 (+https://comic-mania.vercel.app)' }, redirect: 'follow' });
  const type = upstream.headers.get('content-type') ?? '';
  if (!upstream.ok || !type.startsWith('image/')) return new Response('Not found', { status: 404 });

  return new Response(upstream.body, {
    headers: {
      'content-type': type,
      'cache-control': 'public, max-age=604800, s-maxage=31536000, immutable',
      'access-control-allow-origin': '*',
    },
  });
}
