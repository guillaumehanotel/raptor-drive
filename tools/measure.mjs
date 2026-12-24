// Every measure an ordinary machine has to give, in one go and one file.
//
//   npm ci && npm run measure
//
// From a terminal of its desktop, a laptop being plugged in: Chrome opens full screen, so not through SSH.
// Builds each version from its tag, then drives them one after the other, the runs that decide the most first. The file
// is written after each run: stop whenever you like, and the same command goes on from there. OUT: another folder.
// A short ride comes first, kept out of the results: it says at once what would spoil two hours of measures.
// ONLY=versions,free: those series alone. PAUSE: s between two runs, for the machine to cool down.
// LENGTH=300: rides of so many metres and one run of each, to try the tool itself.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { cp, mkdir, rename, rm, symlink, writeFile } from 'node:fs/promises';
import { hostname } from 'node:os';
import { gunzipSync, gzipSync } from 'node:zlib';

const stop = (message) => { console.error(`\n${message}`); process.exit(1); };
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 20 || (major === 20 && minor < 19) || major === 21 || (major === 22 && minor < 12)) stop(`Node ${process.versions.node} est trop ancien : il faut au moins 20.19, ou 22.12.`);
if (!existsSync('node_modules/playwright')) stop('Lance d’abord npm ci.');
const { probe } = await import('./gpu-heights.mjs'), { conditionsOf, open, parse, powerOf, runOnce, table } = await import('./ride.mjs');

const TRY = Boolean(process.env.LENGTH), OUT = process.env.OUT || `bench-results/measure${TRY ? '-try' : ''}`, BUILDS = 'bench-results/measure-builds', FILE = `${OUT}/raptor-${hostname()}.json.gz`, PAUSE = Number(process.env.PAUSE ?? 20);
/** The versions, by tag. */
const VERSIONS = { reference: 'perf-reference', gains: 'perf-gains', levels: 'perf-levels', smooth: 'perf-smooth' };
const ride = (metres, more = '') => `length=${process.env.LENGTH || metres}${more}`, LONG = ride(10000), SHORT = ride(4000, '&still=3'), PIECE = ride(2000, '&still=3');
const PARTS = ['no-ground', 'no-props', 'no-sites', 'no-vehicle', 'no-sky', 'no-spray', 'no-zombies', 'no-events', 'no-shadows', 'no-mirrors', 'no-clouds', 'no-aa', 'flat'];

/** What is asked, the most useful first. A series compares its variants with the first one. */
const SERIES = [
  { name: 'versions', title: 'Le jeu de départ, le terrain en trois niveaux, puis avec le dessin du sol allégé et moins d’à-coups, 10 km', runs: 3, query: LONG, variants: ['reference@reference', 'levels@levels', 'smooth@smooth'] },
  { name: 'ceiling', title: 'La nouvelle architecture, et ce qu’elle donnerait si son terrain ne coûtait plus rien', runs: 3, query: SHORT, variants: ['smooth@smooth', 'smooth-free@smooth?terrain=ready'] },
  { name: 'waits', title: 'Les images lentes : du travail, ou l’attente d’un processeur ?', runs: 2, query: PIECE, trace: true, variants: ['reference@reference', 'smooth@smooth'] },
  { name: 'parts', title: 'L’image en pièces détachées, une coupure à la fois', runs: 1, query: PIECE, variants: ['all@smooth', ...PARTS.map((part) => `${part}@smooth?render=${part}`), 'all-again@smooth'] },
  { name: 'scale', title: 'La nouvelle architecture, en remontant la résolution', runs: 2, query: SHORT, variants: ['half@smooth', 'three-quarters@smooth?scale=0.75', 'full@smooth?scale=1'] },
  { name: 'free', title: 'Le terrain gratuit, puis le processeur occupé pour rien', runs: 2, query: SHORT, variants: ['normal@reference', 'free@reference?terrain=ready', 'busy1@reference?terrain=ready&busy=1', 'busy3@reference?terrain=ready&busy=3', 'busy6@reference?terrain=ready&busy=6'] },
  { name: 'long', title: 'Dix minutes sans s’arrêter', runs: 1, query: ride(50000), variants: ['smooth@smooth'] },
  { name: 'gains', title: 'Les gains immédiats, un par un', runs: 2, query: SHORT, variants: ['reference@reference', 'rocks@gains', 'workers3@gains?workers=3', 'install2@gains?install=2', 'queue6@gains?queue=6', 'pad13@gains?pad=13', 'steps3@gains?steps=3', 'all@gains?workers=3&install=2&queue=6&pad=13&steps=3'] },
];

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 2 ** 30 }).trim();
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** The game as it was at a tag, built once. */
async function build(version) {
  const tag = VERSIONS[version], commit = git('rev-list', '-n', '1', tag), dir = `${BUILDS}/${version}-${commit.slice(0, 7)}`;
  if (existsSync(`${dir}/index.html`)) return dir;
  const source = `${BUILDS}/source`;
  console.log(`Construction de ${version} (${tag}, ${commit.slice(0, 7)})…`);
  await rm(source, { recursive: true, force: true });
  await mkdir(source, { recursive: true });
  execFileSync('tar', ['-x', '-f', '-', '-C', source], { input: execFileSync('git', ['archive', '--format=tar', tag], { maxBuffer: 2 ** 30 }) });
  await symlink(`${process.cwd()}/node_modules`, `${source}/node_modules`, 'junction');
  execFileSync('node', ['node_modules/vite/bin/vite.js', 'build', '--logLevel', 'error'], { cwd: source, stdio: 'inherit' });
  await cp(`${source}/dist`, `${dir}-new`, { recursive: true });
  await rename(`${dir}-new`, dir);
  await rm(source, { recursive: true, force: true });
  await sleep(PAUSE * 3000); // building heats the machine
  return dir;
}

/** What is wrong with this machine or with this Chrome, if anything is. */
async function rehearse() {
  const { failed, device } = await runOnce({ dist: await build('smooth'), query: '' }, 'length=300&still=1').catch((error) => ({ failed: error.message }));
  if (failed) return /Executable doesn|distribution .chrome/.test(failed) ? 'Google Chrome est introuvable : installe-le.' : failed.slice(0, 1500);
  if (device.hidden) return 'La fenêtre de Chrome était cachée. Laisse-la devant, et ne touche plus au PC.';
  if (device.drawn !== '960×540') return `Le jeu a dessiné en ${device.drawn} au lieu de 960×540.`;
  return null;
}

function reportOf({ conditions, series, heights }) {
  const lines = [`# Raptor Drive sur ${conditions.machine}`, '', `${conditions.date.slice(0, 16).replace('T', ' ')} · ${conditions.processor} · secteur : ${{ true: 'oui', false: 'non' }[conditions.power.plugged] ?? '?'} · profil : ${conditions.power.profile ?? '?'}`, ''];
  for (const { name, title, query } of SERIES) {
    const results = series[name] ?? [];
    if (results.some((r) => !r.failed)) lines.push(`## ${title}`, '', `\`${query}\``, '', table(results), '');
  }
  if (heights) lines.push('## Hauteurs calculées par la carte graphique, prototype', '', heights.failed ?? `Un carré de 65 × 65 points : ${heights.square.median ?? '(non mesurable)'} ms de carte graphique (au pire ${heights.square.worst ?? '?'}), relu ${heights.delay.median} ms plus tard (au pire ${heights.delay.worst}).`, '');
  return lines.join('\n');
}

if (process.platform === 'linux' && !process.env.DISPLAY && !process.env.WAYLAND_DISPLAY) {
  stop('Lance cette commande depuis un terminal du bureau : elle ouvre Chrome en plein écran, ce que SSH ne permet pas.');
}
// Two hours without a hand on the mouse: the screen must not go dark, or Chrome stops drawing. Until this process is gone.
const watching = ['tail', `--pid=${process.pid}`, '-f', '/dev/null'];
for (const [holder, ...options] of [['gnome-session-inhibit', '--inhibit', 'idle:suspend'], ['systemd-inhibit', '--what=idle:sleep', '--who=raptor-drive', '--why=mesures']]) {
  spawn(holder, [...options, ...watching], { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
}
const only = process.env.ONLY?.split(','), wanted = SERIES.filter(({ name }) => !only || only.includes(name));
await mkdir(OUT, { recursive: true });
const kept = existsSync(FILE) ? JSON.parse(gunzipSync(readFileSync(FILE))) : { conditions: conditionsOf(''), series: {} };
if (powerOf().plugged === false) console.log('Attention : le PC est sur batterie, les mesures seront plus lentes. Branche-le puis relance.');

const plan = wanted.flatMap(({ name, runs, query, variants, trace = false }) => Array.from({ length: TRY ? 1 : runs }, (_, n) => (n % 2 ? [...variants].reverse() : variants).map((variant) => ({ series: name, common: query, trace, run: n + 1, variant: parse(variant) }))).flat());
const isDone = ({ series, run, variant }) => (kept.series[series] ?? []).some((r) => r.variant === variant.name && r.run === run && !r.failed);
const toDo = () => plan.filter((step) => !isDone(step)), save = async () => {
  await writeFile(`${FILE}.new`, gzipSync(JSON.stringify(kept)));
  await rename(`${FILE}.new`, FILE);
  await writeFile(`${OUT}/report.md`, reportOf(kept));
};
if (toDo().length) {
  console.log('Un court essai d’abord. Ensuite, ne touche plus au PC : Ctrl+C pour arrêter, la même commande reprend où elle en était.');
  const wrong = await rehearse();
  if (wrong) stop(`L’essai a échoué, rien n’a été mesuré. ${wrong}`);
}
if (!kept.heights) {
  // The radical option: what heights computed by the graphics card would cost here.
  const browser = await open(), late = new Promise((_, fail) => setTimeout(() => fail(Error('Rien après 60 s.')), 60000).unref());
  kept.heights = await Promise.race([probe(browser), late]).catch((error) => ({ failed: String(error.message).slice(0, 500) }));
  await browser.close();
  await save();
}
let driven = 0, spent = 0, failures = 0;
for (const [n, step] of plan.entries()) {
  if (isDone(step)) continue;
  const { series, common, trace, run, variant } = step, dist = await build(variant.dist), started = Date.now();
  const result = await runOnce({ dist, query: variant.query }, common, trace).catch((error) => ({ failed: String(error.message).slice(0, 500) }));
  (kept.series[series] ??= []).push({ variant: variant.name, query: variant.query, version: dist.split('/').at(-1), run, ...result });
  await save();
  const seconds = Math.round((Date.now() - started) / 1000), left = plan.slice(n + 1).filter((other) => !isDone(other)).length;
  spent += seconds + PAUSE;
  driven++;
  console.log(`${n + 1}/${plan.length} ${series} ${variant.name} (${run}) : ${result.failed ?? `${result.whole.fps} images/s, p95 ${result.whole.ms.p95} ms`} (${seconds} s), encore ${Math.round((left * spent) / driven / 60)} min`);
  failures = result.failed ? failures + 1 : 0;
  if (failures === 3) stop(`Trois échecs de suite, j’arrête là. Ce qui a été mesuré est dans ${process.cwd()}/${FILE}`);
  if (left) await sleep(PAUSE * 1000);
}
const missing = toDo().length;
console.log(`\n${missing ? `${missing} passage(s) sur ${plan.length} ont échoué : la même commande les refait.` : 'Terminé.'} Le fichier à rapporter : ${process.cwd()}/${FILE}`);
