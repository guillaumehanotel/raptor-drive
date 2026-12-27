// The same ten kilometres at 300 km/h in the real game, one version or setting after the other, several times.
//
//   npm run build && npm run ride
//   VARIANTS="before@/path/to/another/dist after three?workers=3" RUNS=3 npm run ride
//
// A variant is a name, then maybe @ and another build, then maybe ? and what to add to the address (see README).
// QUERY: added to every address. OUT: where the results go. LIMIT: s before a run is given up. OTHERS=20: % of the machine
// that its other programs may take, each run waits two minutes for it. The report says what they took meanwhile.
// AGAIN=6: how many runs may be made again because other programs took more than DISTURBED=25 % during them.
// TRACE=1: tells the work of an image from the time it waits for a processor.
// SOUND=1: with the sound, muted. The report says how far it fell behind: what it lost, one heard as cuts.
// MEMORY=1: one long ride that only counts what the game keeps (geometries, textures, programs, heap): nothing else is noted,
// so that the measure itself does not grow. QUERY="length=40000&gen=5". HEADLESS=1: on Linux, the card without a window.
// From WSL the pictures come from Chrome on Windows, the only way to the graphics card that is safe there.
// SOFTWARE=1: no graphics card, to check the tool itself.
// An ordinary machine, more or less, from a fast one on Windows: INTEGRATED=1 for the small graphics chip of the processor,
// CORES=4 for that many logical processors, SLOWER=2.5 for a page that many times slower.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { cpus, hostname, release } from 'node:os';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { launchOnCard } from './gpu.mjs';

const WINDOWS = /microsoft/i.test(release()), SCREEN = { width: 1920, height: 1080 }, STATES = ['riding', 'arriving', 'done'];
const read = (path) => { try { return readFileSync(path, 'utf8').trim(); } catch { return null; } };
const list = (path) => { try { return readdirSync(path); } catch { return []; } };
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const round = (n, digits = 1) => Number(n.toFixed(digits));
export const median = (values) => { const s = [...values].sort((a, b) => a - b), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };

export function parse(variant) {
  const [, name, dist, query] = /^([^@?]+)(?:@([^?]+))?(?:\?(.*))?$/.exec(variant);
  return { name, dist: dist || 'dist', query: query ?? '' };
}

/** A browser that draws with the real graphics card. */
export function open() {
  if (process.env.SOFTWARE) return chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  if (WINDOWS) return launchOnCard({ cores: Number(process.env.CORES) || 0, integrated: Boolean(process.env.INTEGRATED) });
  if (process.env.HEADLESS) return launchOnCard();
  const options = { headless: false, args: ['--hide-scrollbars', '--autoplay-policy=no-user-gesture-required'] };
  return chromium.launch({ ...options, channel: 'chrome' }).catch(() => chromium.launch(options));
}

/** CPU time of each thread, in s, by name. Linux only: the time a thread waits for its turn does not count. */
function threads(processes) {
  const spent = {};
  for (const { id, type } of processes) for (const task of list(`/proc/${id}/task`)) {
    const stat = read(`/proc/${id}/task/${task}/stat`);
    if (!stat) continue;
    const name = stat.slice(stat.indexOf('(') + 1, stat.lastIndexOf(')')), fields = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
    spent[`${type} ${name}`] = (spent[`${type} ${name}`] ?? 0) + (Number(fields[11]) + Number(fields[12])) / 100;
  }
  return spent;
}

/** Clocks and heat, every second. They tell a slow program from a machine that slows down. */
function machine() {
  if (WINDOWS) return { stop: () => null };
  const cores = list('/sys/devices/system/cpu').filter((n) => /^cpu\d+$/.test(n)), zone = list('/sys/class/thermal').find((n) => /x86_pkg_temp|coretemp/.test(read(`/sys/class/thermal/${n}/type`) ?? ''));
  const card = list('/sys/class/drm').find((n) => /^card\d+$/.test(n) && read(`/sys/class/drm/${n}/gt_cur_freq_mhz`)), rows = [];
  const throttled = () => Number(read('/sys/devices/system/cpu/cpu0/thermal_throttle/package_throttle_count') ?? 0), before = throttled();
  const timer = setInterval(() => {
    const mhz = cores.map((c) => Number(read(`/sys/devices/system/cpu/${c}/cpufreq/scaling_cur_freq`)) / 1000);
    rows.push([Math.round(mhz.reduce((a, b) => a + b, 0) / mhz.length), Math.round(Math.max(...mhz)), Number(card && (read(`/sys/class/drm/${card}/gt_act_freq_mhz`) ?? read(`/sys/class/drm/${card}/gt_cur_freq_mhz`))) || null, zone ? Number(read(`/sys/class/thermal/${zone}/temp`)) / 1000 : null]);
  }, 1000);
  return { stop: () => { clearInterval(timer); return { columns: ['cpu MHz', 'fastest core MHz', 'graphics MHz', '°C'], rows, throttled: throttled() - before }; } };
}

/** Seconds the processors of the whole machine have spent since it started, all together: working, and in all. And the memory of some processes, in MB. */
function meter() {
  if (!WINDOWS) {
    const now = (ids) => {
      const times = read('/proc/stat')?.split('\n')[0].trim().split(/\s+/).slice(1, 9).map((n) => Number(n) / 100);
      if (!times) return null;
      const all = times.reduce((a, b) => a + b, 0);
      return { busy: all - times[3] - times[4], all, memory: ids.map((id) => Math.round(Number(/^RssAnon:\s+(\d+)/m.exec(read(`/proc/${id}/status`) ?? '')?.[1]) / 1024)) };
    };
    return { read: async (ids = []) => now(ids), stop: () => {} };
  }
  // One program for the whole run: starting it costs more than a second of processor, a question nothing.
  const script = `Add-Type -Namespace Raptor -Name Clock -MemberDefinition '[DllImport("kernel32.dll")] public static extern bool GetSystemTimes(out long idle, out long kernel, out long user);'
    while ($null -ne ($line = [Console]::In.ReadLine())) {
      $i = 0L; $k = 0L; $u = 0L; [void][Raptor.Clock]::GetSystemTimes([ref]$i, [ref]$k, [ref]$u);
      $m = @($line.Split(' ') | Where-Object { $_ } | ForEach-Object { (Get-Process -Id $_ -ErrorAction SilentlyContinue).PrivateMemorySize64 });
      [Console]::Out.WriteLine("$i $($k + $u) $m")
    }`;
  const program = spawn('powershell.exe', ['-NoProfile', '-Command', script], { stdio: ['pipe', 'pipe', 'ignore'] }).on('error', () => {}), asked = [];
  let text = '';
  program.stdin.on('error', () => {});
  program.stdout.on('data', (part) => {
    text += part;
    for (let end = text.indexOf('\n'); end >= 0; end = text.indexOf('\n')) {
      const [idle, all, ...bytes] = text.slice(0, end).trim().split(' ').map(Number);
      text = text.slice(end + 1);
      asked.shift()?.({ busy: (all - idle) / 1e7, all: all / 1e7, memory: bytes.map((n) => Math.round(n / 2 ** 20)) });
    }
  });
  program.on('close', () => asked.splice(0).forEach((done) => done(null)));
  return { read: (ids = []) => new Promise((done) => { asked.push(done); program.stdin.write(`${ids.join(' ')}\n`); }), stop: () => program.stdin.end() };
}

/** Share of the processors at work between two readings, 0..100, `own` seconds of it left out. */
const shareOf = (from, to, own = 0) => (from && to ? round((100 * Math.max(0, to.busy - from.busy - own)) / (to.all - from.all)) : null);

/** The machine belongs to somebody: lets its other programs finish what they are doing, within reason. */
async function calm(clock, most = Number(process.env.OTHERS ?? 20), patience = 120) {
  for (const start = Date.now(); ;) {
    const from = await clock.read();
    await sleep(2000);
    const others = shareOf(from, await clock.read());
    if (!(others > most) || Date.now() - start > patience * 1000) return others;
  }
}

/** What the page does in an image: how long on the wall clock, and how much of it at work. The rest, it waits for a processor. */
function waitsOf(trace) {
  const images = JSON.parse(trace).traceEvents.filter((e) => e.name === 'FireAnimationFrame' && e.dur).map((e) => [e.dur / 1000, (e.tdur ?? NaN) / 1000]).sort((a, b) => b[0] - a[0]);
  const [taken, worked] = [0, 1].map((k) => { const s = images.map((i) => i[k]).sort((a, b) => a - b); return { mean: round(s.reduce((a, b) => a + b, 0) / s.length), p99: round(s[Math.floor(0.99 * (s.length - 1))]) }; });
  return { taken, worked, longest: images.slice(0, 20).map((i) => i.map((n) => round(n))) };
}

/** Full screen, as one plays, and as many pixels to draw on every machine. Says whether the window did fill the screen. */
async function fill(page) {
  const cdp = await page.context().newCDPSession(page), { windowId } = await cdp.send('Browser.getWindowForTarget');
  await cdp.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'fullscreen' } });
  const full = await page.waitForFunction(() => innerWidth === screen.width && innerHeight === screen.height, null, { timeout: 5000 }).then(() => true, () => false);
  const same = await page.evaluate(({ width, height }) => innerWidth === width && innerHeight === height && devicePixelRatio === 1, SCREEN);
  if (!same) await cdp.send('Emulation.setDeviceMetricsOverride', { ...SCREEN, deviceScaleFactor: 1, mobile: false });
  await page.bringToFront();
  return full;
}

/** One run of one variant: the report of the game, what the processors spent, and the state of the machine. TRACE=1 or `trace`: see waitsOf. */
export async function runOnce({ dist, query }, common, trace = Boolean(process.env.TRACE)) {
  const clock = meter(), others = await calm(clock), server = await preview({ logLevel: 'error', build: { outDir: dist }, preview: { host: '127.0.0.1', port: 0 } });
  const browser = await open();
  try {
    const desktop = !WINDOWS && !process.env.SOFTWARE && !process.env.HEADLESS, page = await browser.newPage(desktop ? { viewport: null } : { viewport: SCREEN, deviceScaleFactor: 1 }), errors = new Set();
    const fullscreen = desktop ? await fill(page) : null, power = powerOf();
    page.on('pageerror', (e) => errors.add(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/radio|net::/i.test(m.text())) errors.add(m.text().slice(0, 300)); });
    if (process.env.SLOWER) await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.SLOWER) });
    const cdp = await browser.newBrowserCDPSession(), processes = async () => (await cdp.send('SystemInfo.getProcessInfo')).processInfo;
    const params = new URLSearchParams({ bench: 'ride', ...(process.env.MEMORY ? { memory: '1' } : {}) });
    for (const [k, v] of new URLSearchParams([common, query].filter(Boolean).join('&'))) params.set(k, v);
    // At least that far: between two looks, a page whose images are long may have left a state already.
    const limit = Number(process.env.LIMIT || 900) * 1000, reach = (state) => page.waitForFunction((late) => late.includes(window.__rideState) || document.querySelector('#loading-text')?.textContent.startsWith('Erreur'), STATES.slice(STATES.indexOf(state)), { timeout: limit, polling: 250 });
    await page.goto(`${server.resolvedUrls.local[0]}?${params}`);
    if (!WINDOWS) await page.evaluate(() => navigator.wakeLock?.request('screen').then(() => {}, () => {})); // nobody touches the mouse
    if (process.env.SOUND) await page.waitForFunction(() => window.__game).then(() => page.evaluate(() => window.__game.audio.wake()));
    await reach('riding');
    /** Seconds on the wall, and of sound. */
    const clocksOf = () => page.evaluate(() => { const context = window.__game.audio.output?.context; return context ? { wall: performance.now() / 1000, heard: context.currentTime, engine: window.__game.audio.engine } : null; }), heardFrom = await clocksOf();
    const from = await processes(), before = threads(from), started = Date.now(), watch = machine(), spentBefore = await clock.read();
    // The page and the graphics driver, all along the way: what grows without end shows after a few minutes.
    const kinds = ['renderer', 'GPU'], ids = kinds.map((type) => from.filter((p) => p.type === type).sort((a, b) => b.cpuTime - a.cpuTime)[0]?.id ?? 0), memory = [];
    const weigh = async () => { const now = await clock.read(ids); if (now) memory.push([round((Date.now() - started) / 1000, 0), ...now.memory]); };
    await weigh();
    const scales = setInterval(weigh, 10000);
    if (trace) await browser.startTracing(page, { categories: ['devtools.timeline'] });
    await reach('arriving').finally(() => clearInterval(scales));
    await weigh();
    const to = await processes(), after = threads(to), seconds = (Date.now() - started) / 1000, clocks = watch.stop(), spentAfter = await clock.read();
    const waits = trace ? waitsOf(await browser.stopTracing()) : undefined, heardTo = await clocksOf();
    const sound = heardFrom && heardTo ? { late: round(1000 * (heardTo.wall - heardFrom.wall - heardTo.heard + heardFrom.heard)), engine: heardTo.engine ?? 'raw' } : null;
    await reach('done');
    const report = await page.evaluate(() => { if (!window.__ride) throw Error(document.querySelector('#loading-text').textContent); return window.__ride; });
    assert(!/swiftshader|llvmpipe/i.test(report.device.gpu) || process.env.SOFTWARE, `No graphics card: ${report.device.gpu}`);
    const spent = {}, own = to.reduce((sum, p) => sum + p.cpuTime - (from.find((q) => q.id === p.id)?.cpuTime ?? 0), 0);
    for (const p of to) { const old = from.find((q) => q.id === p.id); if (old) spent[p.type] = round((spent[p.type] ?? 0) + (p.cpuTime - old.cpuTime) * 1000 / seconds); }
    const byThread = Object.fromEntries(Object.entries(after).map(([k, v]) => [k, round((v - (before[k] ?? 0)) * 1000 / seconds)]).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]));
    return { ...report, fullscreen, power, cpu: { processes: spent, threads: byThread }, machine: clocks, others, meanwhile: shareOf(spentBefore, spentAfter, own), memory: { columns: ['s', ...kinds], rows: memory }, waits, sound, errors: [...errors] };
  } finally {
    clock.stop();
    await browser.close().catch(() => {});
    await server.close();
  }
}

/** Median of a column that machine() noted every second. */
const clockOf = (column) => (r) => { const v = (r.machine?.rows ?? []).map((row) => row[column]).filter((n) => n > 0); return v.length ? median(v) : NaN; };
const ROWS = [
  ['Images par seconde', (r) => r.whole.fps, 1], ['Image p50 (ms)', (r) => r.whole.ms.p50, 1], ['Image p95 (ms)', (r) => r.whole.ms.p95, 1], ['Image p99 (ms)', (r) => r.whole.ms.p99, 1], ['Image la plus longue (ms)', (r) => r.whole.ms.max, 0],
  ['Images de plus de 70 ms (pour 1 000)', (r) => r.whole.over70 / r.whole.images * 1000, 1], ['Images de plus de 100 ms', (r) => r.whole.over100, 0],
  ['Temps simulé / temps réel (%)', (r) => r.whole.simulated * 100, 1], ['Terrain complet à la distance de vue (% du temps)', (r) => r.whole.covered * 100, 1], ['Terrain chargé, au pire (m)', (r) => r.whole.loaded.least, 0],
  ['Sol aussi fin que prévu (% du temps)', (r) => r.whole.sharp?.time * 100, 1], ['Finesse du sol, au pire (% de sa portée)', (r) => r.whole.sharp?.least * 100, 0],
  ['Terrain : ms de calcul par seconde de conduite', (r) => r.whole.ground.cost, 0], ['Parcelles calculées par seconde', (r) => r.whole.ground.computed, 1], ['Une parcelle, en moyenne (ms)', (r) => r.whole.ground.tile?.mean ?? 0, 1],
  ['Demande → en place, p95 (ms)', (r) => r.whole.ground.delay?.p95 ?? 0, 0], ['Calculées, jamais vues', (r) => r.whole.ground.unseen + r.whole.ground.forgotten, 0], ['Calculées en urgence', (r) => r.whole.ground.urgent, 0],
  ['Page : ms de processeur par seconde', (r) => r.cpu.processes.renderer ?? 0, 0], ['Dont ses workers (ms)', (r) => r.cpu.threads['renderer DedicatedWorker'] ?? NaN, 0], ['Pilote graphique : ms de processeur par seconde', (r) => r.cpu.processes.GPU ?? 0, 0],
  ['Mémoire de la page à l’arrivée (Mo)', (r) => r.memory?.rows.at(-1)?.[1] ?? NaN, 0], ['Mémoire du pilote graphique à l’arrivée (Mo)', (r) => r.memory?.rows.at(-1)?.[2] ?? NaN, 0],
  ['JavaScript par image (ms)', (r) => r.whole.main.mean, 1], ['JavaScript de l’image la plus lente (ms)', (r) => r.waits?.longest[0][0] ?? NaN, 0], ['Dont travail, sans l’attente d’un processeur (ms)', (r) => r.waits?.longest[0][1] ?? NaN, 0],
  ['Retard pris par le son (ms)', (r) => r.sound?.late ?? NaN, 0],
  ['Physique par image (ms)', (r) => r.whole.js.physics?.mean ?? 0, 1], ['Carte graphique par image (ms)', (r) => r.whole.gpu?.total.mean ?? 0, 1], ['Dont la scène (ms)', (r) => r.whole.gpu?.scene?.mean ?? 0, 1],
  ['Appels de dessin', (r) => r.whole.calls, 0], ['Triangles', (r) => r.whole.triangles, 0], ['Petit calcul témoin, médiane (ms)', (r) => median(r.witness), 2],
  ['Cœur le plus rapide, médiane (MHz)', clockOf(1), 0], ['Puce graphique, médiane (MHz)', clockOf(2), 0], ['Température, médiane (°C)', clockOf(3), 0], ['Processeur pris par d’autres programmes pendant le trajet (%)', (r) => r.meanwhile ?? NaN, 0],
];

/** Medians, their spread, and the change from the first variant: said to be unsure when the runs overlap. */
export function table(results) {
  const names = [...new Set(results.map((r) => r.variant))], of = (name, f) => results.filter((r) => r.variant === name && !r.failed && !r.disturbed).map(f).filter(Number.isFinite);
  const lines = [`| | ${names.join(' | ')} |`, `|---|${names.map(() => '---:').join('|')}|`];
  for (const [title, f, digits] of ROWS) {
    const base = of(names[0], f);
    if (!names.some((name) => of(name, f).length)) continue;
    lines.push(`| ${title} | ${names.map((name, k) => {
      const v = of(name, f);
      if (!v.length) return '—';
      const [low, high] = [Math.min(...v), Math.max(...v)], text = `${median(v).toFixed(digits)}${v.length > 1 ? ` (${low.toFixed(digits)} à ${high.toFixed(digits)})` : ''}`;
      if (!k || !base.length || base.length < 2 || v.length < 2) return text;
      const apart = low > Math.max(...base) || high < Math.min(...base), change = median(base) ? (100 * (median(v) - median(base))) / median(base) : 0;
      return `${text} ${apart ? `**${change > 0 ? '+' : ''}${change.toFixed(0)} %**` : '≈'}`;
    }).join(' | ')} |`);
  }
  return lines.join('\n');
}

const RESOURCES = { geometries: ['Géométries', 1], textures: ['Textures', 1], programs: ['Programmes', 1], heapUsedBytes: ['Mémoire JavaScript (Mo)', 2 ** 20] };
/** What a long ride keeps: a delta that stays near zero once the first kilometres are over means that nothing leaks. */
export function resources(results) {
  const lines = ['| | Après les premiers kilomètres | À l’arrivée | Écart | Au plus haut |', '|---|---:|---:|---:|---:|'];
  for (const r of results.filter((o) => !o.failed)) for (const [key, [title, unit]] of Object.entries(RESOURCES)) {
    const m = r.resources.metrics[key], show = (n) => (n === null || n === undefined ? '—' : round(n / unit, unit > 1 ? 1 : 0));
    if (m) lines.push(`| ${r.variant} : ${title} | ${show(m.settled)} | ${show(m.end)} | ${show(m.delta)} | ${show(m.peak)} (à ${round(m.peakMetres / 1000)} km) |`);
  }
  return lines.join('\n');
}

/** `plugged` is null for a machine that does not say. */
export function powerOf() {
  const mains = list('/sys/class/power_supply').filter((n) => read(`/sys/class/power_supply/${n}/type`) === 'Mains').map((n) => read(`/sys/class/power_supply/${n}/online`));
  return { plugged: mains.length ? mains.includes('1') : null, profile: read('/sys/firmware/acpi/platform_profile'), governor: read('/sys/devices/system/cpu/cpu0/cpufreq/scaling_governor') };
}
export const conditionsOf = (query) => ({
  date: new Date().toISOString(), machine: hostname(), processor: cpus()[0].model, threads: cpus().length, system: release(), cores: Number(process.env.CORES) || null, slower: Number(process.env.SLOWER) || null, power: powerOf(), query,
});

export async function ride({ variants, runs, query = '', out, pause = 0, again = 0, title = 'Parcours à 300 km/h' }) {
  const most = Number(process.env.DISTURBED || 25), kept = variants.map(parse), results = [], conditions = conditionsOf(query);
  await mkdir(out, { recursive: true });
  for (let n = 1; n <= runs; n++) for (const variant of n % 2 ? kept : [...kept].reverse()) {
    const started = Date.now();
    let result;
    for (;;) {
      result = await runOnce(variant, query).catch((error) => ({ failed: String(error.message).slice(0, 500) }));
      results.push({ variant: variant.name, query: variant.query, run: n, ...result });
      if (!(result.meanwhile > most) || again-- <= 0) break;
      results.at(-1).disturbed = true; // kept in the file, left out of the table
      console.log(`${n}/${runs} ${variant.name}: refait, les autres programmes ont pris ${result.meanwhile} % du processeur`);
    }
    await writeFile(`${out}/results.json`, JSON.stringify({ conditions, results }));
    if (process.env.MEMORY) console.log(`${n}/${runs} ${variant.name}: ${result.failed ?? `${result.whole.fps} images/s sur ${result.rules.length / 1000} km`} (${Math.round((Date.now() - started) / 1000)} s)`);
    else console.log(`${n}/${runs} ${variant.name}: ${result.failed ?? `${result.whole.fps} images/s, p95 ${result.whole.ms.p95} ms, terrain ${result.whole.ground.cost} ms/s, ${Math.round(result.whole.covered * 100)} % complet${result.whole.sharp ? `, ${Math.round(result.whole.sharp.time * 100)} % fin` : ''}, autres programmes ${result.meanwhile} %${result.errors.length ? `, ${result.errors.length} erreurs : ${result.errors[0]}` : ''}`} (${Math.round((Date.now() - started) / 1000)} s)`);
    if (pause) await sleep(pause * 1000);
  }
  const first = results.find((r) => !r.failed);
  const report = [`# ${title}`, '', `${conditions.date.slice(0, 16).replace('T', ' ')} · ${conditions.machine} · ${conditions.processor} · ${first?.device.gpu ?? 'aucun passage réussi'} · dessiné en ${first?.device.drawn ?? '?'}`, '',
    `Médiane de ${runs} passage(s) alterné(s), avec le plus petit et le plus grand. En gras, l’écart avec la première colonne quand les passages ne se recouvrent pas ; ≈ : non concluant.`, '', process.env.MEMORY ? resources(results) : table(results), ''].join('\n');
  await writeFile(`${out}/report.md`, report);
  return { conditions, results, report };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { env } = process, { report, results } = await ride({ variants: (env.VARIANTS || 'default').trim().split(/\s+/), runs: Number(env.RUNS || (env.MEMORY ? 1 : 3)), again: Number(env.AGAIN ?? 6), query: env.QUERY, out: env.OUT || `bench-results/ride-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}`, pause: Number(env.PAUSE || 0) });
  console.log(`\n${report}`);
  if (results.some((r) => r.failed || r.errors.length)) process.exitCode = 1;
}
