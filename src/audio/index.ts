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

  private readonly effects = new Set<AudioBufferSourceNode>();
  private readonly soundBuffers = new Map<boolean, AudioBuffer>();

  stopZombieSounds() {
    for (const voice of this.effects) voice.stop();
    this.effects.clear();
  }

  /** Filtered noise and a falling pitch for impacts, a slow voiced rasp for nearby walkers. */
  zombieSound(hit: boolean, local: {x: number; z: number}, strength: number) {
    const ctx = this.context;
    if (!ctx || !this.gain || this.effects.size >= 6) return;
    let buffer = this.soundBuffers.get(hit);
    if (!buffer) {
      buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * (hit ? 0.39 : 1.55)), ctx.sampleRate);
      const samples = buffer.getChannelData(0);
      let phase = 0, hiss = 0;
      for (let i = 0; i < samples.length; i++) {
        const t = i / ctx.sampleRate;
        hiss += ((Math.random() * 2 - 1) - hiss) * (hit ? 0.4 : 0.13);
        const pitch = hit ? 54 + 145 * Math.exp(-32*t) : 87 + 9*Math.sin(5*t) + 2*Math.sin(38*t);
        phase += 2 * Math.PI * pitch / ctx.sampleRate;
        samples[i] = hit
          ? Math.sin(phase) * Math.exp(-22*t) + hiss * (1 + Math.sin(104*t)) * Math.exp(-10*t)
          : Math.sin(Math.PI * i / samples.length) ** 2 * (0.25*Math.sin(phase) + 0.24*Math.sin(3*phase) + 0.18*Math.sin(5*phase) + hiss);
      }
      this.soundBuffers.set(hit, buffer);
    }
    const distance = Math.max(1, Math.hypot(local.x, local.z));
    const voice = ctx.createBufferSource();
    voice.buffer = buffer;
    voice.playbackRate.value = 0.86 + Math.random() * 0.26;
    const gain = ctx.createGain();
    gain.gain.value = hit ? 0.38 + strength * 0.44 : 0.36 / (1 + distance / 7);
    const pan = ctx.createStereoPanner();
    pan.pan.value = -local.x / distance;
    voice.connect(gain).connect(pan).connect(this.gain);
    voice.onended = () => { this.effects.delete(voice); voice.disconnect(); gain.disconnect(); pan.disconnect(); };
    this.effects.add(voice);
    voice.start();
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
