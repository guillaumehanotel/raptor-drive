import type { RadioPlayer } from '../radio/player';
import { Takes } from './impacts';
import { loadSamples, type SampleKind } from './samples';
import { grownSamples } from './vegetal';
import { FORCED, prepareSimulator } from './simulator';
import type { Hit, Telemetry } from './synth';
import workletUrl from './synth.worklet.ts?worker&url';
import type { News, Reply } from './synth.worklet';

const VOLUME_KEY = 'raptor-drive:truck-volume';
const MUTED_KEY = 'raptor-drive:muted';
const VOLUME = 0.68; // leaves room for the radio
const FLESH_LEVEL = 1.7;
/** Level, the share of the bodies that cry out, then what the body itself sounds like when hit, and how fast that is played. */
const CRIES = {
  pain: [0.5, 0.35, 'flesh', 1], 'uruk-pain': [0.6, 0.6, 'flesh', 1],
  crack: [0.5, 0.85, 'bush', 1], squelch: [0.62, 0.9, 'tree', 0.8], snap: [0.5, 0.85, 'bush', 1.45],
  crunch: [0.5, 0.9, 'bush', 1.2],
} satisfies Partial<Record<SampleKind, [number, number, SampleKind, number]>>;
/** Level next to the vehicle, and the distance (m) at which it is halved. */
const VOICES = {
  groan: [0.55, 7], 'uruk-growl': [0.55, 9], 'uruk-roar': [0.95, 18], 'uruk-attack': [0.6, 8],
  creak: [0.5, 7], snort: [0.6, 9], bellow: [0.9, 18], chitter: [0.5, 8], hiss: [0.7, 14],
  rustle: [0.45, 8], rattle: [0.75, 14],
} satisfies Partial<Record<SampleKind, [number, number]>>;

/** Runs the synthesizer on the audio thread and feeds it from the game. */
export class GameAudio {
  /** 0..1, of the truck alone: the radio has its own. */
  volume: number;
  /** Nothing is heard at all, the radio included. The volumes stay as they were chosen. */
  muted = localStorage.getItem(MUTED_KEY) === '1';
  onMute: (muted: boolean) => void = () => {};
  private context: AudioContext | null = null;
  private node: AudioWorkletNode | null = null;
  private gain: GainNode | null = null;
  /** The last one before the loudspeakers: everything goes through it. */
  private master: GainNode | null = null;
  private ready = false;
  private hushed = false;
  private readonly simulator: Promise<ArrayBuffer | null>;
  /** How the sound of engines is made: 'simulated', or 'raw' and why. */
  engine = 'raw';

  /** `note` keeps it in the journal. */
  constructor(private readonly radio: RadioPlayer | null, private readonly note: (event: string, data?: unknown) => void = () => {}) {
    this.simulator = prepareSimulator((cost) => note('essai du moteur simulé', `${cost} µs par bloc`)).catch((error) => { this.learn({ engine: 'raw', why: error.message }); return null; });
    const volume = Number.parseFloat(localStorage.getItem(VOLUME_KEY) ?? '');
    this.volume = volume >= 0 && volume <= 1 ? volume : 1;
    // Browsers only allow sound after a key press or a click.
    window.addEventListener('keydown', () => this.wake());
    window.addEventListener('pointerdown', () => this.wake());
    document.addEventListener('visibilitychange', () => this.refresh());
  }

  /** Called on any player action: the first one the browser accepts starts the sound. */
  wake(): void {
    if (!this.context) this.start().catch((err) => console.error('Sound unavailable', err));
    else if (this.context.state === 'suspended' && !document.hidden) void this.context.resume();
  }

  /** The game waits: the vehicle and the desert are silent, not the radio. */
  hush(hushed: boolean): void {
    this.hushed = hushed;
    this.refresh();
  }

  setVolume(volume: number): void {
    this.volume = volume;
    localStorage.setItem(VOLUME_KEY, String(volume));
    this.refresh();
  }

  mute(muted: boolean): void {
    this.muted = muted;
    localStorage.setItem(MUTED_KEY, muted ? '1' : '0');
    if (this.master && this.context) this.master.gain.setTargetAtTime(muted ? 0 : 1, this.context.currentTime, 0.02);
    this.onMute(muted);
  }

  /** Where the sounds of the world plug in, once the browser lets anything be heard. */
  get output(): { context: AudioContext; gain: GainNode } | null {
    return this.context && this.gain && this.ready ? { context: this.context, gain: this.gain } : null;
  }

  update(telemetry: Telemetry, hits: Hit[]): void {
    this.tell({ telemetry, hits });
  }

  private learn(reply: Reply): void {
    this.engine = 'why' in reply ? `raw : ${reply.why}` : reply.engine;
    this.note('son du moteur', this.engine);
  }

  private tell(news: News, transfer: Transferable[] = []): void {
    this.node?.port.postMessage(news, transfer);
  }

  private readonly effects = new Set<AudioBufferSourceNode>();
  private readonly takes = new Takes(Math.random);

  stopZombieSounds() {
    for (const voice of this.effects) voice.stop();
    this.effects.clear();
  }

  /** The voice of a walker nearby, at its place in the vehicle's frame. */
  creature(voice: keyof typeof VOICES, local: { x: number; z: number }, delay = 0): void {
    const distance = Math.max(1, Math.hypot(local.x, local.z));
    const [level, half] = VOICES[voice];
    this.playTake(voice, level / (1 + distance / half), -local.x / distance, delay);
  }

  /** A body thrown aside, sometimes with a cry. */
  creatureHit(cry: keyof typeof CRIES, local: { x: number; z: number }, strength: number, loud = 1): void {
    const pan = -local.x / Math.max(1, Math.hypot(local.x, local.z));
    const [level, odds, body, rate] = CRIES[cry];
    this.playTake(body, FLESH_LEVEL * (0.46 + 0.54 * strength) * loud, pan, 0, rate);
    if (Math.random() < odds) this.playTake(cry, level * loud, pan, body === 'flesh' ? 0.06 : 0);
  }

  private playTake(kind: SampleKind, level: number, side: number, delay = 0, rate = 1): void {
    const ctx = this.context;
    if (!ctx || !this.gain || this.effects.size >= 8) return;
    const take = this.takes.pick(kind);
    if (!take) return;
    const buffer = ctx.createBuffer(1, take.length, ctx.sampleRate);
    buffer.getChannelData(0).set(take);
    const voice = ctx.createBufferSource();
    voice.buffer = buffer;
    voice.playbackRate.value = (0.86 + Math.random() * 0.26) * rate;
    const gain = ctx.createGain();
    gain.gain.value = level;
    const pan = ctx.createStereoPanner();
    pan.pan.value = side;
    voice.connect(gain).connect(pan).connect(this.gain);
    voice.onended = () => { this.effects.delete(voice); voice.disconnect(); gain.disconnect(); pan.disconnect(); };
    this.effects.add(voice);
    voice.start(ctx.currentTime + delay);
  }

  private async start(): Promise<void> {
    const context = new AudioContext({ latencyHint: 'interactive' });
    this.context = context;
    await context.audioWorklet.addModule(workletUrl);
    this.node = new AudioWorkletNode(context, 'vehicle-synth', { numberOfInputs: 0, outputChannelCount: [2] });
    this.node.onprocessorerror = () => console.error('Sound synthesizer failed');
    this.node.port.onmessage = ({ data }: MessageEvent<Reply>) => this.learn(data);
    if (FORCED) this.tell({ voice: FORCED });
    void this.simulator.then((engine) => { if (engine) this.tell({ engine, steadfast: FORCED === 'simulated' }, [engine]); });
    this.gain = context.createGain();
    this.gain.gain.value = 0;
    // The engine and the music together may exceed what the sound card takes.
    const limiter = new DynamicsCompressorNode(context, { threshold: -3, knee: 0, ratio: 20, attack: 0.002, release: 0.15 });
    this.master = new GainNode(context, { gain: this.muted ? 0 : 1 });
    this.node.connect(this.gain).connect(limiter).connect(this.master).connect(context.destination);
    this.radio?.connect(context, limiter);
    this.refresh();
    this.takes.samples = await loadSamples(context);
    this.tell({ samples: this.takes.samples });
    // The voices of the Chiendent are computed here, and only played from here: the synthesizer has no use for them.
    const pause = () => new Promise<void>((done) => setTimeout(done, 0));
    void grownSamples(context.sampleRate, pause).then((grown) => { this.takes.samples = { ...this.takes.samples, ...grown }; });
    this.ready = true;
  }

  /** Asleep when the tab is hidden: the game is paused there. */
  private refresh(): void {
    if (!this.context || !this.gain) return;
    this.radio?.setActive(!document.hidden);
    if (document.hidden) void this.context.suspend();
    else void this.context.resume();
    this.gain.gain.setTargetAtTime(this.hushed ? 0 : VOLUME * this.volume ** 1.5, this.context.currentTime, 0.05);
  }
}
