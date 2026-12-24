import type * as THREE from 'three';

const ADDRESS = 'https://radio.guiguihub.ovh/play';
const HOME = 'guillaumehanotel.github.io';
const CHOICE = 'raptor-drive:statistics', SEEN = 'raptor-drive:seen';
const EVERY = 120e3; // ms between two messages
const BIN = 0.25, BINS = 800; // ms: images up to 200 ms are told apart
const FREEZE = 50; // ms

/**
 * What a visit was like, for the author of the game: no address, no identifier. The number of the visit is drawn at
 * each loading and never stored, it only lets a message replace the one before.
 */
export class Visits {
  enabled = localStorage.getItem(CHOICE) !== 'off';
  private readonly id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');
  private readonly here = location.hostname === HOME && !navigator.webdriver;
  private readonly returning = localStorage.getItem(SEEN) !== null;
  private readonly images = new Uint32Array(BINS);
  private readonly cars: Record<string, number> = {};
  private count = 0;
  private freezes = 0;
  private driving = 0; // ms
  private drives = 0;
  private loaded: number | null = null;
  private gpu: string | null = null;

  /** The menu appears. */
  open(renderer: THREE.WebGLRenderer): void {
    this.loaded = performance.now() / 1000;
    if (!this.here) return;
    const gl = renderer.getContext(), debug = gl.getExtension('WEBGL_debug_renderer_info');
    this.gpu = debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL);
    this.send();
    setInterval(() => { if (!document.hidden) this.send(); }, EVERY);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.send(); });
  }

  leave(): void {
    this.drives++;
    this.send();
  }

  /** One image at the wheel. */
  frame(ms: number, car: string): void {
    if (!(ms > 0 && ms < 1000)) return; // back from another tab
    this.images[Math.min(BINS - 1, Math.floor(ms / BIN))]++;
    this.count++;
    this.driving += ms;
    this.cars[car] = (this.cars[car] ?? 0) + ms;
    if (ms > FREEZE) this.freezes++;
  }

  set(enabled: boolean): void {
    this.enabled = enabled;
    localStorage.setItem(CHOICE, enabled ? 'on' : 'off');
  }

  /** Images per second which this share of the images reaches. */
  private pace(share: number): number | null {
    if (this.count < 100) return null;
    let left = this.count * share, bin = 0;
    while (bin < BINS - 1 && (left -= this.images[bin]) > 0) bin++;
    return Math.round(1000 / ((bin + 0.5) * BIN));
  }

  message() {
    const seconds = (ms: number) => Math.round(ms / 1000);
    return {
      id: this.id, version: VERSION, returning: this.returning, loaded: this.loaded && Math.round(this.loaded * 10) / 10,
      drives: this.drives, driving: seconds(this.driving), cars: Object.fromEntries(Object.entries(this.cars).map(([car, ms]) => [car, seconds(ms)])),
      fps: this.pace(0.5), slow: this.pace(0.95), freezes: this.freezes, gpu: this.gpu, cores: navigator.hardwareConcurrency,
      memory: (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? null,
      screen: `${screen.width}×${screen.height} @${Math.round(devicePixelRatio * 100) / 100}`,
    };
  }

  private send(): void {
    if (!this.here || !this.enabled || this.loaded === null) return;
    localStorage.setItem(SEEN, '1');
    navigator.sendBeacon(ADDRESS, JSON.stringify(this.message())); // as plain text: no question asked first
  }
}
