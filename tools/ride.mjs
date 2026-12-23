// The same ten kilometres at 300 km/h in the real game, one version or setting after the other, several times.
//
//   npm run build && node tools/ride.mjs
//   VARIANTS="before@/path/to/another/dist after three?workers=3" RUNS=3 node tools/ride.mjs
//
// A variant is a name, then maybe @ and another build, then maybe ? and what to add to the address (see README).
// QUERY: added to every address. OUT: where the results go. LIMIT: s before a run is given up.
// From WSL the pictures come from Chrome on Windows, the only way to the graphics card that is safe there.
// CORES=8: only that many logical processors, on Windows. SOFTWARE=1: no graphics card, to check the tool itself.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { cpus, hostname, release } from 'node:os';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { launchOnCard } from './gpu.mjs';

const WINDOWS = /microsoft/i.test(release());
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
  if (WINDOWS) return launchOnCard({ cores: Number(process.env.CORES) || 0 });
  const options = { headless: false, args: ['--start-fullscreen', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required'] };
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

/** Share of the processors that something else already uses, 0..100, measured for two seconds. */
export async function busy() {
  if (WINDOWS) {
    // Counters have the names of the language of Windows, not these.
    const command = `$read = { Get-CimInstance Win32_PerfRawData_PerfOS_Processor | Where-Object Name -eq '_Total' }; $a = & $read; Start-Sleep 2; $b = & $read;
      (100 * (1 - ($b.PercentProcessorTime - $a.PercentProcessorTime) / ($b.Timestamp_Sys100NS - $a.Timestamp_Sys100NS))).ToString([cultureinfo]::InvariantCulture)`;
    return new Promise((done) => execFile('powershell.exe', ['-NoProfile', '-Command', command], (error, out) => done(error || !out.trim() ? null : round(Number(out)))));
  }
  const times = () => read('/proc/stat').split('\n')[0].trim().split(/\s+/).slice(1).map(Number), before = times();
  await sleep(2000);
  const spent = times().map((t, k) => t - before[k]), all = spent.slice(0, 8).reduce((a, b) => a + b, 0);
  return round((100 * (all - spent[3] - spent[4])) / all);
}

/** One run of one variant: the report of the game, what the processors spent, and the state of the machine. */
export async function runOnce({ dist, query }, common) {
  const others = await busy(), server = await preview({ logLevel: 'error', build: { outDir: dist }, preview: { host: '127.0.0.1', port: 0 } });
  const browser = await open();
  try {
    const page = await browser.newPage(WINDOWS || process.env.SOFTWARE ? { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 } : { viewport: null }), errors = new Set();
    page.on('pageerror', (e) => errors.add(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/radio|net::/i.test(m.text())) errors.add(m.text().slice(0, 300)); });
    const cdp = await browser.newBrowserCDPSession(), processes = async () => (await cdp.send('SystemInfo.getProcessInfo')).processInfo;
    const params = new URLSearchParams({ bench: 'ride' });
    for (const [k, v] of new URLSearchParams([common, query].filter(Boolean).join('&'))) params.set(k, v);
    const limit = Number(process.env.LIMIT || 900) * 1000, reach = (state) => page.waitForFunction((s) => window.__rideState === s || document.querySelector('#loading-text')?.textContent.startsWith('Erreur'), state, { timeout: limit, polling: 250 });
    await page.goto(`${server.resolvedUrls.local[0]}?${params}`);
    await reach('riding');
    const from = await processes(), before = threads(from), started = Date.now(), watch = machine();
    await reach('arriving');
    const to = await processes(), after = threads(to), seconds = (Date.now() - started) / 1000, clocks = watch.stop();
    await reach('done');
    const report = await page.evaluate(() => { if (!window.__ride) throw Error(document.querySelector('#loading-text').textContent); return window.__ride; });
    assert(!/swiftshader|llvmpipe/i.test(report.device.gpu) || process.env.SOFTWARE, `No graphics card: ${report.device.gpu}`);
    const spent = {};
    for (const p of to) { const old = from.find((q) => q.id === p.id); if (old) spent[p.type] = round((spent[p.type] ?? 0) + (p.cpuTime - old.cpuTime) * 1000 / seconds); }
    const byThread = Object.fromEntries(Object.entries(after).map(([k, v]) => [k, round((v - (before[k] ?? 0)) * 1000 / seconds)]).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]));
    return { ...report, cpu: { processes: spent, threads: byThread }, machine: clocks, others, errors: [...errors] };
  } finally {
    await browser.close().catch(() => {});
    await server.close();
  }
}

const ROWS = [
  ['Images par seconde', (r) => r.whole.fps, 1], ['Image p50 (ms)', (r) => r.whole.ms.p50, 1], ['Image p95 (ms)', (r) => r.whole.ms.p95, 1], ['Image p99 (ms)', (r) => r.whole.ms.p99, 1], ['Image la plus longue (ms)', (r) => r.whole.ms.max, 0],
  ['Images de plus de 70 ms (pour 1 000)', (r) => r.whole.over70 / r.whole.images * 1000, 1], ['Images de plus de 100 ms', (r) => r.whole.over100, 0],
  ['Temps simulé / temps réel (%)', (r) => r.whole.simulated * 100, 1], ['Terrain complet à la distance de vue (% du temps)', (r) => r.whole.covered * 100, 1], ['Terrain chargé, au pire (m)', (r) => r.whole.loaded.least, 0],
  ['Sol aussi fin que prévu (% du temps)', (r) => r.whole.sharp?.time * 100, 1], ['Finesse du sol, au pire (% de sa portée)', (r) => r.whole.sharp?.least * 100, 0],
  ['Terrain : ms de calcul par seconde de conduite', (r) => r.whole.ground.cost, 0], ['Parcelles calculées par seconde', (r) => r.whole.ground.computed, 1], ['Une parcelle, en moyenne (ms)', (r) => r.whole.ground.tile?.mean ?? 0, 1],
  ['Demande → en place, p95 (ms)', (r) => r.whole.ground.delay?.p95 ?? 0, 0], ['Calculées, jamais vues', (r) => r.whole.ground.unseen + r.whole.ground.forgotten, 0], ['Calculées en urgence', (r) => r.whole.ground.urgent, 0],
  ['Page : ms de processeur par seconde', (r) => r.cpu.processes.renderer ?? 0, 0], ['Pilote graphique : ms de processeur par seconde', (r) => r.cpu.processes.GPU ?? 0, 0],
  ['JavaScript par image (ms)', (r) => r.whole.main.mean, 1], ['Physique par image (ms)', (r) => r.whole.js.physics?.mean ?? 0, 1], ['Carte graphique par image (ms)', (r) => r.whole.gpu?.total.mean ?? 0, 1], ['Dont la scène (ms)', (r) => r.whole.gpu?.scene?.mean ?? 0, 1],
  ['Appels de dessin', (r) => r.whole.calls, 0], ['Triangles', (r) => r.whole.triangles, 0], ['Petit calcul témoin, médiane (ms)', (r) => median(r.witness), 2], ['Processeur déjà pris par autre chose avant le départ (%)', (r) => r.others ?? NaN, 0],
];

/** Medians, their spread, and the change from the first variant: said to be unsure when the runs overlap. */
export function table(results) {
  const names = [...new Set(results.map((r) => r.variant))], of = (name, f) => results.filter((r) => r.variant === name && !r.failed).map(f).filter(Number.isFinite);
  const lines = [`| | ${names.join(' | ')} |`, `|---|${names.map(() => '---:').join('|')}|`];
  for (const [title, f, digits] of ROWS) {
    const base = of(names[0], f);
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

export const conditionsOf = (query) => ({
  date: new Date().toISOString(), machine: hostname(), processor: cpus()[0].model, threads: cpus().length, system: release(), cores: Number(process.env.CORES) || null,
  power: read('/sys/class/power_supply/AC/online') ?? read('/sys/class/power_supply/ADP1/online') ?? read('/sys/class/power_supply/AC0/online'), profile: read('/sys/firmware/acpi/platform_profile'), governor: read('/sys/devices/system/cpu/cpu0/cpufreq/scaling_governor'), query,
});

export async function ride({ variants, runs, query = '', out, pause = 0, title = 'Parcours à 300 km/h' }) {
  const kept = variants.map(parse), results = [], conditions = conditionsOf(query);
  await mkdir(out, { recursive: true });
  for (let n = 1; n <= runs; n++) for (const variant of n % 2 ? kept : [...kept].reverse()) {
    const started = Date.now();
    const result = await runOnce(variant, query).catch((error) => ({ failed: String(error.message).slice(0, 500) }));
    results.push({ variant: variant.name, query: variant.query, run: n, ...result });
    await writeFile(`${out}/results.json`, JSON.stringify({ conditions, results }));
    console.log(`${n}/${runs} ${variant.name}: ${result.failed ?? `${result.whole.fps} images/s, p95 ${result.whole.ms.p95} ms, terrain ${result.whole.ground.cost} ms/s, ${Math.round(result.whole.covered * 100)} % complet${result.whole.sharp ? `, ${Math.round(result.whole.sharp.time * 100)} % fin` : ''}, machine déjà prise à ${result.others} %${result.errors.length ? `, ${result.errors.length} erreurs : ${result.errors[0]}` : ''}`} (${Math.round((Date.now() - started) / 1000)} s)`);
    if (pause) await sleep(pause * 1000);
  }
  const first = results.find((r) => !r.failed);
  const report = [`# ${title}`, '', `${conditions.date.slice(0, 16).replace('T', ' ')} · ${conditions.machine} · ${conditions.processor} · ${first?.device.gpu ?? 'aucun passage réussi'} · dessiné en ${first?.device.drawn ?? '?'}`, '',
    `Médiane de ${runs} passage(s) alterné(s), avec le plus petit et le plus grand. En gras, l’écart avec la première colonne quand les passages ne se recouvrent pas ; ≈ : non concluant.`, '', table(results), ''].join('\n');
  await writeFile(`${out}/report.md`, report);
  return { conditions, results, report };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { env } = process, { report, results } = await ride({ variants: (env.VARIANTS || 'default').trim().split(/\s+/), runs: Number(env.RUNS || 3), query: env.QUERY, out: env.OUT || `bench-results/ride-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}`, pause: Number(env.PAUSE || 0) });
  console.log(`\n${report}`);
  if (results.some((r) => r.failed || r.errors.length)) process.exitCode = 1;
}
