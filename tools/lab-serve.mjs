// One warm server for all the pictures (tools/lab-shots.mjs uses it when it answers): node tools/lab-serve.mjs
// The page never loads again by itself; what is edited is served at the next opening.
import { createServer } from 'vite';
export const PORT = 5878;
export const include = ['three', '@dimforge/rapier3d-compat', 'meshoptimizer/simplifier', 'meshoptimizer/encoder', 'meshoptimizer/decoder', ...['utils/SkeletonUtils', 'loaders/GLTFLoader', 'libs/meshopt_decoder.module', 'utils/BufferGeometryUtils', 'environments/RoomEnvironment', 'controls/OrbitControls'].map((name) => `three/addons/${name}.js`)];
if (process.argv[1]?.endsWith('lab-serve.mjs')) {
  const server = await createServer({ logLevel: 'error', cacheDir: '/tmp/raptor-lab-vite-shared', optimizeDeps: { include }, server: { host: '127.0.0.1', port: PORT, strictPort: true, hmr: false, ws: false } });
  await server.listen();
  console.log(`http://127.0.0.1:${PORT}/`);
}
