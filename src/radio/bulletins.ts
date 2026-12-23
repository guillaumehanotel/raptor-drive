import type { WorldAudio } from '../audio/world';
import { smooth } from '../events/climate';
import type { Field } from '../events/field';
import type { Happening } from '../events/types';

/** What is said of what really happens around. Made once by tools/build-radio-voices.py, texts in tools/radio-voices.json. Mysteries are never announced. */
const SAID: Record<string, { file: string; delay: number }> = {
  'sand-front': { file: 'front', delay: 4 }, 'electric-storm': { file: 'front', delay: 4 }, 'night-storm': { file: 'front', delay: 4 },
  'desert-rain': { file: 'rain', delay: 6 }, 'flash-flood': { file: 'rain', delay: 2 }, 'dry-lightning': { file: 'lightning', delay: 14 }, 'giant-whirl': { file: 'whirl', delay: 9 },
  'ash-cloud': { file: 'ash', delay: 12 }, earthquake: { file: 'quake', delay: 16 }, migration: { file: 'horde', delay: 5 }, 'burning-train': { file: 'train', delay: 6 }, 'dead-train': { file: 'train', delay: 6 },
  'air-crash': { file: 'crash', delay: 22 }, 'power-failure': { file: 'power', delay: 18 }, 'buried-convoy': { file: 'delta', delay: 12 }, 'bridge-drop': { file: 'bridge', delay: 3 },
  'uruk-barrage': { file: 'uruk', delay: 3 }, 'uruk-camp': { file: 'uruk', delay: 3 }, 'pile-up': { file: 'pile-up', delay: 2 }, 'leaking-tanker': { file: 'tanker', delay: 2 }, bikers: { file: 'bikers', delay: 0 },
};
const CALM = 210; // s between two bulletins
const PAUSE = 3.5; // s before a call for help starts again
const LEVEL = 0.62;

/** The channel of the messages: heard even when the music is off, and over it when it is on. */
export class Bulletins {
  private readonly buffers = new Map<string, Promise<AudioBuffer | null>>();
  private readonly known = new Set<string>();
  private last = -CALM + 45;
  private clock = 0;
  private next: { file: string; at: number } | null = null;
  private until = 0;
  private asked: { name: string; clarity: number } | null = null;
  private call: { name: string; source: AudioBufferSourceNode; gain: GainNode; tone: BiquadFilterNode } | null = null;
  private wanted = '';
  private soft = false;

  /** `duck`: leaves room for the words, 0..1 of the music. */
  constructor(private readonly sound: WorldAudio, private readonly duck: (share: number) => void) {}

  /** A transmitter somewhere, the clearer the closer. Asked at each image. */
  signal(name: string, clarity: number): void {
    if (clarity > 0.02 && (!this.asked || clarity > this.asked.clarity)) this.asked = { name, clarity: Math.min(1, clarity) };
  }

  update(dt: number, shown: Iterable<{ h: Happening }>, field: Field): void {
    this.clock += dt;
    for (const { h } of shown) {
      const said = SAID[h.type];
      if (!said || this.known.has(h.id)) continue;
      this.known.add(h.id);
      // Not everything makes the news, and never two things at once.
      if (this.next || this.clock - this.last < CALM || field.roll(h.seed & 0xffff, 61) > 0.8) continue;
      this.next = { file: said.file === 'front' ? `front-${from(h)}` : said.file, at: this.clock + said.delay };
      void this.load(this.next.file);
    }
    if (this.next && this.clock >= this.next.at) { const { file } = this.next; this.next = null; this.last = this.clock; void this.say(file); }
    this.listen();
    const { asked } = this, soft = this.clock < this.until || (asked?.clarity ?? 0) > 0.35;
    if (soft !== this.soft) { this.soft = soft; this.duck(soft ? 0.3 : 1); }
    this.asked = null;
  }

  private async say(file: string): Promise<void> {
    const buffer = await this.load(file);
    if (!buffer || !this.known.size) return; // gone meanwhile
    this.until = this.clock + this.sound.say(buffer, LEVEL) + 0.4;
  }

  /** The call that repeats itself, under its static. */
  private listen(): void {
    const { asked, sound } = this, { context } = sound, out = sound.channel;
    if (!context || !out) return;
    if (asked) {
      const { name, clarity } = asked, talking = this.clock < this.until;
      sound.loop('radio static', 'static', null, talking ? 0 : 0.05 + 0.2 * smooth(0, 0.25, clarity) * (1 - 0.86 * clarity), 1);
      if (this.call?.name !== name) {
        this.hush();
        if (this.wanted !== name) {
          this.wanted = name;
          void this.load(name).then((buffer) => {
            if (!buffer || this.wanted !== name || this.call) return;
            const longer = context.createBuffer(1, buffer.length + Math.round(PAUSE * buffer.sampleRate), buffer.sampleRate);
            longer.copyToChannel(buffer.getChannelData(0), 0);
            const source = new AudioBufferSourceNode(context, { buffer: longer, loop: true }), tone = new BiquadFilterNode(context, { type: 'bandpass', frequency: 1300, Q: 1.6 }), gain = new GainNode(context, { gain: 0 });
            source.connect(tone).connect(gain).connect(out);
            source.start();
            this.call = { name, source, gain, tone };
          });
        }
      } else if (this.call) {
        // Far away, words come and go.
        const fading = clarity > 0.75 ? 1 : smooth(-0.75 + clarity * 0.4, 0.5, Math.sin(this.clock * 1.7) + 0.6 * Math.sin(this.clock * 4.3 + 1) + 1.6 * clarity - 0.5), at = context.currentTime;
        this.call.gain.gain.setTargetAtTime(talking ? 0 : LEVEL * (0.12 + 0.88 * clarity) * (0.15 + 0.85 * fading), at, 0.08);
        this.call.tone.Q.setTargetAtTime(1.8 - 1.55 * clarity, at, 0.2);
      }
    } else { this.wanted = ''; this.hush(); }
  }

  private hush(): void {
    const { call } = this, { context } = this.sound;
    if (!call || !context) return;
    this.call = null;
    call.gain.gain.setTargetAtTime(0, context.currentTime, 0.12);
    call.source.stop(context.currentTime + 0.8);
    call.source.onended = () => { call.source.disconnect(); call.tone.disconnect(); call.gain.disconnect(); };
  }

  private load(name: string): Promise<AudioBuffer | null> {
    let known = this.buffers.get(name);
    if (!known) this.buffers.set(name, known = this.fetch(name));
    return known;
  }
  /** A missing message is only a silence. */
  private async fetch(name: string): Promise<AudioBuffer | null> {
    const { context } = this.sound;
    if (!context) { this.buffers.delete(name); return null; }
    try {
      const answer = await fetch(`${import.meta.env.BASE_URL}sounds/radio/${name}.mp3`);
      if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
      return await context.decodeAudioData(await answer.arrayBuffer());
    } catch (err) {
      console.error('Message unavailable', name, err);
      return null;
    }
  }

  /** The menu: nobody talks. */
  rest(): void {
    this.asked = null;
    this.wanted = '';
    this.until = this.clock;
    this.sound.hush();
    this.hush();
    if (this.soft) { this.soft = false; this.duck(1); }
  }

  /** Another desert. */
  clear(): void {
    this.known.clear();
    this.next = null;
    this.last = this.clock - CALM + 45;
    this.rest();
  }
}

/** Where a front comes from. North is -Z. */
function from({ yaw }: Happening): 'n' | 's' | 'e' | 'w' {
  const x = Math.sin(yaw), z = Math.cos(yaw);
  return Math.abs(z) > Math.abs(x) ? (z > 0 ? 'n' : 's') : x > 0 ? 'w' : 'e';
}
export const MESSAGES = SAID;
