import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

type Handler = (request: Request) => Response | Promise<Response>;

/** Menjalankan folder api/ saat `npm run dev` / `npm start`, meniru Vercel Functions. */
function apiFunctions(): Plugin {
  const outdir = path.resolve('.api-dev');
  const load = async (file: string): Promise<Record<string, Handler>> => {
    const outfile = path.join(outdir, `${path.basename(file, '.ts')}.mjs`);
    await build({
      entryPoints: [file],
      outfile,
      bundle: true,
      packages: 'external',
      platform: 'node',
      format: 'esm',
      logLevel: 'silent',
    });
    return import(`${pathToFileURL(outfile).href}?t=${fs.statSync(outfile).mtimeMs}`);
  };

  const handle = async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const match = /^\/api\/([a-z-]+)(?:\?.*)?$/.exec(req.url ?? '');
    const file = match ? path.resolve('api', `${match[1]}.ts`) : '';
    if (!match || !fs.existsSync(file)) return next();
    try {
      const method = req.method === 'HEAD' ? 'GET' : (req.method ?? 'GET');
      const fn = (await load(file))[method];
      if (!fn) {
        res.statusCode = 405;
        return res.end();
      }
      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(chunk as Buffer);
      const response = await fn(
        new Request(`http://localhost${req.url}`, {
          method: req.method,
          headers: { 'Content-Type': req.headers['content-type'] ?? '' },
          body: chunks.length ? Buffer.concat(chunks) : undefined,
        })
      );
      res.statusCode = response.status;
      response.headers.forEach((value, key) => res.setHeader(key, value));
      res.end(await response.text());
    } catch (err) {
      res.statusCode = 500;
      res.end(JSON.stringify({ ok: false, error: { message: String(err) } }));
    }
  };
  const use = (middlewares: Connect.Server) =>
    void middlewares.use((req, res, next) => void handle(req, res, next));

  return {
    name: 'api-functions',
    configureServer: (server) => use(server.middlewares),
    configurePreviewServer: (server) => use(server.middlewares),
  };
}

export default defineConfig(({ mode }) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), ['SUPABASE_', 'NEXT_PUBLIC_SUPABASE_']));
  return {
    plugins: [react(), tailwindcss(), apiFunctions()],
    server: { port: 3000 },
    preview: { port: 3000 },
    build: { target: 'es2022', chunkSizeWarningLimit: 2500 },
  };
});
