import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import { NAMES } from '../../cars';
import { type Cost, measure } from '../bench';
import { speedIn } from '../drivetrain';
import { type Motor, MOTORS } from '../motors';
import { SCENARIOS, TestDrive } from '../scenarios';
import type { Telemetry } from '../synth';
import workletUrl from '../synth.worklet.ts?worker&url';

const RATE = 48000, BLOCK_TIME = (128 / RATE) * 1e6; // µs
const HAND = 'hand';
/** Where the ears are. */
const PLACES = {
  behind: { label: 'Derrière', front: 0, distance: 7 },
  ahead: { label: 'Devant', front: 1, distance: 7 },
};
type Place = keyof typeof PLACES;

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const input = (id: string) => el<HTMLInputElement>(id);
const [motorBox, volume, solo, loop, rpm, load, gear, boost] = [el<HTMLSelectElement>('motor'), ...['volume', 'solo', 'loop', 'rpm', 'load', 'gear', 'boost'].map(input)];
const [playButton, measureButton, copyButton] = ['play', 'measure', 'copy'].map((id) => el<HTMLButtonElement>(id));
const format = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }), precise = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });

function radios(field: string, name: string, choices: [string, string][], pick: (value: string) => void): void {
  el(field).append(...choices.map(([value, text], i) => {
    const label = document.createElement('label'), radio = Object.assign(document.createElement('input'), { type: 'radio', name, value, checked: i === 0 });
    radio.addEventListener('click', () => pick(value)); // also when it is already chosen: plays again
    label.append(radio, text);
    return label;
  }));
}
const chosen = (name: string) => document.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)!.value;

let sound: { context: AudioContext; node: AudioWorkletNode; gain: GainNode; meter: AnalyserNode } | null = null;
let drive: TestDrive | null = null;
let playing = false, clock = 0, last = 0;

const motor = () => motorBox.value as Motor;
const loudness = () => (playing ? Number(volume.value) ** 1.5 : 0);
const hush = () => sound?.gain.gain.setTargetAtTime(loudness(), sound.context.currentTime, 0.03);

async function wake() {
  if (!sound) {
    const context = new AudioContext({ latencyHint: 'interactive', sampleRate: RATE });
    await context.audioWorklet.addModule(workletUrl);
    const node = new AudioWorkletNode(context, 'vehicle-synth', { numberOfInputs: 0, outputChannelCount: [2] });
    const gain = new GainNode(context, { gain: 0 }), meter = new AnalyserNode(context, { fftSize: 8192 });
    node.connect(gain).connect(meter).connect(context.destination);
    sound = { context, node, gain, meter };
  }
  await sound.context.resume();
}

async function play() {
  await wake();
  const scenario = SCENARIOS.find((s) => s.id === chosen('drive'));
  drive = scenario ? new TestDrive(motor(), scenario) : null;
  clock = 0;
  last = performance.now();
  playing = true;
  playButton.textContent = 'Arrêter';
  hush();
}

function stop() {
  playing = false;
  playButton.textContent = 'Lire';
  hush();
}

/** The engine under the sliders, on a road where it pulls that hard. */
const byHand = (): Telemetry => ({
  motor: motor(), rpm: Number(rpm.value), running: 1, cranking: 0, load: Number(load.value), gear: Number(gear.value), shifting: false, cut: false,
  limiting: Number(rpm.value) >= MOTORS[motor()].redline && Number(load.value) > 0.3, speed: speedIn(motor(), Number(gear.value), Number(rpm.value)), contact: 1, slide: 0, sand: 0, gravel: 0, firm: 1, wet: 0,
  suspension: 0, brake: 0, scrape: 0, boost: boost.checked ? 1 : 0, front: 0, distance: 7, approach: 0,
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
    if (drive.over) loop.checked ? void play() : stop();
  } else telemetry = byHand();
  last = now;
  if (!telemetry) return;
  const { front, distance } = PLACES[chosen('place') as Place];
  sound.node.port.postMessage({ telemetry: { ...telemetry, front, distance, solo: solo.checked }, hits: [] });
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
  const { idle, redline, ratios, gearbox } = MOTORS[motor()], hand = chosen('drive') === HAND;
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
  table.tHead!.innerHTML = '<tr><th>Véhicule</th><th>Moyenne</th><th>1 % les plus longs</th><th>Part du temps disponible</th></tr>';
  body.replaceChildren();
  table.hidden = false;
  const add = (name: string, { mean, worst }: Cost) => {
    const cells = [name, `${format.format(mean)} µs`, `${format.format(worst)} µs`, `${precise.format((100 * mean) / BLOCK_TIME)} %`];
    body.insertRow().append(...cells.map((text) => Object.assign(document.createElement('td'), { textContent: text })));
    lines.push(cells.join('\t'));
  };
  for (const [i, id] of motors.entries()) {
    el('measuring').textContent = `${i + 1} / ${motors.length}`;
    add(NAMES[id].full, await measure({ motor: id, rate: RATE, seconds: 6 }));
  }
  el('measuring').textContent = '';
  report = [`${navigator.hardwareConcurrency} processeurs, ${navigator.userAgent}`, `Bloc de ${format.format(BLOCK_TIME)} µs`, ...lines].join('\n');
  copyButton.hidden = measureButton.disabled = false;
}

motorBox.append(...(Object.keys(MOTORS) as Motor[]).map((id) => new Option(NAMES[id].full, id)));
radios('drives', 'drive', [...SCENARIOS.map(({ id, label }): [string, string] => [id, label]), [HAND, 'À la main']], choose);
radios('places', 'place', Object.entries(PLACES).map(([id, { label }]) => [id, label]), () => {});
motorBox.addEventListener('change', () => { const was = playing; prepare(); if (was) void play(); });
for (const slider of [rpm, load, gear]) slider.addEventListener('input', read);
volume.addEventListener('input', hush);
playButton.addEventListener('click', () => (playing ? stop() : void play()));
measureButton.addEventListener('click', () => void measureAll());
copyButton.addEventListener('click', () => void navigator.clipboard.writeText(report));
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
prepare();
requestAnimationFrame(frame);

(window as unknown as { __lab: unknown }).__lab = {
  get playing() { return playing; },
  /** What comes out, in dB. */
  get level() {
    if (!sound) return -Infinity;
    const samples = new Float32Array(sound.meter.fftSize);
    sound.meter.getFloatTimeDomainData(samples);
    return 10 * Math.log10(samples.reduce((sum, x) => sum + x * x, 0) / samples.length + 1e-12);
  },
};
