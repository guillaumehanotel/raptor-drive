/**
 * The voices of the Chiendent, computed instead of recorded: wood that creaks, a root that snorts, twigs that snap. Nothing
 * here is a recording, so nothing has to be downloaded nor credited. Each take is drawn from a number: the same every time.
 */
export const GROWN = ['creak', 'snort', 'bellow', 'chitter', 'hiss', 'crack', 'squelch', 'snap', 'rustle', 'rattle', 'crunch'] as const;
export type GrownKind = (typeof GROWN)[number];

const TAKES = 3;
const TAU = Math.PI * 2;

function dice(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A resonance: what a hollow stem, a throat or a shell adds to whatever goes through it. */
class Ring {
  private x1 = 0; private x2 = 0; private y1 = 0; private y2 = 0;
  private b0 = 0; private a1 = 0; private a2 = 0;
  constructor(private readonly rate: number) {}
  tune(hz: number, q: number): this {
    const w = TAU * Math.min(hz, this.rate * 0.45) / this.rate, alpha = Math.sin(w) / (2 * q), a0 = 1 + alpha;
    this.b0 = alpha / a0; this.a1 = (-2 * Math.cos(w)) / a0; this.a2 = (1 - alpha) / a0;
    return this;
  }
  /** Band-pass, unity gain at its middle. */
  run(x: number): number {
    const y = this.b0 * (x - this.x2) - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y;
    return y;
  }
}

/** Keeps the low part of a sound. */
class Dull {
  private y = 0;
  constructor(private readonly rate: number) {}
  run(x: number, hz: number): number { return this.y += (x - this.y) * (1 - Math.exp(-TAU * hz / this.rate)); }
}

const swell = (t: number, rise: number, length: number, fall: number) => Math.min(1, t / rise) * Math.min(1, Math.max(0, (length - t) / fall));

/** Ends in silence, and never louder than `peak`. */
function finish(take: Float32Array, rate: number, peak: number): Float32Array {
  let most = 1e-9;
  for (let i = 0; i < take.length; i++) most = Math.max(most, Math.abs(take[i]));
  const tail = Math.min(take.length, Math.floor(rate * 0.012));
  for (let i = 0; i < take.length; i++) take[i] *= (peak / most) * Math.min(1, (take.length - 1 - i) / tail);
  return take;
}

type Maker = (rate: number, random: () => number) => Float32Array;

/** Dry wood under strain: a fibre that catches and slips, faster then slower, in a hollow stem. */
const creak: Maker = (rate, random) => {
  const length = 0.55 + random() * 0.55, out = new Float32Array(Math.floor(length * rate));
  const low = new Ring(rate), high = new Ring(rate), air = new Ring(rate).tune(2600 + random() * 1200, 3);
  const from = 26 + random() * 22, to = 55 + random() * 60, bend = 0.3 + random() * 0.5, body = 330 + random() * 260, nasal = 1250 + random() * 700;
  let phase = 0, kick = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate, k = t / length, slips = from + (to - from) * Math.sin(Math.PI * Math.min(1, k / bend) / 2) * (1 - 0.55 * Math.max(0, (k - bend) / (1 - bend)));
    phase += slips * (1 + 0.25 * (random() - 0.5)) / rate;
    if (phase >= 1) { phase -= 1; kick = 0.6 + random() * 0.8; }
    if (i % 64 === 0) { low.tune(body * (1 + 0.25 * k), 9); high.tune(nasal * (1 + 0.12 * Math.sin(k * 5)), 12); }
    const source = kick + (random() - 0.5) * 0.08;
    kick *= 0.55;
    out[i] = (low.run(source) * 1.1 + high.run(source) * 0.8 + air.run(source) * 0.25) * swell(t, 0.05, length, 0.16);
  }
  return finish(out, rate, 0.8);
};

/** A heavy root that blows through its skin: low, short, fluttering. */
const snort: Maker = (rate, random) => {
  const length = 0.32 + random() * 0.26, out = new Float32Array(Math.floor(length * rate));
  const dull = new Dull(rate), chest = new Ring(rate).tune(150 + random() * 70, 2.2), flutter = 24 + random() * 14, thump = 62 + random() * 22;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate, lips = 0.35 + 0.65 * Math.max(0, Math.sin(TAU * flutter * t)) ** 2;
    const breath = dull.run(random() * 2 - 1, 520 - 300 * (t / length));
    out[i] = (breath * 2.2 + chest.run(breath) * 2.4) * lips * swell(t, 0.025, length, 0.14) + 0.7 * Math.sin(TAU * thump * t) * Math.exp(-t * 16);
  }
  return finish(out, rate, 0.85);
};

/** The same root warning before it charges: a long low note that sags, with breath in it. */
const bellow: Maker = (rate, random) => {
  const length = 1.1 + random() * 0.5, out = new Float32Array(Math.floor(length * rate));
  const first = new Ring(rate), second = new Ring(rate), dull = new Dull(rate), air = new Dull(rate);
  const note = 78 + random() * 26, sag = 0.22 + random() * 0.12, shake = 5 + random() * 3;
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate, k = t / length, hz = note * (1 + 0.1 * Math.sin(Math.PI * Math.min(1, k * 3) / 2) - sag * k) * (1 + 0.035 * Math.sin(TAU * shake * t));
    phase += hz / rate;
    phase -= Math.floor(phase);
    if (i % 64 === 0) { first.tune(310 + 120 * k, 4); second.tune(760 - 150 * k, 5); }
    const buzz = dull.run(phase * 2 - 1, 900) + 0.25 * air.run(random() * 2 - 1, 1500);
    out[i] = (buzz * 0.5 + first.run(buzz) * 1.6 + second.run(buzz) * 0.8) * swell(t, 0.12, length, 0.4) * (0.8 + 0.2 * Math.sin(TAU * shake * t + 1));
  }
  return finish(out, rate, 0.9);
};

/** One dry click: a hard thing knocked, heard through a small shell. */
function click(out: Float32Array, at: number, rate: number, random: () => number, hz: number, q: number, last: number, level: number): void {
  const ring = new Ring(rate).tune(hz, q), n = Math.floor(last * rate * 6), start = Math.floor(at * rate);
  for (let i = 0; i < n && start + i < out.length; i++) {
    const t = i / rate, source = i < rate * 0.0012 ? random() * 2 - 1 : 0;
    out[start + i] += ring.run(source) * Math.exp(-t / last) * level * 6;
  }
}

/** Jointed roots knocking on each other, quicker and quicker. */
const chitter: Maker = (rate, random) => {
  const length = 0.34 + random() * 0.3, out = new Float32Array(Math.floor(length * rate)), pitch = 1700 + random() * 1500;
  for (let at = 0.01, gap = 0.05 + random() * 0.03; at < length - 0.04; at += gap, gap = Math.max(0.016, gap * (0.8 + random() * 0.12))) {
    click(out, at, rate, random, pitch * (0.85 + random() * 0.3), 7 + random() * 6, 0.006 + random() * 0.006, 0.5 + random() * 0.5);
    if (random() < 0.4) click(out, at + 0.004, rate, random, pitch * 0.42, 5, 0.012, 0.35);
  }
  return finish(out, rate, 0.75);
};

/** Air forced out between dry scales, which rattle. */
const hiss: Maker = (rate, random) => {
  const length = 0.7 + random() * 0.45, out = new Float32Array(Math.floor(length * rate));
  const high = new Ring(rate).tune(4200 + random() * 1800, 1.4), mid = new Ring(rate).tune(2100 + random() * 700, 2.5), rattle = 28 + random() * 16;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate, source = random() * 2 - 1, scales = 0.45 + 0.55 * Math.max(0, Math.sin(TAU * rattle * t * (1 + 0.5 * t / length))) ** 3;
    out[i] = (high.run(source) + 0.5 * mid.run(source)) * scales * swell(t, 0.16, length, 0.3);
  }
  for (let at = 0.1; at < length - 0.1; at += 0.06 + random() * 0.09) click(out, at, rate, random, 2400 + random() * 1600, 8, 0.005, 0.12);
  return finish(out, rate, 0.7);
};

/** A dry stalk broken: one sharp crack or two, then what was hanging from it. */
const crack: Maker = (rate, random) => {
  const length = 0.36 + random() * 0.16, out = new Float32Array(Math.floor(length * rate)), leaves = new Ring(rate).tune(5200 + random() * 2200, 0.9);
  for (let n = 0, at = 0.004; n < 1 + Math.floor(random() * 2.4); n++, at += 0.03 + random() * 0.05) {
    click(out, at, rate, random, 1500 + random() * 1700, 3.5, 0.011 + random() * 0.01, 1 - 0.3 * n);
    click(out, at, rate, random, 430 + random() * 330, 5, 0.022, 0.75);
  }
  let grain = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    if (i % 190 === 0) grain = random() ** 2;
    out[i] += leaves.run(random() * 2 - 1) * grain * 0.42 * swell(t, 0.03, length, 0.26);
  }
  return finish(out, rate, 0.85);
};

/** Something full of water bursting: a low thud, then pulp. */
const squelch: Maker = (rate, random) => {
  const length = 0.34 + random() * 0.14, out = new Float32Array(Math.floor(length * rate));
  const dull = new Dull(rate), pulp = new Ring(rate), start = 150 + random() * 50, wet = 700 + random() * 500;
  let phase = 0, bubble = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    phase += (48 + start * Math.exp(-t * 26)) / rate;
    if (i % 230 === 0) { bubble = random() ** 1.5; pulp.tune(wet * (0.7 + random() * 0.7), 3.5); }
    const noise = random() * 2 - 1;
    out[i] = Math.sin(TAU * phase) * Math.exp(-t * 13) * 1.1 + dull.run(noise, 480) * Math.exp(-t * 20) * 1.6 + pulp.run(noise) * bubble * 0.8 * swell(t, 0.02, length, 0.22);
  }
  return finish(out, rate, 0.9);
};

/** A handful of twigs at once. */
const snap: Maker = (rate, random) => {
  const length = 0.24 + random() * 0.12, out = new Float32Array(Math.floor(length * rate));
  for (let n = 0, at = 0.003; n < 3 + Math.floor(random() * 4) && at < length - 0.04; n++, at += 0.012 + random() * 0.04) {
    click(out, at, rate, random, 2300 + random() * 2600, 4, 0.006 + random() * 0.006, 1 - 0.1 * n);
    click(out, at, rate, random, 800 + random() * 500, 5, 0.012, 0.4);
  }
  return finish(out, rate, 0.8);
};

/** Dry stems brushing each other as a ball of them turns: grains of noise that come and go with the turning. */
const rustle: Maker = (rate, random) => {
  const length = 0.55 + random() * 0.35, out = new Float32Array(Math.floor(length * rate));
  const high = new Ring(rate).tune(5600 + random() * 1800, 0.8), body = new Ring(rate).tune(1500 + random() * 500, 1.6), turns = 5 + random() * 3;
  let grain = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate, source = random() * 2 - 1;
    if (i % 150 === 0) grain = random() ** 2.2;
    out[i] = (high.run(source) + 0.6 * body.run(source)) * grain * (0.4 + 0.6 * Math.max(0, Math.sin(TAU * turns * t)) ** 2) * swell(t, 0.1, length, 0.3);
  }
  for (let at = 0.05; at < length - 0.08; at += 0.05 + random() * 0.12) click(out, at, rate, random, 2600 + random() * 2200, 5, 0.004, 0.16);
  return finish(out, rate, 0.7);
};

/** Every thorn out, shaken: dry seed heads rattling faster and faster, over the stems that knock. */
const rattle: Maker = (rate, random) => {
  const length = 0.95 + random() * 0.35, out = new Float32Array(Math.floor(length * rate));
  const husk = new Ring(rate).tune(3400 + random() * 900, 2.2), air = new Ring(rate).tune(6800 + random() * 1500, 1), beat = 17 + random() * 7;
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate, source = random() * 2 - 1;
    phase += (beat * (1 + 1.3 * t / length)) / rate;
    const shake = Math.max(0, Math.sin(TAU * phase)) ** 6;
    out[i] = (husk.run(source) * 1.2 + air.run(source) * 0.5) * (0.12 + 0.88 * shake) * swell(t, 0.08, length, 0.35);
  }
  for (let at = 0.04, gap = 0.09; at < length - 0.12; at += gap, gap = Math.max(0.03, gap * 0.88)) click(out, at, rate, random, 700 + random() * 500, 6, 0.014, 0.4);
  return finish(out, rate, 0.8);
};

/** A ball of dry stems crushed: many of them give at once, then the chaff. */
const crunch: Maker = (rate, random) => {
  const length = 0.42 + random() * 0.16, out = new Float32Array(Math.floor(length * rate)), chaff = new Ring(rate).tune(6200 + random() * 2200, 0.8);
  for (let n = 0, at = 0.003; n < 7 + Math.floor(random() * 5) && at < length * 0.55; n++, at += 0.006 + random() * 0.03) {
    click(out, at, rate, random, 1900 + random() * 3200, 4.5, 0.005 + random() * 0.006, 1 - 0.06 * n);
    if (n % 3 === 0) click(out, at, rate, random, 520 + random() * 260, 4, 0.02, 0.6);
  }
  let grain = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    if (i % 170 === 0) grain = random() ** 1.8;
    out[i] += chaff.run(random() * 2 - 1) * grain * 0.5 * swell(t, 0.02, length, 0.3);
  }
  return finish(out, rate, 0.85);
};

const MAKERS: Record<GrownKind, Maker> = { creak, snort, bellow, chitter, hiss, crack, squelch, snap, rustle, rattle, crunch };

/** One take: mono, at the rate of the audio context. */
export function grownTake(kind: GrownKind, take: number, rate: number): Float32Array {
  return MAKERS[kind](rate, dice(0x51ed270b + GROWN.indexOf(kind) * 7919 + take * 104729));
}

/** All of them, one after the other: some thirty milliseconds, too long for the thread of the game. */
export function grownAll(rate: number): Record<GrownKind, Float32Array[]> {
  const samples = {} as Record<GrownKind, Float32Array[]>;
  for (const kind of GROWN) samples[kind] = Array.from({ length: TAKES }, (_, take) => grownTake(kind, take, rate));
  return samples;
}

/**
 * All of them, computed by a worker so that the game does not wait. Where a worker cannot be had, they are computed here,
 * one take at a time, `pause` between two.
 */
export async function grownSamples(rate: number, pause: () => Promise<void>): Promise<Record<GrownKind, Float32Array[]>> {
  try {
    return await new Promise<Record<GrownKind, Float32Array[]>>((resolve, reject) => {
      const worker = new Worker(new URL('./vegetal.worker.ts', import.meta.url), { type: 'module' });
      const end = (act: () => void) => { worker.terminate(); act(); };
      worker.onmessage = ({ data }: MessageEvent<Record<GrownKind, Float32Array[]>>) => end(() => resolve(data));
      worker.onerror = ({ message }) => end(() => reject(new Error(message)));
      worker.postMessage(rate);
    });
  } catch (error) {
    console.warn('Voices of the Chiendent computed without a worker', error);
    const samples = {} as Record<GrownKind, Float32Array[]>;
    for (const kind of GROWN) {
      samples[kind] = [];
      for (let take = 0; take < TAKES; take++) {
        samples[kind].push(grownTake(kind, take, rate));
        await pause();
      }
    }
    return samples;
  }
}
