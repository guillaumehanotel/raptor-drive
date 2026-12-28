import type { WorldAudio } from '../../audio/world';

const RATE = 22050;
/** A plucked string: noise in a loop that gets duller at each turn. */
function pluck(note: number, long: number, bright: number): Float32Array<ArrayBuffer> {
  const wide = Math.max(2, Math.round(RATE / (440 * 2 ** ((note - 69) / 12)))), ring = Float32Array.from({ length: wide }, () => Math.random() * 2 - 1), out = new Float32Array(Math.round(RATE * long));
  let last = 0;
  for (let k = 0; k < out.length; k++) { const n = k % wide, next = ring[(n + 1) % wide]; last = bright * ring[n] + (1 - bright) * next; ring[n] = last * 0.996; out[k] = last * Math.min(1, k / 60) * Math.min(1, (out.length - k) / 2500); }
  return out;
}
/** Bass, two chords: a slow waltz in A minor, and what wanders over it. Midi notes, one bar each. */
const BARS = [[45, 60, 64], [45, 60, 64], [50, 62, 65], [50, 62, 65], [40, 59, 62], [40, 56, 62], [45, 60, 64], [45, 57, 60], [41, 57, 60], [43, 59, 62], [48, 60, 64], [45, 60, 64], [50, 62, 65], [40, 56, 62], [45, 60, 64], [45, 57, 64]] as const;
const AIR: readonly (readonly [bar: number, beat: number, note: number])[] = [[0, 0, 76], [0, 2, 74], [1, 0, 72], [2, 0, 77], [2, 1.5, 76], [2, 2, 74], [3, 0, 69], [4, 0, 74], [4, 2, 71], [5, 0, 68], [5, 1, 71], [5, 2, 74], [6, 0, 72], [7, 1, 69], [8, 0, 72], [8, 2, 69], [9, 0, 71], [9, 1, 74], [9, 2, 79], [10, 0, 76], [11, 0, 72], [11, 1, 74], [11, 2, 76], [12, 0, 77], [12, 2, 74], [13, 0, 71], [13, 1.5, 68], [14, 0, 69]];
const BEAT = 0.46; // s

/** The music box on the counter: it plays by itself, for whoever is near. */
export class Tune {
  private readonly notes = new Map<number, AudioBuffer>();
  private gain: GainNode | null = null;
  private next = 0; private bar = 0; private level = 0;
  constructor(private readonly sound: WorldAudio) {}
  private wanted = [...new Set([...BARS.flat(), ...AIR.map(([, , note]) => note)])];
  /** `level`: 0..1, what is heard of it from here. */
  update(level: number, dt: number): void {
    const { sound: { context, channel }, wanted } = this;
    if (!context || !channel) return;
    this.level += (level - this.level) * Math.min(1, dt * 2);
    if (this.level < 0.004) { if (this.gain) this.gain.gain.value = 0; return; }
    if (!this.gain) { this.gain = context.createGain(); this.gain.connect(channel); }
    this.gain.gain.value = this.level;
    // One string per image, the first time.
    const note = wanted.pop();
    if (note !== undefined) { const data = pluck(note, note < 55 ? 1.6 : 1.1, note < 55 ? 0.5 : 0.62), buffer = context.createBuffer(1, data.length, RATE); buffer.copyToChannel(data, 0); this.notes.set(note, buffer); return; }
    if (this.next < context.currentTime) this.next = context.currentTime + 0.15;
    if (this.next > context.currentTime + 0.4) return;
    const bar = this.bar++ % (BARS.length * 2), here = BARS[bar % BARS.length], start = this.next;
    here.forEach((one, k) => { this.pluck(one, start + k * BEAT, k ? 0.2 : 0.42); if (k === 1) this.pluck(here[2], start + k * BEAT, 0.16); });
    if (bar >= 2) for (const [n, beat, one] of AIR) if (n === bar % BARS.length) this.pluck(one, start + beat * BEAT, 0.5);
    this.next += BEAT * 3;
  }
  private pluck(note: number, at: number, force: number): void { const { sound: { context }, gain, notes } = this, source = context!.createBufferSource(), own = context!.createGain(); source.buffer = notes.get(note)!; own.gain.value = force * (0.85 + 0.3 * Math.random()); source.connect(own).connect(gain!); source.start(at + 0.014 * Math.random()); }
  dispose(): void { this.gain?.disconnect(); this.gain = null; }
}
