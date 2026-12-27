import type * as THREE from 'three';
import type { WorldAudio } from '../audio/world';

const RATE = 24000, BEAT = 60 / 92; // s
const hertz = (note: number) => 440 * 2 ** ((note - 69) / 12);

/** A small tune of the road, played by nobody: plucked strings, a bass, somebody whistling. Worked out once, in about 0.1 s. */
function tune(): Float32Array {
  const bars = 16, length = Math.round(bars * 4 * BEAT * RATE), out = new Float32Array(length);
  let seed = 7;
  const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pluck = (at: number, note: number, loud: number, ring: number) => {
    const n = Math.max(2, Math.round(RATE / hertz(note))), string = new Float32Array(n), from = Math.round(at * RATE), count = Math.round(ring * RATE);
    for (let k = 0; k < n; k++) string[k] = roll() * 2 - 1;
    for (let k = 1; k < n; k++) string[k] = 0.5 * (string[k] + string[k - 1]);
    for (let k = 0, p = 0; k < count; k++) { const next = (p + 1) % n; out[(from + k) % length] += loud * string[p] * Math.min(1, (count - k) / 400); string[p] = 0.4975 * (string[p] + string[next]); p = next; }
  };
  const whistle = (at: number, note: number, beats: number, loud = 0.13) => {
    const from = Math.round(at * RATE), count = Math.round(beats * BEAT * RATE * 0.96);
    for (let k = 0, phase = 0; k < count; k++) { const t = k / RATE, hz = hertz(note) * (1 - 0.03 * Math.exp(-t * 22)) * (1 + 0.007 * Math.sin(t * 34) * Math.min(1, t * 3)); phase += (hz / RATE) * Math.PI * 2; out[(from + k) % length] += loud * (Math.sin(phase) + 0.05 * (roll() - 0.5)) * Math.min(1, t * 24, (count - k) / 1400); }
  };
  // Am G F E, then Am C G Am.
  const chords = [[45, 57, 60, 64], [43, 55, 59, 62], [41, 53, 57, 60], [40, 56, 59, 64], [45, 57, 60, 64], [48, 55, 60, 64], [43, 55, 59, 62], [45, 57, 60, 64]];
  for (let bar = 0; bar < bars; bar++) {
    const [bass, a, b, c] = chords[bar % 8], from = bar * 4 * BEAT;
    pluck(from, bass, 0.5, 1.6); pluck(from + 2 * BEAT, bass + 7, 0.36, 1.1); pluck(from + 3.5 * BEAT, bass, 0.26, 0.5);
    for (const beat of [1, 1.5, 3]) for (const [k, note] of [a, b, c].entries()) pluck(from + beat * BEAT + k * 0.014, note, beat === 1.5 ? 0.11 : 0.17, 0.5);
    pluck(from + 2.5 * BEAT, c + 12, 0.09, 0.4);
  }
  const line: [beat: number, note: number, beats: number][] = [[0, 76, 1.5], [1.5, 74, 0.5], [2, 72, 2], [4, 74, 1.5], [5.5, 72, 0.5], [6, 71, 2], [8, 72, 1], [9, 74, 1], [10, 76, 1], [11, 77, 1], [12, 76, 3.5], [16, 81, 1.5], [17.5, 79, 0.5], [18, 76, 2], [20, 79, 1.5], [21.5, 76, 0.5], [22, 72, 2], [24, 74, 1], [25, 71, 1], [26, 67, 1], [27, 71, 1], [28, 69, 3.5]];
  for (const [beat, note, beats] of line) whistle((32 + beat) * BEAT, note, beats);
  for (const [beat, note, beats] of line) if (beat >= 12 && beat < 16 || beat >= 28) whistle(beat * BEAT, note, beats, 0.06); // answers from far away
  let top = 0;
  for (const s of out) top = Math.max(top, Math.abs(s));
  for (let k = 0; k < length; k++) out[k] = (0.8 * out[k]) / top + 0.012 * (roll() * 2 - 1); // the station is far
  return out;
}

/** The set on the desk: small loudspeaker, and heard from the hall. */
export class Wireless {
  on = false;
  private gain: GainNode | null = null;
  private source: AudioBufferSourceNode | null = null;
  constructor(private readonly sound: WorldAudio, private readonly at: THREE.Vector3) {}

  /** Once per image. The browser may not have allowed any sound yet. */
  update(ear: THREE.Vector3): void {
    if (this.on && !this.source) this.begin();
    if (!this.gain || !this.source) return;
    const away = this.at.distanceTo(ear), { context } = this.gain;
    this.gain.gain.setTargetAtTime(this.on ? 0.5 / (1 + (away / 4.5) ** 2) : 0, context.currentTime, 0.12);
  }
  private begin(): void {
    const { context, channel } = this.sound;
    if (!context || !channel) return;
    const samples = tune(), buffer = context.createBuffer(1, samples.length, RATE), low = context.createBiquadFilter(), high = context.createBiquadFilter();
    buffer.copyToChannel(samples as Float32Array<ArrayBuffer>, 0);
    Object.assign(low, { type: 'highpass' }).frequency.value = 280;
    Object.assign(high, { type: 'lowpass' }).frequency.value = 3400;
    this.gain = context.createGain();
    this.gain.gain.value = 0;
    this.source = context.createBufferSource();
    this.source.buffer = buffer;
    this.source.loop = true;
    this.source.connect(low).connect(high).connect(this.gain).connect(channel);
    this.source.start();
  }
  dispose(): void { this.source?.stop(); this.gain?.disconnect(); this.source = this.gain = null; }
}
