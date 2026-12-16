import type { RadioPlayer } from '../radio/player';
import type { Hit, Telemetry } from './synth';
import workletUrl from './synth.worklet.ts?worker&url';

const VOLUME_KEY = 'raptor-drive:truck-volume';
const VOLUME = 0.68; // leaves room for the radio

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
