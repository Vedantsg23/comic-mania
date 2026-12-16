/**
 * GET /api/book?id=<Project Gutenberg ebook id>
 * Fetches a public-domain plain-text ebook from Project Gutenberg, strips the licence
 * header/footer and serves it with long CDN caching (Gutenberg sends no CORS headers,
 * so the browser cannot fetch it directly). Each book is fetched from Gutenberg rarely.
 */
export async function GET(request) {
  const id = new URL(request.url).searchParams.get('id') ?? '';
  if (!/^\d{1,6}$/.test(id)) return new Response('Bad id', { status: 400 });

  const upstream = await fetch(`https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`, {
    headers: { 'User-Agent': 'comic-mania-reader/1.0 (+https://comic-mania.vercel.app)' },
  });
  if (!upstream.ok) return new Response('Not found', { status: upstream.status === 404 ? 404 : 502 });

  let text = (await upstream.text()).replace(/\r\n/g, '\n');
  const start = text.search(/\*{3}\s*START OF (?:THE|THIS) PROJECT GUTENBERG[^\n]*\n/i);
  if (start >= 0) text = text.slice(text.indexOf('\n', start) + 1);
  const end = text.search(/\*{3}\s*END OF (?:THE|THIS) PROJECT GUTENBERG/i);
  if (end >= 0) text = text.slice(0, end);

  return new Response(text.trim(), {
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'public, max-age=86400, s-maxage=2592000, stale-while-revalidate=604800',
      'access-control-allow-origin': '*',
    },
  });
}
