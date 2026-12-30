import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

/** Serves api/analyze.ts during `npm run dev`, the way Vercel does in production. */
const devApi: Plugin = {
  name: 'dev-api',
  configureServer(server) {
    Object.assign(process.env, loadEnv(server.config.mode, process.cwd(), ['GEMINI_', 'SUPABASE_']));
    server.middlewares.use('/api', async (req, res) => {
      const path = (req.url ?? '/').split('?')[0];
      const file = path === '/analyze' ? '/api/analyze.ts' : path === '/briefs' ? '/api/briefs/index.ts' : /^\/briefs\/[^/]+$/.test(path) ? '/api/briefs/[slug].ts' : '';
      const handler = file && (await server.ssrLoadModule(file))[req.method ?? ''];
      if (!handler) { res.statusCode = 404; return res.end(); }
      const chunks: Buffer[] = [];
      for await (const c of req) chunks.push(c as Buffer);
      const out: Response = await handler(new Request(`http://localhost/api${path}`, { method: req.method, body: chunks.length ? Buffer.concat(chunks).toString() : undefined }));
      res.statusCode = out.status;
      res.setHeader('Content-Type', 'application/json');
      res.end(await out.text());
    });
  },
};
export default defineConfig({ plugins: [react(), tailwind(), devApi] });
