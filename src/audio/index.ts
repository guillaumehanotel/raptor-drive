import type { RadioPlayer } from '../radio/player';
import { Takes } from './impacts';
import { loadSamples } from './samples';
import type { Hit, Telemetry } from './synth';
import workletUrl from './synth.worklet.ts?worker&url';

const VOLUME_KEY = 'raptor-drive:truck-volume';
const VOLUME = 0.68; // leaves room for the radio
const GROAN_LEVEL = 0.55;
const FLESH_LEVEL = 1.7;
const CRY_LEVEL = 0.5;
const CRY_ODDS = 0.35; // one body in three cries out

/** Runs the synthesizer on the audio thread and feeds it from the game. */
export class GameAudio {
  /** 0..1, of the truck alone: the radio has its own. */
  volume: number;
  private context: AudioContext | null = null;
  private node: AudioWorkletNode | null = null;
  private gain: GainNode | null = null;

  constructor(private readonly radio: RadioPlayer | null) {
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

  setVolume(volume: number): void {
    this.volume = volume;
    localStorage.setItem(VOLUME_KEY, String(volume));
    this.refresh();
  }

  update(telemetry: Telemetry, hits: Hit[]): void {
    this.node?.port.postMessage({ telemetry, hits });
  }

  private readonly effects = new Set<AudioBufferSourceNode>();
  private readonly takes = new Takes(Math.random);

  stopZombieSounds() {
    for (const voice of this.effects) voice.stop();
    this.effects.clear();
  }

  /** A body thrown aside, sometimes with a cry, or the groan of a walker nearby. */
  zombieSound(hit: boolean, local: {x: number; z: number}, strength: number) {
    const distance = Math.max(1, Math.hypot(local.x, local.z));
    const pan = -local.x / distance;
    if (!hit) return this.playZombie('groan', GROAN_LEVEL / (1 + distance / 7), pan);
    this.playZombie('flesh', FLESH_LEVEL * (0.46 + 0.54 * strength), pan);
    if (Math.random() < CRY_ODDS) this.playZombie('pain', CRY_LEVEL, pan, 0.06);
  }

  private playZombie(kind: 'groan' | 'flesh' | 'pain', level: number, side: number, delay = 0): void {
    const ctx = this.context;
    if (!ctx || !this.gain || this.effects.size >= 8) return;
    const take = this.takes.pick(kind);
    if (!take) return;
    const buffer = ctx.createBuffer(1, take.length, ctx.sampleRate);
    buffer.getChannelData(0).set(take);
    const voice = ctx.createBufferSource();
    voice.buffer = buffer;
    voice.playbackRate.value = 0.86 + Math.random() * 0.26;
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
    this.gain = context.createGain();
    this.gain.gain.value = 0;
    // The engine and the music together may exceed what the sound card takes.
    const limiter = new DynamicsCompressorNode(context, { threshold: -3, knee: 0, ratio: 20, attack: 0.002, release: 0.15 });
    this.node.connect(this.gain).connect(limiter).connect(context.destination);
    this.radio?.connect(context, limiter);
    this.refresh();
    this.takes.samples = await loadSamples(context);
    this.node.port.postMessage({ samples: this.takes.samples });
  }

  /** Asleep when the tab is hidden: the game is paused there. */
  private refresh(): void {
    if (!this.context || !this.gain) return;
    this.radio?.setActive(!document.hidden);
    if (document.hidden) void this.context.suspend();
    else void this.context.resume();
    this.gain.gain.setTargetAtTime(VOLUME * this.volume ** 1.5, this.context.currentTime, 0.05);
  }
}
