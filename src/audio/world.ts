import type { GameAudio } from '.';
import { SYNTH, synthesize, type SynthSound } from './world-synth';

/** Recordings of `public/sounds/world`, cut by tools/build-world-sounds.mjs. A missing one falls back on its stand-in. */
const RECORDED = {
  'train-horn': 'horn', 'train-pass': 'rumble', 'crossing-bell': 'alarm', jet: 'blast', helicopter: 'rotor',
  'rain-light': 'rain', 'rain-heavy': 'rain', 'rain-roof': 'rain', 'rain-glass': 'rain', 'wet-tires': 'water',
  'puddle-1': 'water', 'puddle-2': 'water', 'puddle-3': 'water', 'thunder-1': 'thunder', 'thunder-2': 'thunder', 'thunder-3': 'thunder',
} satisfies Record<string, SynthSound>;
/** Of `public/sounds/gun`, mixed by tools/build-gun-sounds.mjs: the first to be ready, nothing stands in for a shot well. */
const GUN = {
  'gun-shot-1': 'bang', 'gun-shot-2': 'bang', 'gun-shot-3': 'bang', 'gun-shot-4': 'bang', 'gun-shot-last': 'bang',
  'gun-draw': 'cloth', 'gun-holster': 'latch', 'gun-cock': 'latch', 'gun-open': 'latch', 'gun-shells': 'latch', 'gun-load': 'latch', 'gun-spin': 'latch', 'gun-close': 'latch', 'gun-twirl': 'cloth',
  'gun-metal-1': 'bang', 'gun-metal-2': 'bang', 'gun-metal-3': 'bang', 'gun-sand-1': 'stepSand', 'gun-sand-2': 'stepSand', 'gun-wood': 'thud', 'gun-stone': 'stepHard', 'gun-blow': 'cloth', 'gun-proud': 'latch',
} satisfies Record<string, SynthSound>;
export type WorldSound = SynthSound | keyof typeof RECORDED | keyof typeof GUN;
type Point = { x: number; y: number; z: number };

const VOICES = 8; // loops heard at once
const SHOTS = 18; // things that happen once, heard at once: six shots, what they hit, and the steps
const SPEED = 340; // m/s
const LEVEL = 0.9;

interface Loop { name: WorldSound; source: AudioBufferSourceNode; gain: GainNode; pan: StereoPannerNode; tone: BiquadFilterNode }
interface Asked { key: string; name: WorldSound; loud: number; side: number; dull: number; rate: number; tone?: number }

/** Everything that sounds away from the vehicle: distance, side, delay of what is far, and never more than a few voices. */
export class WorldAudio {
  private readonly buffers = new Map<WorldSound, AudioBuffer>();
  private readonly loops = new Map<string, Loop>();
  private asked: Asked[] = [];
  /** What is all around: asked like the loops, but never counted with them. */
  private readonly beds: Asked[] = [];
  private shots = 0;
  private output: { context: AudioContext; gain: GainNode } | null = null;
  private readonly ear = { x: 0, y: 0, z: 0, heading: 0, inside: 0 };

  constructor(private readonly audio: GameAudio) {}

  /** Once per image, before anything is asked. `heading`: where the listener looks. */
  begin(ear: Point, heading: number, inside: boolean): void {
    Object.assign(this.ear, { x: ear.x, y: ear.y, z: ear.z, heading, inside: inside ? 1 : 0 });
    this.asked = [];
    this.beds.length = 0;
    if (!this.output && this.audio.output) {
      this.output = this.audio.output;
      void this.prepare(this.output.context);
    }
  }

  private hear(at: Point | null, level: number, half: number): { loud: number; side: number; distance: number } {
    if (!at) return { loud: level, side: 0, distance: 0 };
    const { ear } = this, dx = at.x - ear.x, dz = at.z - ear.z, distance = Math.hypot(dx, at.y - ear.y, dz);
    const flat = Math.max(1, Math.hypot(dx, dz));
    const right = (-dx * Math.cos(ear.heading) + dz * Math.sin(ear.heading)) / flat;
    return { loud: level / (1 + (distance / half) ** 1.6), side: right * 0.8 * Math.min(1, distance / 12), distance };
  }

  /** Something that goes on: asked again at each image, it fades out as soon as nobody asks. `half`: m at which it has lost half. */
  loop(key: string, name: WorldSound, at: Point | null, level: number, half: number, rate = 1): void {
    if (level <= 0) return;
    const { loud, side, distance } = this.hear(at, level, half);
    if (loud > 0.004) this.asked.push({ key, name, loud, side, dull: distance, rate });
  }

  /** The rain, the wet road: in both ears, whatever else sounds. `tone`: Hz above which nothing is heard. */
  bed(name: keyof typeof RECORDED, level: number, tone: number, rate = 1): void {
    if (level > 0.003) this.beds.push({ key: `bed ${name}`, name, loud: level, side: 0, dull: 0, rate, tone });
  }

  /** Something that happens once. What is far is heard late, like thunder after the lightning. */
  play(name: WorldSound, at: Point | null, level: number, half: number, rate = 1, delay = 0): void {
    const { output } = this, { loud, side, distance } = this.hear(at, level, half);
    if (!output || loud < 0.006 || this.shots >= SHOTS) return;
    // A close one cracks, a distant one rolls.
    const buffer = this.buffer(name !== 'thunder' ? name : distance > 1100 ? 'thunder-3' : Math.random() < 0.5 ? 'thunder-1' : 'thunder-2');
    if (!buffer) return;
    const { context } = output, voice = this.voice(buffer, side, distance, rate);
    voice.gain.gain.value = loud * LEVEL;
    this.shots++;
    voice.source.onended = () => { this.shots--; voice.source.disconnect(); voice.tone.disconnect(); voice.gain.disconnect(); voice.pan.disconnect(); };
    voice.source.start(context.currentTime + delay + distance / SPEED);
  }

  private saying: AudioBufferSourceNode | null = null;
  hush(): void { this.saying?.stop(); }

  /** Straight to the speakers, for the messages of the radio. Returns its length, in seconds. */
  say(buffer: AudioBuffer, level: number): number {
    if (!this.output) return 0;
    const source = this.output.context.createBufferSource(), gain = this.output.context.createGain();
    source.buffer = buffer;
    gain.gain.value = level;
    source.connect(gain).connect(this.output.gain);
    source.onended = () => { source.disconnect(); gain.disconnect(); if (this.saying === source) this.saying = null; };
    source.start();
    this.saying = source;
    return buffer.duration;
  }

  /** The listener sits in the vehicle. */
  get inside(): boolean { return this.ear.inside > 0; }
  get context(): AudioContext | null { return this.output?.context ?? null; }
  /** Where something else may plug in. */
  get channel(): AudioNode | null { return this.output?.gain ?? null; }

  private voice(buffer: AudioBuffer, side: number, distance: number, rate: number): Omit<Loop, 'name'> {
    const { context, gain: out } = this.output!, source = context.createBufferSource(), tone = context.createBiquadFilter();
    const gain = context.createGain(), pan = context.createStereoPanner();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    tone.type = 'lowpass';
    tone.frequency.value = this.dulled(distance);
    pan.pan.value = side;
    source.connect(tone).connect(gain).connect(pan).connect(out);
    return { source, gain, pan, tone };
  }

  /** Air and hills keep the trebles. So does the cabin. */
  private dulled(distance: number): number {
    return Math.max(260, 15000 / (1 + distance / 170) * (this.ear.inside ? 0.45 : 1));
  }

  end(): void {
    const { output, asked, beds } = this;
    if (!output) return;
    const now = output.context.currentTime;
    asked.sort((a, b) => b.loud - a.loud);
    const heard = new Map([...beds, ...asked.slice(0, VOICES)].map((a) => [a.key, a]));
    for (const [key, loop] of this.loops) {
      const wanted = heard.get(key);
      if (wanted && wanted.name === loop.name) continue;
      loop.gain.gain.setTargetAtTime(0, now, 0.15);
      loop.source.stop(now + 0.9);
      loop.source.onended = () => { loop.source.disconnect(); loop.tone.disconnect(); loop.gain.disconnect(); loop.pan.disconnect(); };
      this.loops.delete(key);
    }
    for (const [key, { name, loud, side, dull, rate, tone }] of heard) {
      let loop = this.loops.get(key);
      if (!loop) {
        const buffer = this.buffer(name);
        if (!buffer) continue;
        loop = { name, ...this.voice(buffer, side, dull, rate) };
        loop.source.loop = true;
        loop.gain.gain.value = 0;
        loop.source.start(now, Math.random() * buffer.duration);
        this.loops.set(key, loop);
      }
      loop.gain.gain.setTargetAtTime(loud * LEVEL, now, 0.12);
      loop.pan.pan.setTargetAtTime(side, now, 0.08);
      loop.tone.frequency.setTargetAtTime(tone ?? this.dulled(dull), now, 0.15);
      loop.source.playbackRate.setTargetAtTime(rate, now, 0.1);
    }
  }

  silence(): void {
    this.asked = [];
    this.beds.length = 0;
    this.end();
  }

  private buffer(name: WorldSound): AudioBuffer | undefined {
    return this.buffers.get(name) ?? this.buffers.get(RECORDED[name as keyof typeof RECORDED] ?? GUN[name as keyof typeof GUN]);
  }

  /** One sound at a time, so that no image is late. */
  private async prepare(context: AudioContext): Promise<void> {
    const rest = (ms = 120) => new Promise((resolve) => setTimeout(resolve, ms));
    const fetched = async (name: WorldSound, file: string) => {
      try {
        const answer = await fetch(`${import.meta.env.BASE_URL}sounds/${file}.mp3`);
        if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
        this.buffers.set(name, await context.decodeAudioData(await answer.arrayBuffer()));
      } catch (error) {
        console.warn('World sound', name, error);
      }
    };
    for (const name of Object.keys(GUN) as (keyof typeof GUN)[]) {
      await fetched(name, `gun/${name.slice(4)}`);
      await rest(30);
    }
    for (const name of Object.keys(SYNTH) as SynthSound[]) {
      const rate = 22050, sound = synthesize(name, rate), buffer = context.createBuffer(1, sound.length, rate);
      buffer.getChannelData(0).set(sound);
      this.buffers.set(name, buffer);
      await rest();
    }
    for (const name of Object.keys(RECORDED) as (keyof typeof RECORDED)[]) {
      await fetched(name, `world/${name}`);
      await rest();
    }
  }
}
