// One warm server for all the pictures (tools/lab-shots.mjs uses it when it answers): node tools/lab-serve.mjs
// The page never loads again by itself; what is edited is served at the next opening.
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';
/** Vite lists `public/` once, at its start: a model built since then would be missing. */
const models = { name: 'models-from-disk', configureServer(server) {
  server.middlewares.use((request, answer, next) => {
    const path = decodeURIComponent(new URL(request.url, 'http://x').pathname);
    if (!/^\/models\/[\w./-]+\.bin$/.test(path) || path.includes('..')) return next();
    readFile(`public${path}`).then((bytes) => { answer.setHeader('Content-Type', 'application/octet-stream'); answer.setHeader('Cache-Control', 'no-store'); answer.end(bytes); }, () => { answer.statusCode = 404; answer.end(); });
  });
} };
export const PORT = 5878;
export const include = ['three', '@dimforge/rapier3d-compat', 'meshoptimizer/simplifier', 'meshoptimizer/encoder', 'meshoptimizer/decoder', ...['utils/SkeletonUtils', 'loaders/GLTFLoader', 'libs/meshopt_decoder.module', 'utils/BufferGeometryUtils', 'environments/RoomEnvironment', 'controls/OrbitControls'].map((name) => `three/addons/${name}.js`)];
if (process.argv[1]?.endsWith('lab-serve.mjs')) {
  const server = await createServer({ logLevel: 'error', plugins: [models], cacheDir: '/tmp/raptor-lab-vite-shared', optimizeDeps: { include }, server: { host: '127.0.0.1', port: PORT, strictPort: true, hmr: false, ws: false } });
  await server.listen();
  // Closed after five idle seconds by default, while the browser still means to use them: that was the empty answers.
  Object.assign(server.httpServer, { keepAliveTimeout: 600000, headersTimeout: 610000, requestTimeout: 0 });
  console.log(`http://127.0.0.1:${PORT}/`);
}
