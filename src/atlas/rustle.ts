import { dice } from './letters';

/** The paper, made of noise: a run of small creases. Computed the first time it is heard. */
const made = new Map<string, AudioBuffer>();
const LONG = { open: 0.42, shut: 0.24, more: 0.5 } as const;
export type Rustle = keyof typeof LONG;

export function rustle({ context, channel }: { readonly context: AudioContext | null; readonly channel: AudioNode | null }, what: Rustle, delay = 0): void {
  if (!context || !channel || context.state !== 'running') return;
  let buffer = made.get(what);
  if (!buffer) {
    const rate = 24000, long = LONG[what], count = Math.floor(rate * long), next = dice(what.length * 7 + 1);
    buffer = new AudioBuffer({ length: count, sampleRate: rate, numberOfChannels: 1 });
    const out = buffer.getChannelData(0);
    // The sheet that slides, then its creases that crack one by one.
    let low = 0, high = 0;
    for (let k = 0; k < count; k++) { const t = k / count, noise = next() * 2 - 1; low += (noise - low) * 0.32; high += (low - high) * 0.08; out[k] = (low - high) * 0.16 * Math.sin(Math.PI * Math.min(1, t * 1.15)) ** 1.5; }
    for (let n = 0; n < 46 * long + 12; n++) { const start = Math.floor(next() ** 0.8 * (count - 700)), size = 60 + next() * 420, loud = 0.1 + 0.42 * next() ** 3; let last = 0; for (let k = 0; k < size; k++) { const v = next() * 2 - 1; out[start + k] += (v - last * 0.6) * loud * Math.exp((-5 * k) / size); last = v; } }
    made.set(what, buffer);
  }
  const source = context.createBufferSource(), gain = context.createGain();
  source.buffer = buffer;
  source.playbackRate.value = 0.94 + Math.random() * 0.12;
  gain.gain.value = 0.34;
  source.connect(gain).connect(channel);
  source.onended = () => { source.disconnect(); gain.disconnect(); };
  source.start(context.currentTime + delay);
}
