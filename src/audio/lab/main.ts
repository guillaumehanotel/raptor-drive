import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import { NAMES } from '../../cars';
import { costOf, loudnessOf } from '../bench';
import { speedIn } from '../drivetrain';
import { type Exhaust, fitted, type Motor, MOTORS, STOCK } from '../motors';
import { placeOf, SCENARIOS, type Spot, SPOTS, TestDrive } from '../scenarios';
import { Simulated } from '../simulated';
import { fetchSimulator } from '../simulator';
import type { Telemetry } from '../synth';
import workletUrl from '../synth.worklet.ts?worker&url';
import type { News } from '../synth.worklet';
import { Blind, type Made, VOICES } from './blind';
import { chosen, el, input, radios } from './dom';

const RATE = 48000, BLOCK_TIME = (128 / RATE) * 1e6; // µs
const HAND = 'hand';

const [motorBox, swapBox] = ['motor', 'swap'].map((id) => el<HTMLSelectElement>(id));
const [volume, solo, loop, rpm, load, gear, boost, silencer, length, uneven] = ['volume', 'solo', 'loop', 'rpm', 'load', 'gear', 'boost', 'silencer', 'length', 'uneven'].map(input);
const [playButton, measureButton, copyButton, restoreButton] = ['play', 'measure', 'copy', 'restore'].map((id) => el<HTMLButtonElement>(id));
const format = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

/** The engine simulator and what it knows, or nothing where it cannot run. */
const simulator = fetchSimulator().then(async (bytes) => ({ bytes, knows: await Simulated.load(bytes, RATE) })).catch((error) => { console.warn('Simulator', error); return null; });
let engine: ArrayBuffer | null = null, simulated: Motor[] = [];

let sound: { context: AudioContext; node: AudioWorkletNode; gain: GainNode; meter: AnalyserNode } | null = null;
let drive: TestDrive | null = null;
let playing = false, clock = 0, last = 0;
let voice: Made = 'simulated';
/** What brings the louder of the two voices down to the other. */
let balance: Record<Made, number> = { simulated: 1, raw: 1 };

const motor = () => motorBox.value as Motor;
/** The engine under its bonnet: its own, or the one of another vehicle. */
const heart = () => (swapBox.value || motorBox.value) as Motor;
const place = () => ({ ...placeOf(chosen('place') as Spot, motor()), solo: solo.checked });
const hush = () => sound?.gain.gain.setTargetAtTime(playing ? Number(volume.value) ** 1.5 * balance[voice] : 0, sound.context.currentTime, 0.02);
const tell = (news: News) => sound?.node.port.postMessage(news);

function speak(made: Made) {
  voice = made;
  tell({ voice });
  hush();
}

/** The exhaust of the page, on the engine that plays. */
function wear() {
  const exhaust: Exhaust = { silencer: Number(silencer.value), length: Number(length.value), uneven: Number(uneven.value), exits: Number(chosen('exits')) as Exhaust['exits'] };
  restoreButton.disabled = JSON.stringify(exhaust) === JSON.stringify(STOCK);
  readExhaust();
  tell({ exhaust });
}
function readExhaust() {
  for (const slider of [silencer, length, uneven]) el(`${slider.id}-value`).textContent = `${format.format(100 * Number(slider.value))} %`;
}
function restore() {
  for (const slider of [silencer, length, uneven]) slider.value = slider.defaultValue;
  document.querySelector<HTMLInputElement>('input[name="exits"]')!.checked = true;
  wear();
}

const levels = new Map<string, Promise<Record<Made, number>>>();
let asked = '';
/** Both voices as loud as each other on the drive they are about to play: else the louder one always seems better. Another exhaust may well be louder. */
async function weigh() {
  const scenario = chosen('drive') === HAND ? undefined : chosen('drive'), telemetry = { ...(scenario ? {} : byHand()), ...place() }, trial = { motor: motor(), swap: heart(), scenario, telemetry, rate: RATE };
  const key = JSON.stringify(trial);
  if (!levels.has(key)) levels.set(key, (async () => {
    if (!simulated.includes(trial.swap)) return { simulated: 1, raw: 1 };
    const [a, b] = await Promise.all([loudnessOf({ ...trial, voice: 'simulated', engine }), loudnessOf({ ...trial, voice: 'raw', engine: null })]), low = Math.min(a, b);
    return { simulated: 10 ** ((low - a) / 20), raw: 10 ** ((low - b) / 20) };
  })());
  if (asked !== key) balance = { simulated: 1, raw: 1 }; // close already: tools/level-engines.mjs
  asked = key;
  const found = await levels.get(key)!;
  if (asked !== key) return; // something else was chosen meanwhile
  balance = found;
  hush();
}

async function wake() {
  if (!sound) {
    const context = new AudioContext({ latencyHint: 'interactive', sampleRate: RATE });
    await context.audioWorklet.addModule(workletUrl);
    const node = new AudioWorkletNode(context, 'vehicle-synth', { numberOfInputs: 0, outputChannelCount: [2] });
    const gain = new GainNode(context, { gain: 0 }), meter = new AnalyserNode(context, { fftSize: 8192 });
    node.connect(gain).connect(meter).connect(context.destination);
    sound = { context, node, gain, meter };
    if (engine) tell({ engine, steadfast: true });
    tell({ voice });
    wear();
  }
  await sound.context.resume();
}

let request = 0;
async function play() {
  const own = ++request;
  playing = false; // what was playing would go on moving the gauges
  hush();
  await wake();
  const weighed = weigh();
  if (blind.running) await weighed; // a level that settles would tell one from the other
  if (own !== request) return; // stopped, or something else is played, meanwhile
  const scenario = SCENARIOS.find((s) => s.id === chosen('drive'));
  drive = scenario ? new TestDrive(motor(), scenario, heart()) : null;
  clock = 0;
  last = performance.now();
  playing = true;
  playButton.textContent = 'Arrêter';
  hush();
}

function stop() {
  request++;
  playing = false;
  playButton.textContent = 'Lire';
  hush();
}

/** The engine under the sliders, on a road where it pulls that hard. */
const byHand = (): Telemetry => ({
  motor: heart(), rpm: Number(rpm.value), running: 1, cranking: 0, load: Number(load.value), gear: Number(gear.value), shifting: false, cut: false,
  limiting: Number(rpm.value) >= MOTORS[heart()].redline && Number(load.value) > 0.3, speed: speedIn(motor(), Number(gear.value), Number(rpm.value), heart()), contact: 1, slide: 0, sand: 0, gravel: 0, firm: 1, wet: 0,
  suspension: 0, brake: 0, scrape: 0, boost: boost.checked ? 1 : 0, approach: 0, ...place(),
});

function frame(now: number) {
  requestAnimationFrame(frame);
  if (!playing || !sound) return;
  let telemetry: Telemetry | null = null;
  if (drive) {
    clock += Math.min(0.1, (now - last) / 1000);
    while (drive.time < clock && !drive.over) telemetry = drive.step();
    if (telemetry) show(telemetry);
    input('progress').value = String(drive.time / drive.scenario.seconds);
    if (drive.over) loop.checked || blind.running ? void play() : stop();
  } else telemetry = byHand();
  last = now;
  if (telemetry) tell({ telemetry: { ...telemetry, ...place() }, hits: [] });
}

/** The gauges move by themselves during a drive. */
function show(t: Telemetry) {
  rpm.value = String(t.rpm);
  load.value = String(t.load);
  gear.value = String(t.gear);
  boost.checked = t.boost > 0.5;
  read();
}

function read() {
  el('rpm-value').textContent = `${format.format(Number(rpm.value))} tr/min`;
  el('load-value').textContent = `${format.format(100 * Number(load.value))} %`;
  el('gear-value').textContent = gear.value;
}

/** Sliders to the size of the engine, free only without a drive. */
function prepare() {
  const { idle, redline, ratios, gearbox } = fitted(motor(), heart()), hand = chosen('drive') === HAND;
  motorBox.disabled = blind.running;
  swapBox.disabled = blind.running || gearbox === 'none';
  arrange();
  rpm.min = String(idle);
  rpm.max = String(Math.round(redline * 1.025));
  gear.max = String(ratios.length);
  for (const slider of [rpm, load, gear, boost]) slider.disabled = !hand;
  gear.disabled ||= ratios.length < 2 || gearbox === 'none';
  el('progress').hidden = hand;
  rpm.value = String(hand ? idle + 0.45 * (redline - idle) : idle);
  load.value = hand ? '0.6' : '0';
  gear.value = hand ? String(Math.min(3, ratios.length)) : '1';
  boost.checked = false;
  input('progress').value = '0';
  read();
}

/** Only what makes a difference: RawCommit knows no pipes. */
function arrange() {
  el('voices').hidden = blind.running || !simulated.includes(heart());
  el('exhaust').hidden = el('voices').hidden || voice !== 'simulated';
}

function choose() {
  prepare();
  void play();
}

let report = '';
async function measureAll() {
  measureButton.disabled = true;
  copyButton.hidden = true;
  stop();
  const table = el<HTMLTableElement>('costs'), body = table.tBodies[0], motors = Object.keys(MOTORS) as Motor[], lines: string[] = [];
  body.replaceChildren();
  table.hidden = false;
  for (const [i, id] of motors.entries()) {
    const cells = [NAMES[id].full];
    for (const made of Object.keys(VOICES) as Made[]) {
      el('measuring').textContent = `${i + 1} / ${motors.length}`;
      const { mean, worst } = made === 'raw' || simulated.includes(id) ? await costOf({ motor: id, voice: made, engine: made === 'raw' ? null : engine, rate: RATE }) : { mean: 0, worst: 0 };
      cells.push(...[mean, worst].map((µs) => (µs ? `${format.format(µs)} µs` : '')));
    }
    body.insertRow().append(...cells.map((text) => Object.assign(document.createElement('td'), { textContent: text })));
    lines.push(cells.join('\t'));
  }
  el('measuring').textContent = '';
  report = [`${navigator.hardwareConcurrency} processeurs, ${navigator.userAgent}`, `Bloc de ${format.format(BLOCK_TIME)} µs : moteur simulé (moyenne, 1 % les plus longs), puis ancien`, ...lines].join('\n');
  copyButton.hidden = measureButton.disabled = false;
}

const blind = new Blind(() => simulated, (id, made) => { motorBox.value = id; swapBox.value = ''; restore(); speak(made); choose(); }, speak, () => { speak(chosen('voice') as Made); prepare(); stop(); });
motorBox.append(...(Object.keys(MOTORS) as Motor[]).map((id) => new Option(NAMES[id].full, id)));
swapBox.append(new Option('D’origine', ''));
radios('voices', 'voice', Object.entries(VOICES), (made) => { speak(made as Made); arrange(); });
radios('exits', 'exits', [['0', 'D’origine'], ['1', 'Une'], ['2', 'Deux']], wear);
radios('drives', 'drive', [...SCENARIOS.map(({ id, label }): [string, string] => [id, label]), [HAND, 'À la main']], choose);
radios('places', 'place', Object.entries(SPOTS).map(([id, { label }]) => [id, label]), () => { if (playing) void weigh(); });
motorBox.addEventListener('change', () => { swapBox.value = ''; });
for (const box of [motorBox, swapBox]) box.addEventListener('change', () => { const was = playing; prepare(); if (was) void play(); });
for (const slider of [silencer, length, uneven]) {
  slider.addEventListener('input', readExhaust);
  slider.addEventListener('change', wear); // once let go: the pipes start empty again each time
}
restoreButton.addEventListener('click', restore);
for (const slider of [rpm, load, gear]) slider.addEventListener('input', read);
for (const slider of [rpm, load, gear, boost, solo]) slider.addEventListener('change', () => { if (playing) void weigh(); });
volume.addEventListener('input', hush);
playButton.addEventListener('click', () => (playing ? stop() : void play()));
measureButton.addEventListener('click', () => void measureAll());
copyButton.addEventListener('click', () => void navigator.clipboard.writeText(report));
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
prepare();
readExhaust();
requestAnimationFrame(frame);
void simulator.then((found) => {
  if (found) {
    engine = found.bytes;
    simulated = (Object.keys(MOTORS) as Motor[]).filter((id) => found.knows.knows(id));
    swapBox.append(...simulated.map((id) => new Option(NAMES[id].full, id)));
  }
  el('blind').hidden = !simulated.length;
  prepare();
});

(window as unknown as { __lab: unknown }).__lab = {
  get playing() { return playing; },
  get voice() { return voice; },
  get balance() { return balance; },
  /** What comes out, in dB. */
  get level() {
    if (!sound) return -Infinity;
    const samples = new Float32Array(sound.meter.fftSize);
    sound.meter.getFloatTimeDomainData(samples);
    return 10 * Math.log10(samples.reduce((sum, x) => sum + x * x, 0) / samples.length + 1e-12);
  },
};
