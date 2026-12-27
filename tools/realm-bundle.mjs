// Builds a source of the game for Node, once, so that the tools of the realm run at full speed.
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';

const HERE = fileURLToPath(new URL('..', import.meta.url));
export async function bundle(entry, root = HERE) {
  const outDir = await mkdtemp(join(tmpdir(), 'raptor-realm-'));
  await build({ configFile: false, logLevel: 'error', root, publicDir: false, build: { ssr: entry, outDir, minify: false, rollupOptions: { output: { entryFileNames: '[name].mjs' } } } });
  return pathToFileURL(join(outDir, basename(entry).replace(/\.ts$/, '.mjs'))).href;
}
