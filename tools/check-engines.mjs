// Listens to every engine, made by RawCommit then simulated. After npm run build: node tools/check-engines.mjs
// None is silent nor clips, no two sound the same, nothing clicks from one to the next. The simulated ones also turn at the speed of the rev counter,
// are as loud as RawCommit on the same drives, and are louder pulling than with the foot off. All are heard from everywhere: as loud but sharper from
// the front, as loud from the wheel, fainter on foot, and dull behind a dune. The boost of each simulated one is heard, and so are the exhausts of the audio lab.
import assert from 'node:assert/strict';
import { isMainThread, workerData } from 'node:worker_threads';
import { answer, BLOCK, brightness, bundle, loudness, play, RATE, share, simulate, spectrum, synthesizer } from './worklet.mjs';

const DRIVES = ['idle', 'hundred', 'twohundred', 'boost']; // the tires and the radio stay: as loud on these
const SPOTS = { ahead: [-5, 4.5], wheel: [-4, 4], foot: [-6, 1], dune: [-20, -8] }; // dB against behind it
/** RawCommit chokes in the middle of the revs of the V8s: the simulation may be louder there. */
const LIMITS = { peak: 0.8, quietest: -65, below: 3, above: 5, pitch: 0.01, pull: 3, click: 1.5, mad: 2, itself: 1.5, louder: 3 }; // dB, except peak, pitch (share), click and itself (times the engine itself)
/** Those of the audio lab, as far as they go, and how many engines each must change: six have two lines already, the single has nothing to share, and the gears of the forklift hide its second line. */
const EXHAUSTS = { open: [17, { silencer: 0 }], short: [17, { length: 0.5 }], long: [17, { length: 2 }], uneven: [16, { uneven: 1 }], one: [6, { exits: 1 }], two: [9, { exits: 2 }], all: [17, { silencer: 0, length: 2, uneven: 1, exits: 2 }] };
const telemetry = (motor, rpm, load, more = {}) => ({
  motor, rpm, load, running: 1, cranking: 0, gear: 1, shifting: false, cut: false, limiting: false, speed: 0, contact: 1, slide: 0, sand: 0, gravel: 0, firm: 1, wet: 0,
  suspension: 0, brake: 0, scrape: 0, boost: 0, front: 0, distance: 6, pan: 0, cabin: 0, hidden: 0, approach: 0, solo: true, ...more,
});
/** Interleaved stereo of that many seconds, `at(t)` being what the game says. */
function hear(synth, seconds, at) {
  const pcm = new Float32Array(Math.ceil((seconds * RATE) / BLOCK) * BLOCK * 2);
  for (let frame = 0; frame < pcm.length / 2; frame += BLOCK) {
    synth.send({ telemetry: at(frame / RATE), hits: [] });
    const [left, right] = synth.next();
    for (let i = 0; i < BLOCK; i++) { pcm[2 * (frame + i)] = left[i]; pcm[2 * (frame + i) + 1] = right[i]; }
  }
  return pcm;
}

if (isMainThread) {
  const modules = { motors: await bundle('src/audio/motors.ts'), scenarios: await bundle('src/audio/scenarios.ts') }, { MOTORS } = await import(modules.motors);
  const heard = await share(import.meta.url, Object.keys(MOTORS).filter((motor) => motor !== 'verona'), modules), rows = {}, wrong = [], signatures = new Set();
  const expect = (motor, voice, ok, what) => { if (!ok) wrong.push(`${motor} (${voice}): ${what}`); };
  for (const [motor, voices] of Object.entries(heard)) for (const [voice, v] of Object.entries(voices)) {
    rows[`${motor} ${voice}`] = { 'dB at rest, pulling, off': v.db.join(' '), peak: v.peak, Hz: v.hz, 'pitch %': v.pitch, 'louder pulling': v.pull, 'boost: louder, other, by itself': v.mad.join(' '), 'ahead, wheel, foot, dune': Object.keys(SPOTS).map((spot) => v.spots[spot][0]).join(' '), ...Object.fromEntries(DRIVES.map((id, i) => [id, voice === 'raw' ? v.drives[i] : (v.drives[i] - voices.raw.drives[i]).toFixed(1)])) };
    expect(motor, voice, v.peak < LIMITS.peak, `peak ${v.peak}`);
    expect(motor, voice, v.db.every((x) => x > LIMITS.quietest), `silent ${v.db}`);
    for (const [spot, [least, most]] of Object.entries(SPOTS)) expect(motor, voice, v.spots[spot][0] >= least && v.spots[spot][0] <= most, `${v.spots[spot][0]} dB from ${spot}`);
    if (motor !== 'teemto') expect(motor, voice, v.spots.ahead[1] > 0.9 * v.spots.behind[1] && v.spots.dune[1] < v.spots.foot[1], `brightness ${JSON.stringify(v.spots)}`);
    signatures.add(`${v.signature}`);
    if (voice === 'raw') continue;
    expect(motor, voice, Math.max(...v.pitch.map(Math.abs)) <= 100 * LIMITS.pitch, `pitch off by ${v.pitch} %`);
    expect(motor, voice, v.pull >= LIMITS.pull, `only ${v.pull} dB louder pulling`);
    const [louder, other, itself] = v.mad;
    expect(motor, voice, louder > -1 && louder < 7 && (louder >= LIMITS.louder || (other >= LIMITS.mad && other >= LIMITS.itself * itself)), `boost: ${louder} dB louder, ${other} dB apart, ${itself} by itself`);
    for (const [i, id] of DRIVES.entries()) expect(motor, voice, v.drives[i] - voices.raw.drives[i] >= -LIMITS.below && v.drives[i] - voices.raw.drives[i] <= LIMITS.above, `${id}: ${v.drives[i]} instead of ${voices.raw.drives[i]} dB`);
  }
  console.table(rows);
  assert.equal(signatures.size, Object.keys(rows).length, 'two engines sound the same');

  // Another exhaust is heard, without a silencer it is louder, and none breaks the simulation.
  const others = Object.fromEntries(Object.entries(heard).filter(([, voices]) => voices.simulated).map(([motor, voices]) => [motor, voices.simulated.exhausts]));
  console.table(Object.fromEntries(Object.entries(others).map(([motor, exhausts]) => [motor, Object.fromEntries(Object.entries(exhausts).map(([id, { louder, other }]) => [`${id}: louder, other`, `${louder} ${other}`]))])));
  for (const [id, [least]] of Object.entries(EXHAUSTS)) {
    const changed = Object.entries(others).filter(([, exhausts]) => Math.abs(exhausts[id].louder) >= 1 || exhausts[id].other >= 1.5).length;
    if (changed < least) wrong.push(`exhaust ${id}: heard on ${changed} engines, not ${least}`);
    for (const [motor, exhausts] of Object.entries(others)) expect(motor, id, exhausts[id].peak < 0.95 && exhausts[id].louder > -9 && (id !== 'open' || exhausts[id].louder >= 2), JSON.stringify(exhausts[id]));
  }

  // From one vehicle to the next, engine running, and from one way of making them to the other.
  const synth = synthesizer(), order = Object.keys(heard).flatMap((motor) => Object.keys(heard[motor]).map((voice) => [motor, voice]));
  await simulate(synth);
  const turn = (motor) => { const { idle, redline } = MOTORS[motor]; return telemetry(motor, idle + 0.3 * (redline - idle), 0.3); };
  const jolt = (pcm, from, to) => { let most = 0; for (let i = Math.max(4, 2 * from); i < 2 * to; i++) most = Math.max(most, Math.abs(pcm[i] - 2 * pcm[i - 2] + pcm[i - 4])); return most; };
  let before = null;
  for (const [motor, voice] of [...order, order[0]]) {
    synth.send({ voice });
    const pcm = hear(synth, 0.9, () => turn(motor)), swap = jolt(pcm, 0, 0.15 * RATE), itself = jolt(pcm, 0.3 * RATE, 0.9 * RATE);
    if (before) expect(motor, voice, swap <= LIMITS.click * Math.max(before, itself), `clicks after the one before: ${swap.toFixed(3)} against ${Math.max(before, itself).toFixed(3)}`);
    before = itself;
  }
  assert.deepEqual(wrong, []);
  console.log(`Moteurs : ${order.length} sons contrôlés.`);
} else {
  const { MOTORS, STOCK } = await import(workerData.motors), { placeOf, SCENARIOS, TestDrive } = await import(workerData.scenarios);
  answer(async (motor) => {
    const { idle, redline } = MOTORS[motor], at = (share) => idle + share * (redline - idle), result = {};
    for (const voice of ['raw', 'simulated']) {
      const fresh = async () => { const synth = synthesizer(); if (voice === 'simulated') await simulate(synth); return synth; };
      if (voice === 'simulated' && !(await fresh()).processor.synth.engine.simulated.knows(motor)) continue;
      // At rest for a second, pulling to its red line for two, foot off for one.
      const pcm = hear(await fresh(), 4, (t) => telemetry(motor, t < 1 ? idle : at(t < 3 ? 0.45 * (t - 1) : 0.9 - 0.72 * (t - 3)), t >= 1 && t < 3 ? 0.9 : 0));
      const during = (heard, from, to) => loudness(heard, Math.round(from * RATE), Math.round(to * RATE)).lufs, drives = [], pitch = [], signature = [];
      for (const id of DRIVES) drives.push(+loudness(play(await fresh(), new TestDrive(motor, SCENARIOS.find((s) => s.id === id))).pcm).lufs.toFixed(1));
      for (const share of [0.15, 0.45, 0.8]) {
        const steady = hear(await fresh(), 2, () => telemetry(motor, at(share), 0.8, { speed: 20 })), power = spectrum(steady, 0.6 * RATE, 16);
        if (motor !== 'teemto') pitch.push(+(100 * (cycle(power, at(share) / 120) - 1)).toFixed(1));
        signature.push(Math.round(brightness(power)));
      }
      const spots = {};
      for (const spot of ['behind', ...Object.keys(SPOTS)]) {
        const there = hear(await fresh(), 1.4, () => telemetry(motor, at(0.4), 0.8, { speed: 20, ...placeOf(spot, motor) })), { lufs } = loudness(there, 0.4 * RATE);
        spots[spot] = [+(lufs - (spots.behind?.[2] ?? lufs)).toFixed(1), Math.round(brightness(spectrum(there, 0.5 * RATE, 15))), lufs];
      }
      // Flat out, then with the boost: how much louder, and how far its colour moves, against what it does by itself.
      const flat = hear(await fresh(), 8, (t) => telemetry(motor, at(0.8), 1, { speed: 25, boost: t > 5 ? 1 : 0 })), [early, late, wild] = [0.8, 2.9, 5.9].map((from) => thirds(flat, from, from + 2.1));
      const mad = [during(flat, 5.9, 8) - during(flat, 2.9, 5), apart(late, wild), apart(early, late)].map((x) => +x.toFixed(1));
      const pulling = hear(await fresh(), 3, (t) => telemetry(motor, at(0.6), t < 1.5 ? 0.9 : 0, { speed: 20 }));
      // Another exhaust: how much louder, and how far its colour moves.
      const exhausts = {};
      if (voice === 'simulated') for (const [id, [, change]] of [['stock', [0, {}]], ...Object.entries(EXHAUSTS)]) {
        const synth = await fresh();
        synth.send({ exhaust: { ...STOCK, ...change } });
        const there = hear(synth, 3, () => telemetry(motor, at(0.45), 0.9, { speed: 20 })), { lufs, peak } = loudness(there, 0.7 * RATE), colour = thirds(there, 0.7, 3);
        exhausts[id] = { lufs, peak, colour };
      }
      result[voice] = {
        exhausts: Object.fromEntries(Object.keys(exhausts).slice(1).map((id) => [id, { louder: +(exhausts[id].lufs - exhausts.stock.lufs).toFixed(1), other: +apart(exhausts.stock.colour, exhausts[id].colour).toFixed(1), peak: +exhausts[id].peak.toFixed(2) }])),
        db: [0, 1, 2, 3].map((i) => Math.round(during(pcm, i, i + 1))), peak: +loudness(pcm).peak.toFixed(2), hz: signature.join(' '), signature, pitch, drives, spots, mad,
        pull: +(during(pulling, 0.7, 1.5) - during(pulling, 2.2, 3)).toFixed(1),
      };
    }
    return result;
  });
}

/** dB of each third of an octave from 100 Hz to 10 kHz, between two instants: narrow enough for the whistle of a turbo. */
function thirds(pcm, from, to) {
  const sum = new Float64Array(21).fill(1e-9);
  for (let t = from; t + 2 ** 15 / RATE <= to; t += 0.17) {
    const power = spectrum(pcm, Math.round(t * RATE), 15), bin = RATE / 2 / power.length;
    for (let i = 0; i < sum.length; i++) for (let k = Math.ceil((100 * 2 ** ((i - 0.5) / 3)) / bin); k * bin < 100 * 2 ** ((i + 0.5) / 3); k++) sum[i] += power[k];
  }
  return Array.from(sum, (x) => 10 * Math.log10(x));
}
/** How unevenly they moved: 0 dB when it is only louder. What is 35 dB under the loudest does not count. */
function apart(before, after) {
  const floor = Math.max(...before) - 35, gaps = before.flatMap((x, i) => (x < floor && after[i] < floor ? [] : after[i] - x)), middle = [...gaps].sort((a, b) => a - b)[gaps.length >> 1];
  return Math.sqrt(gaps.reduce((sum, gap) => sum + (gap - middle) ** 2, 0) / gaps.length);
}

/** How far from `hz` the whole comb of harmonics really sits: 1 = right on it. Four strokes: a cycle is two turns of the crank. */
function cycle(power, hz) {
  const bin = RATE / 2 / power.length;
  let best = 0, found = 0;
  for (let ratio = 0.9; ratio < 1.1; ratio += 0.0005) {
    let score = 0;
    for (let k = 1; k * hz * ratio < 1500; k++) score += Math.sqrt(power[Math.round((k * hz * ratio) / bin)]);
    // As many teeth to the comb for each: the closer ones would win by their number.
    score *= ratio;
    if (score > best) { best = score; found = ratio; }
  }
  return found;
}
