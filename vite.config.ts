import { defineConfig, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

/** Serve the Vercel functions in /api during `vite dev` and `vite preview`. */
function apiFunctions(): Plugin {
  const handler: Connect.NextHandleFunction = (req, res, next) => {
    const name = req.url?.match(/^\/api\/(book|img)\b/)?.[1];
    if (!name) return next();
    const file = new URL(`./api/${name}.js`, import.meta.url).href;
    import(/* @vite-ignore */ file)
      .then(async (mod: { GET: (r: Request) => Promise<Response> }) => {
        const r = await mod.GET(new Request(`http://localhost${req.url}`));
        res.statusCode = r.status;
        r.headers.forEach((v, k) => res.setHeader(k, v));
        res.end(Buffer.from(await r.arrayBuffer()));
      })
      .catch((e: unknown) => {
        res.statusCode = 502;
        res.end(String(e));
      });
  };
  return {
    name: 'comic-mania-api',
    configureServer: (server) => void server.middlewares.use(handler),
    configurePreviewServer: (server) => void server.middlewares.use(handler),
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), apiFunctions()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2022',
    // three.js + postprocessing live in the lazily loaded WebGL chunks (hero + vault),
    // so the first paint only ships React, the UI and the dataset.
    chunkSizeWarningLimit: 1600,
  },
});
