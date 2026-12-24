/**
 * Performance journal, always on and cheap: the last minutes of frame times, every hitch with what was
 * running at that moment, and the game's notable events. F8 downloads it as JSON to send for diagnosis.
 */
type Times = Record<string, number>;
export type Context = Record<string, string | number | boolean>;

const HITCH = { ms: 25, ratio: 2 }; // a stutter: this long, and this many times the usual image
const USUAL = 0.05;        // weight of one image in the usual time
const DETAIL_MS = 5000;    // every image is kept this long after « Mode Libre »
const KEEP_DETAILS = 3000;
const KEEP_FRAMES = 7200;  // about two minutes at 60 fps
const KEEP_HITCHES = 300;
const KEEP_EVENTS = 600;
const round = (n: number) => Math.round(n * 10) / 10;

/** `other`: part of the interval outside the measured sections (browser, driver, or waiting for the screen). */
type Image = { t: number; ms: number; js: Times; other: number; gpu: Times };

export class Journal {
  private readonly start = performance.now();
  private readonly frames = new Float32Array(KEEP_FRAMES);
  private written = 0;
  private usual = 1000 / 60;
  private stutters = 0;
  private detailUntil = 0;
  private readonly details: Image[] = [];
  private readonly hitches: (Image & { context: Context; events: string[] })[] = [];
  private readonly events: { t: number; name: string; data?: unknown }[] = [];
  private readonly seconds: { t: number; fps: number; p95: number; max: number }[] = [];
  private second: number[] = [];
  private secondStart = 0;
  private readonly longTasks: { t: number; ms: number }[] = [];

  constructor(private readonly context: () => Context) {
    try {
      new PerformanceObserver(list => {
        for (const task of list.getEntries()) this.push(this.longTasks, { t: this.at(task.startTime), ms: round(task.duration) }, KEEP_EVENTS);
      }).observe({ type: 'longtask', buffered: false });
    } catch { /* not in this browser */ }
    window.addEventListener('keydown', e => {
      if (e.code !== 'F8') return;
      e.preventDefault();
      this.download();
    });
    document.addEventListener('visibilitychange', () => this.event(document.hidden ? 'onglet masqué' : 'onglet visible'));
  }

  private at(time = performance.now()) {
    return round((time - this.start) / 1000);
  }

  private push<T>(list: T[], item: T, limit: number) {
    list.push(item);
    if (list.length > limit) list.splice(0, list.length - limit);
  }

  /** Something the game did: shown next to the hitches that follow it closely. */
  event(name: string, data?: unknown): void {
    this.push(this.events, { t: this.at(), name, ...(data === undefined ? {} : { data }) }, KEEP_EVENTS);
  }

  /** Keep every image of the next seconds, stutter or not. */
  detail(): void {
    this.detailUntil = performance.now() + DETAIL_MS;
  }

  /** Time a step of the game and record it when it is long enough to matter. */
  measure<T>(name: string, run: () => T, data?: unknown, floor = 4): T {
    const begin = performance.now();
    const value = run();
    const ms = performance.now() - begin;
    if (ms >= floor) this.event(name, { ms: round(ms), ...(data as object) });
    return value;
  }

  /** One displayed image: its interval (ms), the main-thread sections and the graphics card's passes, known later. */
  frame(ms: number, js: Times, gpu: Times): void {
    if (!(ms > 0)) return;
    this.frames[this.written++ % KEEP_FRAMES] = ms;
    const now = performance.now();
    if (!this.secondStart) this.secondStart = now;
    this.second.push(ms);
    if (now - this.secondStart >= 1000) {
      const sorted = this.second.sort((a, b) => a - b);
      this.push(this.seconds, {
        t: this.at(this.secondStart), fps: round(sorted.length * 1000 / (now - this.secondStart)),
        p95: round(sorted[Math.ceil(sorted.length * 0.95) - 1]), max: round(sorted[sorted.length - 1]),
      }, 1800);
      this.second = [];
      this.secondStart = now;
    }
    const hitch = ms >= HITCH.ms && ms >= this.usual * HITCH.ratio;
    this.usual += (Math.min(ms, this.usual * HITCH.ratio) - this.usual) * USUAL;
    const detailed = now < this.detailUntil;
    if (hitch) this.stutters++;
    if (!hitch && !detailed) return;
    const t = this.at();
    const recent = this.events.filter(e => e.t >= t - ms / 1000 - 0.25).map(e => e.name);
    const sections = Object.fromEntries(Object.entries(js).filter(([, v]) => v >= 0.5).map(([k, v]) => [k, round(v)]));
    const other = round(Math.max(0, ms - Object.entries(js).reduce((sum, [k, v]) => (k.includes('.') ? sum : sum + v), 0))); // `physics.x` is part of `physics`
    const image = { t, ms: round(ms), js: sections, other, gpu };
    if (detailed) this.push(this.details, image, KEEP_DETAILS);
    if (hitch) this.push(this.hitches, { ...image, context: this.context(), events: recent }, KEEP_HITCHES);
  }

  report() {
    const count = Math.min(this.written, KEEP_FRAMES);
    const recent = Array.from({ length: count }, (_, i) => this.frames[(this.written - count + i) % KEEP_FRAMES]);
    const sorted = [...recent].sort((a, b) => a - b);
    const p = (f: number) => round(sorted[Math.ceil(sorted.length * f) - 1] ?? 0);
    const gl = document.createElement('canvas').getContext('webgl2');
    const debug = gl?.getExtension('WEBGL_debug_renderer_info');
    return {
      date: new Date().toISOString(), version: VERSION, seconds: this.at(), url: location.href,
      device: {
        userAgent: navigator.userAgent, gpu: debug ? gl!.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null,
        cores: navigator.hardwareConcurrency, memory: (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? null,
        screen: `${screen.width}×${screen.height} @${devicePixelRatio}`,
      },
      now: this.context(),
      frames: { count, p50: p(0.5), p95: p(0.95), p99: p(0.99), max: p(1), hitches: this.stutters, usual: round(this.usual) },
      hitches: this.hitches, departures: this.details, longTasks: this.longTasks, events: this.events, perSecond: this.seconds,
    };
  }

  download(): void {
    const report = this.report();
    const link = document.createElement('a');
    link.download = `raptor-perf-${report.date.slice(0, 19).replace(/[:T]/g, '-')}.json`;
    link.href = URL.createObjectURL(new Blob([JSON.stringify(report, null, 1)], { type: 'application/json' }));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
    this.toast(`Journal de performance téléchargé : ${report.hitches.length} à-coups sur ${Math.round(report.seconds)} s`);
  }

  private toast(text: string) {
    const note = document.createElement('div');
    note.textContent = text;
    note.style.cssText = 'position:fixed;left:50%;top:24px;transform:translateX(-50%);z-index:99;padding:10px 16px;'
      + 'background:#1d1a17e6;color:#f3efe6;font:600 15px "Barlow Condensed",sans-serif;border-left:3px solid #e9a33a;pointer-events:none';
    document.body.append(note);
    setTimeout(() => note.remove(), 3500);
  }
}
