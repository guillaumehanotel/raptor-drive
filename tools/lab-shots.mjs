// Pictures and checks of a lab, on the real graphics card.
//   node tools/lab-shots.mjs <out dir> <script.mjs>      the script exports default async ({ open, shot, page }) => …
//   node tools/lab-shots.mjs <out dir> "adventure-lab&hour=18" [more addresses…]
// open(query) loads labs.html?query and waits for it. In the page, window.__lab is what the lab exposes (at least `stage`).
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createServer } from 'vite';
import { launchOnCard } from './gpu.mjs';
import { include, PORT } from './lab-serve.mjs';

const [out, ...rest] = process.argv.slice(2);
if (!out || !rest.length) { console.error('node tools/lab-shots.mjs <dossier> <script.mjs | adresse…>'); process.exit(2); }
await mkdir(out, { recursive: true });
// Its own cache and no reload: several workshops edit the sources at the same time.
// BASE: a server already running, for many short runs in a row.
const cacheDir = `/tmp/raptor-lab-vite-${process.pid}`;
// The shared one when it runs (tools/lab-serve.mjs): warm, and one for all.
const shared = process.env.BASE ?? await fetch(`http://127.0.0.1:${PORT}/labs.html`, { signal: AbortSignal.timeout(2500) }).then((r) => (r.ok ? `http://127.0.0.1:${PORT}/` : null), () => null);
const server = shared ? null : await createServer({ logLevel: 'error', cacheDir, optimizeDeps: { include }, server: { host: '127.0.0.1', port: 0, strictPort: false, hmr: false, ws: false, watch: null } });
await server?.listen();
const base = shared ?? `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await launchOnCard();
let failed = 0;
try {
  const page = await browser.newPage({ viewport: { width: Number(process.env.W ?? 1600), height: Number(process.env.H ?? 900) } });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(`[${m.type()}]`, m.text().slice(0, 400)); });
  page.on('pageerror', (e) => { failed++; console.log('[exception]', e.message); });
  const open = async (query, wait = 1500) => {
    // A server with much to do at once drops an answer now and then: the page is asked for again before giving up.
    for (let k = 0; ; k++) {
      const there = await page.goto(`${base}labs.html?${query}${query.includes('shots') ? '' : '&shots'}`).then(() => page.waitForFunction(() => document.getElementById('lab-loading')?.hidden || document.getElementById('lab-loading')?.classList.contains('failed'), null, { timeout: 60000 })).then(() => page.evaluate(() => !document.getElementById('lab-loading').classList.contains('failed')), () => false);
      if (there) break;
      if (k === 5) throw new Error(`Le laboratoire n’a pas démarré : ${query}`);
      await page.waitForTimeout(2500 * (k + 1));
    }
    await page.waitForTimeout(wait);
  };
  const shot = async (name) => { await writeFile(`${out}/${name}.png`, await page.screenshot()); console.log(`${out}/${name}.png`); };
  if (rest[0].endsWith('.mjs')) await (await import(pathToFileURL(resolve(rest[0])).href)).default({ open, shot, page, base, browser, out });
  else for (const [i, query] of rest.entries()) { await open(query); await shot(`${String(i).padStart(2, '0')}-${query.replace(/[^a-z0-9]+/gi, '-').slice(0, 70)}`); }
} catch (error) { failed++; console.error(error); } finally {
  await browser.close();
  await server?.close();
  if (server) await rm(cacheDir, { recursive: true, force: true }).catch(() => {});
}
process.exit(failed ? 1 : 0);
