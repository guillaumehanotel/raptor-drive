import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, readdirSync, readFileSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { defineConfig } from 'vite';

const TYPES = { '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.json': 'application/json' };
const RADIO = new URL('./radio/', import.meta.url).pathname;

/**
 * Serves the tracks and logos from radio/, outside of public/: they must never end up in a build.
 * Byte ranges are needed to join a station in the middle of a song.
 */
async function serveRadio(req, res, next) {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  const type = TYPES[extname(path)];
  if (!type || path.includes('..')) return next();
  const file = join(RADIO, path);
  const size = await stat(file).then((s) => s.size, () => null);
  if (size === null) {
    res.statusCode = 404;
    return res.end();
  }
  res.setHeader('Content-Type', type);
  res.setHeader('Accept-Ranges', 'bytes');
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '');
  const start = range ? Number(range[1]) : 0;
  const end = range?.[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  if (start > end) {
    res.writeHead(416, { 'Content-Range': `bytes */${size}` });
    return res.end();
  }
  if (range) res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
  res.writeHead(range ? 206 : 200, { 'Content-Length': end - start + 1 });
  const stream = createReadStream(file, { start, end });
  res.on('close', () => stream.destroy());
  stream.pipe(res);
}

// The loading bar follows the bytes received: the server may compress files, and then no longer gives their size.
// The fingerprint tells whether the copy kept by the browser is still the right one.
// Those of the towns are not in the list: only the labs read them, by their own way (`src/quarter/ensemble.ts`), and the game would carry their 700 names.
const MODELS = new URL('./public/models/', import.meta.url).pathname, LISTED = /^(?!quarter\/|canton\/).*\.(glb|bin)$/;
const models = Object.fromEntries(readdirSync(MODELS, { recursive: true }).filter((file) => LISTED.test(file.replaceAll('\\', '/')))
  .map((file) => {
    const bytes = readFileSync(join(MODELS, file));
    return [file.replaceAll('\\', '/'), { bytes: bytes.length, hash: createHash('sha256').update(bytes).digest('hex').slice(0, 12) }];
  }));

function commit() {
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return 'inconnue';
  }
}

export default defineConfig(({ command }) => ({
  define: { MODELS: JSON.stringify(models), VERSION: JSON.stringify(command === 'serve' ? 'dev' : commit()) },
  base: './', // GitHub Pages serves the game from a subfolder
  worker: { format: 'es' }, // they are all module workers, and the one that draws houses waits for its simplifier
  build: { rolldownOptions: { input: ['index.html', 'audio-lab.html', 'creature-lab.html', 'labs.html'] } },
  server: { watch: { ignored: ['**/radio/source/**'] } },
  plugins: [{
    name: 'models', // MODELS is read once: a file added, rebuilt or removed needs a new list
    configureServer(server) {
      const refresh = (file) => { if (file.startsWith(MODELS) && LISTED.test(file.slice(MODELS.length))) void server.restart(); };
      for (const event of ['add', 'change', 'unlink']) server.watcher.on(event, refresh);
    },
  }, {
    name: 'radio',
    configureServer: (server) => { server.middlewares.use('/radio', serveRadio); },
    configurePreviewServer: (server) => { server.middlewares.use('/radio', serveRadio); },
  }],
}));
