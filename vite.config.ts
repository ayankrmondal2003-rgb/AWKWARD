import { defineConfig, loadEnv, type Plugin } from 'vite';
/** Serves api/dialogue.js during dev and preview, exactly as the host does in production. */
const api = (env: Record<string, string>): Plugin => {
  const use = (s: any) => { s.middlewares.use('/api/dialogue', (req: any, res: any) => { let b = ''; req.on('data', (d: Buffer) => { if (b.length < 4000) b += d; }); req.on('end', async () => {
    // @ts-ignore plain JS module
    const { handle } = await import('./api/dialogue.js'); const [code, out] = await handle({ method: req.method, body: b, ip: 'local', env }); res.statusCode = code; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(out)); }); }); };
  return { name: 'dialogue-api', configureServer: use, configurePreviewServer: use };
};
export default defineConfig(({ mode }) => ({ base: './', plugins: [api({ ...process.env, ...loadEnv(mode, process.cwd(), '') } as Record<string, string>)], build: { chunkSizeWarningLimit: 900 }, test: { exclude: ['node_modules/**', 'dist/**'] } } as any));
