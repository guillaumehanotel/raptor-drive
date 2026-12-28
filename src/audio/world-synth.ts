/** Sounds of the world made by calculation: whatever had no free recording. No dependency, one function per sound. */
type Maker = (rate: number, roll: () => number) => Float32Array;
const TAU = Math.PI * 2, PI2 = Math.PI / 2;

const make = (rate: number, seconds: number, at: (t: number, i: number) => number): Float32Array => {
  const out = new Float32Array(Math.round(rate * seconds));
  for (let i = 0; i < out.length; i++) out[i] = at(i / rate, i);
  return out;
};
/** One-pole filters, enough for wind and rumbles. */
const low = (rate: number, hz: number) => { let y = 0; const k = 1 - Math.exp((-TAU * hz) / rate); return (x: number, h?: number) => (y += (x - y) * (h ? 1 - Math.exp((-TAU * h) / rate) : k)); };
const band = (rate: number, hz: number, q: number) => {
  let a = 0, b = 0;
  return (x: number, f = hz) => { const g = 2 * Math.sin((Math.PI * Math.min(f, rate / 7)) / rate); a += g * (x - a / q - b); b += g * a; return a / q; };
};
/** The end melts into the start, so that it can go on for ever. */
const looped = (rate: number, sound: Float32Array, melt = 0.4): Float32Array => {
  const n = Math.round(rate * melt), out = sound.slice(0, sound.length - n);
  for (let i = 0; i < n; i++) { const k = i / n; out[i] = sound[i] * Math.sqrt(k) + sound[out.length + i] * Math.sqrt(1 - k); }
  return out;
};
const level = (sound: Float32Array, rms = 0.2): Float32Array => {
  let sum = 0, peak = 0;
  for (const x of sound) { sum += x * x; peak = Math.max(peak, Math.abs(x)); }
  const gain = Math.min(rms / Math.sqrt(sum / sound.length + 1e-9), 0.95 / (peak + 1e-9));
  return sound.map((x) => x * gain);
};
const wobble = (roll: () => number, rate: number, hz: number) => { let from = roll(), to = roll(), at = 0; return () => { if ((at += hz / rate) >= 1) { at -= 1; from = to; to = roll(); } const s = at * at * (3 - 2 * at); return from + (to - from) * s; }; };

export const SYNTH = {
  wind: (rate, roll) => { const f = band(rate, 420, 1.6), g = band(rate, 900, 3), a = wobble(roll, rate, 0.7), b = wobble(roll, rate, 0.45); return looped(rate, make(rate, 8, () => { const n = roll() * 2 - 1, s = 0.35 + a(); return (f(n, 180 + 420 * a()) + 0.35 * g(n, 500 + 900 * b())) * s; }), 1); },
  gust: (rate, roll) => { const f = band(rate, 500, 1.2); return make(rate, 2.8, (t) => f(roll() * 2 - 1, 250 + 900 * Math.sin(Math.min(1, t / 2.8) * Math.PI)) * Math.sin((t / 2.8) * Math.PI) ** 2); },
  sand: (rate, roll) => { const l = low(rate, 700), a = wobble(roll, rate, 3); return looped(rate, make(rate, 4, () => { const n = roll() * 2 - 1; return (n - l(n)) * (0.4 + 0.6 * a()); })); },
  rain: (rate, roll) => { const l = low(rate, 1500), f = band(rate, 2600, 1); return looped(rate, make(rate, 4, () => { const n = roll() * 2 - 1, drop = roll() < 0.0016 ? (roll() * 2 - 1) * 9 : 0; return 0.5 * (n - l(n)) + 0.4 * f(n + drop); })); },
  hail: (rate, roll) => { let e = 0, hz = 2000, p = 0; const l = low(rate, 2400); return looped(rate, make(rate, 3, () => { if (roll() < 60 / rate) { e = 0.3 + 0.7 * roll(); hz = 1200 + 3000 * roll(); } e *= 1 - 90 / rate; p += hz / rate; const n = roll() * 2 - 1; return e * (0.6 * Math.sin(TAU * p) + 0.8 * n) + 0.05 * (n - l(n)); })); },
  hum: (rate, roll) => looped(rate, make(rate, 3, (t) => { let s = 0; for (const [k, v] of [[1, 0.5], [2, 1], [3, 0.35], [4, 0.5], [6, 0.3], [8, 0.2], [12, 0.12]]) s += v * Math.sin(TAU * 50 * k * t); return s * (0.95 + 0.05 * Math.sin(TAU * 7 * t)) + 0.05 * (roll() * 2 - 1); })),
  neon: (rate, roll) => { const a = wobble(roll, rate, 14); return looped(rate, make(rate, 3, (t) => { const on = a() > 0.42 ? 1 : 0.12, s = Math.sin(TAU * 100 * t); return on * (Math.sign(s) * 0.4 + Math.sin(TAU * 3100 * t) * 0.12 * Math.max(0, s) + 0.25 * (roll() * 2 - 1) * Math.max(0, s) ** 6); })); },
  siren: (rate) => looped(rate, (() => { let p = 0; return make(rate, 12.8, (t) => { const cycle = (t % 6.2) / 6.2, hz = 190 + 270 * Math.sin(Math.min(1, cycle * 1.02) * Math.PI) ** 0.8; p += hz / rate; const w = p % 1; return (Math.sin(TAU * w) + 0.5 * Math.sin(TAU * 2 * w) + 0.33 * Math.sin(TAU * 3 * w) + 0.16 * Math.sin(TAU * 5 * w)) * (0.5 + hz / 900); }); })(), 0.4),
  alarm: (rate) => make(rate, 2.4, (t) => { const on = t % 0.6 < 0.3; const hz = on ? 640 : 480; return Math.tanh(3 * Math.sin(TAU * hz * t)) * (t % 0.3 < 0.28 ? 1 : 0); }),
  thunder: (rate, roll) => { const l = low(rate, 90), m = low(rate, 420), a = wobble(roll, rate, 5); return make(rate, 7, (t) => { const n = roll() * 2 - 1; return (l(n) * 9 * (0.4 + a()) + m(n) * 1.5 * Math.exp(-t * 2.2) * (0.3 + a())) * Math.min(1, t * 9) * Math.exp(-t * 0.62); }); },
  crack: (rate, roll) => { const l = low(rate, 130), a = wobble(roll, rate, 9); return make(rate, 5, (t) => { const n = roll() * 2 - 1; return n * Math.exp(-t * 11) * (0.5 + a()) + l(n) * 8 * (0.35 + a()) * Math.exp(-t * 0.9); }); },
  blast: (rate, roll) => { const l = low(rate, 75), m = low(rate, 700); let p = 0; return make(rate, 4.5, (t) => { const n = roll() * 2 - 1; p += (95 * Math.exp(-t * 5) + 28) / rate; return m(n) * 2.4 * Math.exp(-t * 7) + l(n) * 9 * Math.exp(-t * 1.3) + Math.sin(TAU * p) * 1.3 * Math.exp(-t * 3.4); }); },
  rumble: (rate, roll) => { const l = low(rate, 60), a = wobble(roll, rate, 6); return looped(rate, make(rate, 4, () => l(roll() * 2 - 1) * (0.5 + a()))); },
  slide: (rate, roll) => { const m = low(rate, 500), l = low(rate, 90), a = wobble(roll, rate, 12); let e = 0; return make(rate, 5, (t) => { if (roll() < 16 / rate) e = 0.5 + roll(); e *= 1 - 28 / rate; const n = roll() * 2 - 1, shape = Math.min(1, t * 3) * Math.exp(-Math.max(0, t - 1.6) * 1.1); return shape * (m(n) * (0.6 + a()) + l(n) * 4 + m(n) * e * 3); }); },
  fire: (rate, roll) => { const l = low(rate, 240), m = band(rate, 2200, 1.5), a = wobble(roll, rate, 9); let e = 0; return looped(rate, make(rate, 5, () => { if (roll() < 11 / rate) e = 0.3 + roll() ** 2; e *= 1 - 330 / rate; const n = roll() * 2 - 1; return l(n) * (0.5 + a()) * 1.6 + m(n) * e * 2.6; })); },
  steam: (rate, roll) => { const l = low(rate, 1800); return looped(rate, make(rate, 3, () => { const n = roll() * 2 - 1; return n - l(n); })); },
  creak: (rate, roll) => { let p = 0; const f = band(rate, 640, 7), a = wobble(roll, rate, 10); return make(rate, 1.7, (t) => { const s = t / 1.7; p += (34 + 60 * Math.sin(s * Math.PI) + 26 * a()) / rate; const tick = p % 1 < 0.09 ? 1 : 0; return f(tick - 0.05, 520 + 420 * s + 200 * a()) * Math.sin(s * Math.PI) ** 0.6; }); },
  bang: (rate, roll) => { const modes = [173, 291, 418, 633, 921, 1310].map((hz) => [hz * (0.96 + 0.08 * roll()), 0.5 + 0.5 * roll()]); return make(rate, 1.1, (t) => modes.reduce((s, [hz, v]) => s + v * Math.sin(TAU * hz * t) * Math.exp(-t * (4 + hz / 160)), 0) + (roll() * 2 - 1) * 1.4 * Math.exp(-t * 70)); },
  rattle: (rate, roll) => { let e = 0; const f = band(rate, 1500, 5), g = band(rate, 640, 6); return looped(rate, make(rate, 2, () => { if (roll() < 22 / rate) e = 0.3 + 0.7 * roll(); e *= 1 - 150 / rate; const n = (roll() * 2 - 1) * e; return f(n) + g(n); }), 0.2); },
  flap: (rate, roll) => { const l = low(rate, 900); return make(rate, 1.3, (t) => { const beat = Math.max(0, Math.sin(TAU * 8.5 * t)) ** 3; return l(roll() * 2 - 1) * beat * Math.exp(-t * 1.6); }); },
  insects: (rate, roll) => { const a = wobble(roll, rate, 7), b = wobble(roll, rate, 5); let p = 0, q = 0; return looped(rate, make(rate, 3, () => { p += (205 + 30 * a()) / rate; q += (238 + 40 * b()) / rate; return ((p % 1) - 0.5) * (0.3 + a()) + ((q % 1) - 0.5) * (0.3 + b()); })); },
  engine: (rate, roll) => { const l = low(rate, 420), n = low(rate, 1200); return looped(rate, make(rate, 2.4, (t) => { const f = 27.5 * t, c = f % 1; let s = 0; for (const k of [0, 0.167, 0.333, 0.5, 0.667, 0.833]) { const u = (c - k + 1) % 1; s += Math.exp(-u * 26) * (0.8 + 0.4 * ((k * 7) % 1)); } return l(s - 0.23) * 2 + n(roll() * 2 - 1) * (0.05 + 0.1 * s); }), 0.36); },
  rotor: (rate, roll) => { const l = low(rate, 260), h = low(rate, 1800); return looped(rate, make(rate, 2, (t) => { const b = (t * 11) % 1, thump = Math.exp(-b * 9) * Math.sin(TAU * 62 * b * 0.09 * 11); return l(roll() * 2 - 1) * (0.7 + thump * 2) + thump * 1.7 + 0.12 * h(roll() * 2 - 1) + 0.05 * Math.sin(TAU * 1130 * t); }), 2 / 11); },
  whirr: (rate, roll) => looped(rate, make(rate, 2, (t) => { let s = 0; for (const hz of [188, 194, 201, 207]) s += Math.sin(TAU * hz * t) + 0.5 * Math.sin(TAU * 2 * hz * t) + 0.3 * Math.sin(TAU * 4 * hz * t); return s + 0.5 * (roll() * 2 - 1); }), 1),
  horn: (rate) => make(rate, 1.6, (t) => { let s = 0; for (const hz of [233, 294, 349]) for (let k = 1; k < 7; k++) s += Math.sin(TAU * hz * k * t) / k; return Math.tanh(s * 0.7) * Math.min(1, t * 25) * Math.min(1, (1.6 - t) * 9); }),
  morse: (rate) => { // S O S, then a silence
    const dot = 0.09, marks: [number, number][] = []; let at = 0;
    for (const letter of ['...', '---', '...']) { for (const mark of letter) { const length = mark === '.' ? dot : 3 * dot; marks.push([at, at + length]); at += length + dot; } at += 2 * dot; }
    return make(rate, at + 1.2, (t) => { const m = marks.find(([a, b]) => t >= a && t < b); return m ? Math.sin(TAU * 690 * t) * Math.min(1, (t - m[0]) * 200, (m[1] - t) * 200) : 0; });
  },
  static: (rate, roll) => { const f = band(rate, 1700, 0.8), a = wobble(roll, rate, 18); return looped(rate, make(rate, 3, () => f(roll() * 2 - 1) * (0.5 + 0.7 * a()) + (roll() < 0.0006 ? roll() * 2 - 1 : 0))); },
  strange: (rate) => looped(rate, make(rate, 6, (t) => { let s = 0; for (const [hz, v] of [[110, 1], [164.4, 0.7], [277.4, 0.4], [415.9, 0.25]]) s += v * Math.sin(TAU * hz * t + 2.2 * Math.sin(TAU * (hz / 640) * t)) * (0.6 + 0.4 * Math.sin(TAU * 0.33 * t + hz)); return s; }), 1),
  water: (rate, roll) => { const f = band(rate, 700, 1.3), g = low(rate, 260), a = wobble(roll, rate, 11), b = wobble(roll, rate, 4); return looped(rate, make(rate, 5, () => { const n = roll() * 2 - 1; return f(n, 380 + 900 * a()) * (0.5 + b()) + 1.6 * g(n); }), 0.8); },
  howl: (rate, roll) => { let p = 0; const n = band(rate, 900, 3); return make(rate, 3.4, (t) => { const s = t / 3.4, hz = s < 0.16 ? 330 + (s / 0.16) * 330 : 660 + 70 * Math.sin(s * 5) - 260 * Math.max(0, s - 0.68) ** 1.2 / 0.25; p += (hz * (1 + 0.007 * Math.sin(TAU * 5.4 * t))) / rate; return (Math.sin(TAU * p) + 0.26 * Math.sin(TAU * 2 * p) + 0.1 * Math.sin(TAU * 3 * p) + 0.08 * n(roll() * 2 - 1, hz)) * Math.sin(Math.min(1, s * 5) * Math.PI / 2) * Math.min(1, (1 - s) * 3.2); }); },
  caw: (rate, roll) => { const f = band(rate, 1350, 2.6), g = band(rate, 2400, 4); let p = 0; return make(rate, 0.42, (t) => { const s = t / 0.42; p += (520 - 120 * s + 60 * (roll() - 0.5)) / rate; const v = ((p % 1) * 2 - 1) * 0.7 + (roll() * 2 - 1) * 0.6; return (f(v, 1500 - 420 * s) + 0.6 * g(v)) * Math.sin(Math.min(1, s * 9) * Math.PI / 2) * (1 - s) ** 0.7; }); },
  screech: (rate, roll) => { const f = band(rate, 2600, 3); let p = 0; return make(rate, 1.5, (t) => { const s = t / 1.5; p += (2350 - 900 * s + 90 * Math.sin(TAU * 21 * t)) / rate; return (0.55 * Math.sin(TAU * p) + f(roll() * 2 - 1, 2500 - 800 * s)) * Math.min(1, s * 14) * (1 - s) ** 0.8; }); },
  hooves: (rate, roll) => { const beats: [number, number, number][] = []; for (let c = 0; c < 9; c++) for (const k of [0, 0.12, 0.24, 0.31]) beats.push([c * 0.44 + k + 0.012 * roll(), 0.6 + 0.4 * roll(), 70 + 40 * roll()]); const l = low(rate, 900); return looped(rate, make(rate, 4, (t) => { let s = 0; const n = l(roll() * 2 - 1); for (const [at, v, hz] of beats) { const u = t - at; if (u > 0 && u < 0.12) s += v * (Math.sin(TAU * hz * u) * Math.exp(-u * 42) + n * 1.5 * Math.exp(-u * 75)); } return s; }), 0.04); },
  sparks: (rate, roll) => { let e = 0; const l = low(rate, 900); return make(rate, 1.2, (t) => { if (roll() < 90 / rate) e = roll(); e *= 1 - 500 / rate; const n = roll() * 2 - 1; return ((n - l(n)) * e * 2 + 0.4 * Math.sign(Math.sin(TAU * 100 * t)) * e) * (1 - t / 1.2); }); },
  // Pete on foot. After the others: the noise of each one comes from its rank.
  stepSand: (rate, roll) => { const l = low(rate, 1500), h = low(rate, 260); return make(rate, 0.2, (t) => { const n = roll() * 2 - 1, press = Math.sin(Math.min(1, t / 0.035) * PI2) * Math.exp(-t * 26), drag = Math.exp(-(((t - 0.09) / 0.035) ** 2)) * 0.5; return (l(n) - h(n)) * (press + drag); }); },
  stepHard: (rate, roll) => { const l = low(rate, 2600); return make(rate, 0.13, (t) => Math.sin(TAU * 148 * t) * Math.exp(-t * 62) * 1.1 + l(roll() * 2 - 1) * (Math.exp(-t * 150) * 1.6 + 0.35 * Math.exp(-(((t - 0.035) / 0.01) ** 2)))); },
  stepMetal: (rate, roll) => make(rate, 0.34, (t) => { let s = 0; for (const [hz, v] of [[232, 1], [417, 0.7], [689, 0.45], [1120, 0.25]]) s += v * Math.sin(TAU * hz * t) * Math.exp(-t * (13 + hz / 60)); return s + (roll() * 2 - 1) * 1.3 * Math.exp(-t * 170); }),
  stepWet: (rate, roll) => { const f = band(rate, 900, 1.6), l = low(rate, 700); return make(rate, 0.26, (t) => { const n = roll() * 2 - 1; return f(n, 420 + 2600 * t) * Math.sin(Math.min(1, t / 0.05) * PI2) * Math.exp(-t * 15) + l(n) * 1.4 * Math.exp(-t * 55); }); },
  thud: (rate, roll) => { const l = low(rate, 420); return make(rate, 0.42, (t) => Math.sin(TAU * (88 - 70 * t) * t) * 1.4 * Math.exp(-t * 13) + l(roll() * 2 - 1) * 2.2 * Math.exp(-t * 24)); },
  cloth: (rate, roll) => { const l = low(rate, 2300), h = low(rate, 500); return make(rate, 0.32, (t) => { const n = roll() * 2 - 1; return (l(n) - h(n)) * Math.sin(Math.min(1, t / 0.32) * Math.PI) ** 1.5; }); },
  unfurl: (rate, roll) => { const l = low(rate, 1300); return make(rate, 0.55, (t) => { const n = roll() * 2 - 1, snap = Math.exp(-(((t - 0.11) / 0.018) ** 2)) * 3, flap = Math.max(0, Math.sin(TAU * 13 * t)) ** 2 * Math.exp(-t * 6); return l(n, 600 + 1800 * Math.exp(-t * 9)) * (snap + flap); }); },
  sail: (rate, roll) => { const l = low(rate, 620), f = band(rate, 520, 1.1), a = wobble(roll, rate, 11), b = wobble(roll, rate, 3); return looped(rate, make(rate, 4, () => { const n = roll() * 2 - 1; return f(n, 260 + 520 * b()) * (0.5 + 0.5 * b()) + l(n) * 1.5 * a() ** 3; }), 0.6); },
  tumble: (rate, roll) => { const l = low(rate, 240), g = low(rate, 1500), a = wobble(roll, rate, 7); let e = 0; return looped(rate, make(rate, 2.4, () => { if (roll() < 26 / rate) e = roll(); e *= 1 - 90 / rate; const n = roll() * 2 - 1; return l(n) * (0.6 + a()) * 2.4 + g(n) * e * 0.9; }), 0.3); },
  boing: (rate) => { let p = 0; return make(rate, 0.62, (t) => { p += (150 + 190 * Math.exp(-t * 5) + 34 * Math.sin(TAU * 17 * t) * Math.exp(-t * 4)) / rate; return (Math.sin(TAU * p) + 0.4 * Math.sin(TAU * 2 * p) + 0.2 * Math.sin(TAU * 3 * p)) * Math.min(1, t * 160) * Math.exp(-t * 6.5); }); },
  whoosh: (rate, roll) => { const f = band(rate, 700, 1.4); return make(rate, 0.6, (t) => f(roll() * 2 - 1, 300 + 1500 * Math.sin(Math.min(1, t / 0.6) * Math.PI)) * Math.sin((t / 0.6) * Math.PI) ** 1.4); },
  latch: (rate, roll) => { const l = low(rate, 520); return make(rate, 0.36, (t) => { const n = roll() * 2 - 1, click = Math.exp(-t * 260) + 0.7 * Math.exp(-Math.abs(t - 0.05) * 320); return n * click * 0.7 + (t > 0.05 ? (l(n) * 2.4 + 0.9 * Math.sin(TAU * 92 * t)) * Math.exp(-(t - 0.05) * 24) : 0); }); },
  whistle: (rate, roll) => { let p = 0; const n = band(rate, 2200, 4); return make(rate, 0.85, (t) => { const first = t < 0.24, on = first ? Math.min(1, t * 40) * Math.min(1, (0.24 - t) * 40) : t < 0.31 ? 0 : Math.min(1, (t - 0.31) * 40) * Math.min(1, (0.85 - t) * 9), hz = first ? 1450 + 2300 * t : 1500 + 1150 * Math.sin(Math.min(1, (t - 0.31) / 0.3) * PI2); p += hz / rate; return (Math.sin(TAU * p) + 0.09 * n(roll() * 2 - 1, hz)) * on; }); },
  roots: (rate, roll) => { const l = low(rate, 520), g = band(rate, 380, 5); let e = 0; return make(rate, 0.75, (t) => { if (roll() < 70 / rate) e = roll(); e *= 1 - 240 / rate; const n = roll() * 2 - 1; return (l(n) * 1.2 * Math.exp(-t * 6) + g(n) * e * 2.2) * Math.sin(Math.min(1, t * 1.34) * Math.PI) ** 0.5; }); },
  // One ring of the telephone in the garage: a clapper between two brass bells that are not quite the same note.
  phoneBell: (rate) => make(rate, 1.9, (t) => { let s = 0; for (let k = Math.max(0, Math.floor(t * 23) - 7); k <= Math.min(25, Math.floor(t * 23)); k++) { const u = t - k / 23, f = k % 2 ? 1 : 1.19; for (const [hz, v, d] of [[1130, 1, 7], [2710, 0.6, 11], [4480, 0.3, 19]]) s += v * Math.sin(TAU * hz * f * u) * Math.exp(-u * d) * Math.min(1, u * 900); } return s; }),
  // What a jar full of living dough says.
  blup: (rate) => { let p = 0; return make(rate, 0.3, (t) => { const s = t / 0.3; p += (150 + 420 * s * s) / rate; return Math.sin(TAU * p) * Math.sin(Math.min(1, s * 1.15) * Math.PI) ** 1.5; }); },
} satisfies Record<string, Maker>;
export type SynthSound = keyof typeof SYNTH;

export function synthesize(name: SynthSound, rate: number): Float32Array {
  let seed = 7919 + Object.keys(SYNTH).indexOf(name) * 131;
  const roll = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  return level((SYNTH[name] as Maker)(rate, roll), 0.2);
}
