export interface Track {
  file: string;
  artist: string;
  title: string;
  duration: number; // s
  gain: number; // dB, brings every track to the same loudness
}

export interface Station {
  name: string;
  frequency?: number; // MHz, on the tuner of the web page
  logo?: number; // version of cover.jpg, changes with the picture
  tracks: Track[];
}

export const OFF = -1;

/** Where the tracks are: the dev server locally, the Pi once the game is online (VITE_RADIO_URL, see .env.production). */
export const RADIO_URL: string = import.meta.env.VITE_RADIO_URL ?? `${import.meta.env.BASE_URL}radio/`;

const source = (path: string) => `${RADIO_URL}source/${path.split('/').map(encodeURIComponent).join('/')}`;

/** Its logo sits next to its tracks. Caches keep it for a week, so a new picture needs a new address. */
export const logoOf = (station: Station): string => `${source(`${station.name}/cover.jpg`)}?v=${station.logo ?? 0}`;

const STATION_KEY = 'raptor-drive:station';
const VOLUME_KEY = 'raptor-drive:radio-volume';
const LOUDEST = 1.5;
const STATIC = { length: 0.45, level: 0.09 }; // s, between two stations

/** Where a station is in its loop: it keeps broadcasting whether anybody listens or not. */
export function onAir(station: Station, now = Date.now() / 1000): { track: number; at: number } {
  const total = station.tracks.reduce((sum, { duration }) => sum + duration, 0);
  // Stations did not all start at the same time.
  const start = [...station.name].reduce((hash, letter) => (hash * 31 + letter.charCodeAt(0)) % 100_003, 7);
  let at = (now + start) % total;
  for (let track = 0; track < station.tracks.length; track++) {
    if (at < station.tracks[track].duration) return { track, at };
    at -= station.tracks[track].duration;
  }
  return { track: 0, at: 0 };
}

/** Looking for the track, hearing it, or unable to get it. */
export type RadioStatus = 'tuning' | 'playing' | 'lost';

/** Plays one station at a time, joining it wherever its broadcast happens to be. */
export class RadioPlayer {
  station: number;
  track = 0;
  volume: number;
  /** Another station, or the next song. */
  onChange: () => void = () => {};
  onStatus: (status: RadioStatus) => void = () => {};
  /** The crackle between two stations. */
  hissing = true;
  private readonly element = new Audio();
  private context: AudioContext | null = null;
  private level: GainNode | null = null;
  private output: AudioNode | null = null;
  private noise: AudioBuffer | null = null;
  private analyser: AnalyserNode | null = null;
  private spectrum = new Uint8Array(0);
  private loading = new AbortController();
  private active = false;
  private softness = 1;
  private ducked = 1;

  constructor(readonly stations: Station[]) {
    const name = localStorage.getItem(STATION_KEY);
    const found = stations.findIndex((s) => s.name === name);
    // The first time, the radio is on and somewhere on the dial.
    this.station = found >= 0 ? found : name === '' ? OFF : Math.floor(Math.random() * stations.length);
    const volume = Number.parseFloat(localStorage.getItem(VOLUME_KEY) ?? '');
    this.volume = volume >= 0 && volume <= 1 ? volume : 0.6;
    this.element.preload = 'auto';
    // Web Audio stays silent on a track from another origin unless it is fetched with CORS.
    this.element.crossOrigin = 'anonymous';
    if (this.station !== OFF) this.track = onAir(stations[this.station]).track;
  }

  get playing(): Track | null {
    return this.stations[this.station]?.tracks[this.track] ?? null;
  }

  connect(context: AudioContext, output: AudioNode): void {
    this.context = context;
    this.output = output;
    this.level = context.createGain();
    this.level.gain.value = 0;
    this.analyser = new AnalyserNode(context, { fftSize: 256, smoothingTimeConstant: 0.75 });
    this.spectrum = new Uint8Array(this.analyser.frequencyBinCount);
    this.level.connect(this.analyser);
    context.createMediaElementSource(this.element).connect(this.level).connect(output);
    this.noise = context.createBuffer(1, context.sampleRate * STATIC.length, context.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      const crackle = Math.random() < 0.004 ? 2.5 : 0;
      samples[i] = (Math.random() * 2 - 1) * (0.6 + crackle) * Math.sin((Math.PI * i) / samples.length);
    }
  }

  /** What is heard right now, from the basses to the trebles, each 0..1. */
  levels(count: number): number[] {
    this.analyser?.getByteFrequencyData(this.spectrum);
    return Array.from({ length: count }, (_, i) => (this.spectrum[2 ** (i + 1)] ?? 0) / 255);
  }

  /** Hidden games stop playing; the broadcast goes on meanwhile. */
  setActive(active: boolean): void {
    if (active === this.active || !this.context) return;
    this.active = active;
    if (active) this.join();
    else this.silence();
  }

  tune(station: number): void {
    if (station === this.station) return;
    this.station = station;
    localStorage.setItem(STATION_KEY, this.stations[station]?.name ?? '');
    this.track = station === OFF ? 0 : onAir(this.stations[station]).track;
    if (this.active) {
      this.hiss();
      this.join();
    }
    this.onChange();
  }

  setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, Math.round(volume * 10) / 10));
    localStorage.setItem(VOLUME_KEY, String(this.volume));
    if (!this.element.paused) this.fade(this.loudness(), 0.04);
  }

  /** Share of the chosen volume. */
  setSoftness(share: number): void {
    this.softness = share;
    if (!this.element.paused) this.fade(this.loudness(), 0.6);
  }

  /** Leaves room for a message: share of what would be heard otherwise. */
  duck(share: number): void {
    this.ducked = share;
    if (!this.element.paused) this.fade(this.loudness(), 0.25);
  }

  private join(): void {
    if (this.station === OFF) return this.silence();
    const { track, at } = onAir(this.stations[this.station]);
    this.play(track, at);
  }

  private play(track: number, at: number): void {
    const { element } = this;
    this.track = track;
    this.loading.abort();
    this.loading = new AbortController();
    const { signal } = this.loading;
    this.fade(0, 0.015);
    this.onStatus('tuning');
    element.src = source(this.playing!.file);
    element.addEventListener('loadedmetadata', () => {
      if (at > 1) element.currentTime = at;
      element.play().catch((err) => {
        if (signal.aborted) return;
        console.error('Radio refused to play', err);
        this.onStatus('lost');
      });
    }, { once: true, signal });
    element.addEventListener('playing', () => {
      this.fade(this.loudness(), 0.08);
      this.onStatus('playing');
    }, { signal });
    element.addEventListener('waiting', () => this.onStatus('tuning'), { signal });
    element.addEventListener('ended', () => {
      this.play((this.track + 1) % this.stations[this.station].tracks.length, 0);
      this.onChange();
    }, { once: true, signal });
    element.addEventListener('error', () => {
      console.error('Radio track unavailable', this.playing?.file);
      this.onStatus('lost');
    }, { once: true, signal });
  }

  private silence(): void {
    this.loading.abort();
    this.fade(0, 0.015);
    this.element.pause();
  }

  private loudness(): number {
    return LOUDEST * this.softness * this.ducked * this.volume ** 1.5 * 10 ** ((this.playing?.gain ?? 0) / 20);
  }

  private fade(to: number, time: number): void {
    if (!this.context || !this.level) return;
    this.level.gain.setTargetAtTime(to, this.context.currentTime, time);
  }

  private hiss(): void {
    const { context, output, noise } = this;
    if (!context || !output || !this.hissing) return;
    const source = new AudioBufferSourceNode(context, { buffer: noise });
    const band = new BiquadFilterNode(context, { type: 'bandpass', frequency: 1200 + Math.random() * 1800, Q: 0.7 });
    const gain = new GainNode(context, { gain: STATIC.level * this.volume });
    source.connect(band).connect(gain).connect(output);
    source.start();
  }
}
