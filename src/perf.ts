import type * as THREE from 'three';
import { bench, render } from './benchmark';

type Times = Record<string, number>;
type Sample = { ms: number; js: Times; gpu: Times; calls: number; triangles: number };
type Batch = { sample: Sample; queries: [string, WebGLQuery][] };
const round = (n: number) => Math.round(n * 100) / 100;
export function stats(values: number[]) {
  values.sort((a, b) => a - b);
  const p = (fraction: number) => round(values[Math.ceil(values.length * fraction) - 1]);
  return { mean: round(values.reduce((a, b) => a + b, 0) / values.length), p50: p(0.5), p95: p(0.95), p99: p(0.99), max: p(1) };
}
function sections(frames: Sample[], key: 'gpu' | 'js') {
  const totals: Times = {};
  for (const f of frames) for (const [k, ms] of Object.entries(f[key])) totals[k] = (totals[k] ?? 0) + ms;
  return Object.fromEntries(Object.entries(totals).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, round(v / frames.length)]));
}

/** Attribute delayed GPU results to the frame that submitted them. Never wait on the driver. */
export class Perf {
  readonly enabled = !!bench || new URLSearchParams(location.search).has('perf');
  private readonly gl: WebGL2RenderingContext;
  private readonly timer: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null = null;
  private readonly panel: HTMLPreElement | null = null;
  private peakTextures = 0;
  private peakGeometries = 0;
  private readonly pool: WebGLQuery[] = [];
  private readonly pending: Batch[] = [];
  private batch?: Batch;
  private samples: Sample[] = [];
  private readonly starts: Times = {};
  private since = 0;
  private frameIndex = 0;
  /** Main-thread sections of the current image, always measured (a few clock reads) for the journal. */
  private js: Times = {};
  /** Receives every image, even without ?perf. The graphics card answers a few images later: `gpu` fills up by itself. */
  onFrame?: (ms: number, js: Times, gpu: Times) => void;
  /** Receives what the graphics card took for a whole image, a few images later, when the browser says it. */
  onCard?: (ms: number) => void;
  scale = 1;

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    this.gl = renderer.getContext() as WebGL2RenderingContext;
    this.timer = this.gl.getExtension('EXT_disjoint_timer_query_webgl2');
    if (!this.enabled) return;
    renderer.info.autoReset = false;
    this.panel = document.createElement('pre');
    this.panel.id = 'perf';
    document.body.append(this.panel);
  }

  time<T>(name: string, run: () => T): T {
    this.begin(name);
    const value = run();
    this.end(name);
    return value;
  }

  begin(name: string): void {
    this.starts[name] = performance.now();
  }

  end(name: string): void {
    const ms = performance.now() - this.starts[name];
    this.js[name] = (this.js[name] ?? 0) + ms;
    if (this.batch) this.batch.sample.js[name] = ms;
  }

  pass(name: string, draw: () => void): void {
    const section = name === 'scene' ? 'render' : name;
    if (!this.timer || !this.batch || this.pending.length >= 16) return this.time(section, draw);
    const query = this.pool.pop() ?? this.gl.createQuery();
    if (!query) return this.time(section, draw);
    this.batch.queries.push([name, query]);
    this.gl.beginQuery(this.timer.TIME_ELAPSED_EXT, query);
    try { this.time(section, draw); } finally { this.gl.endQuery(this.timer.TIME_ELAPSED_EXT); }
  }

  private poll(): void {
    const gl = this.gl;
    if (!this.timer || !this.pending.length) return;
    if (gl.getParameter(this.timer.GPU_DISJOINT_EXT)) {
      for (const batch of this.pending.splice(0)) for (const [, q] of batch.queries) gl.deleteQuery(q);
      return;
    }
    while (this.pending.length) {
      const { queries, sample } = this.pending[0];
      if (!gl.getQueryParameter(queries.at(-1)![1], gl.QUERY_RESULT_AVAILABLE)) break;
      for (const [name, q] of queries) {
        sample.gpu[name] = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
        this.pool.push(q);
      }
      this.onCard?.(Object.values(sample.gpu).reduce((sum, ms) => sum + ms, 0));
      this.pending.shift();
    }
  }

  /** The elapsed interval and draw counters belong to the previous image. */
  frame(elapsed: number): boolean {
    this.onFrame?.(elapsed * 1000, this.js, this.batch?.sample.gpu ?? {});
    this.js = {};
    if (!this.enabled) {
      if (this.batch?.queries.length) this.pending.push(this.batch);
      this.poll();
      this.batch = { sample: { ms: 0, js: {}, gpu: {}, calls: 0, triangles: 0 }, queries: [] };
      return true;
    }
    if (this.batch) {
      const { calls, triangles } = this.renderer.info.render;
      const sample = this.batch.sample;
      Object.assign(sample, { calls, triangles, ms: elapsed * 1000 });
      if (this.batch.queries.length) this.pending.push(this.batch);
      if (this.frameIndex > (bench?.warmup ?? 0) && elapsed > 0) {
        this.peakTextures = Math.max(this.peakTextures, this.renderer.info.memory.textures);
        this.peakGeometries = Math.max(this.peakGeometries, this.renderer.info.memory.geometries);
        this.samples.push(sample);
        this.since += elapsed;
      }
    }
    this.poll();
    if (bench && this.samples.length >= bench.frames) {
      this.renderer.setAnimationLoop(null);
      let retries = 60;
      const finish = () => {
        this.poll();
        if (this.pending.length && --retries) requestAnimationFrame(finish);
        else this.report();
      };
      finish();
      return false;
    }
    if (!bench && this.since >= 1) this.report();
    this.renderer.info.reset();
    if (bench && this.frameIndex % 60 === 0) {
      this.panel!.textContent = `${bench.scene} · ${this.samples.length} / ${bench.frames}`;
    }
    this.frameIndex++;
    this.batch = { sample: { ms: 0, js: {}, gpu: {}, calls: 0, triangles: 0 }, queries: [] };
    return true;
  }

  private report(): void {
    const frames = this.samples;
    const gpuFrames = frames.filter(f => 'scene' in f.gpu);
    const gpuMs = gpuFrames.length ? stats(gpuFrames.map(f => Object.values(f.gpu).reduce((a, b) => a + b, 0))) : null;
    const frameMs = stats(frames.map(f => f.ms));
    const factor = render.sharpen ? this.scale : 1;
    const width = Math.floor(this.renderer.domElement.width * factor);
    const height = Math.floor(this.renderer.domElement.height * factor);
    const passes = sections(gpuFrames, 'gpu');
    const report = {
      bench, render, frames: frames.length, fps: round(frames.length / this.since),
      frame: frameMs.mean, frameMs, gpu: gpuMs?.mean ?? null, gpuMs, gpuSamples: gpuFrames.length,
      passes,
      passMs: Object.fromEntries(Object.keys(passes).map(k =>
        [k, stats(gpuFrames.map(f => f.gpu[k] ?? 0))])),
      js: sections(frames, 'js'), scale: this.scale, width, height,
      calls: Math.round(frames.reduce((sum, f) => sum + f.calls, 0) / frames.length),
      triangles: Math.round(frames.reduce((sum, f) => sum + f.triangles, 0) / frames.length),
      ...this.renderer.info.memory, peakTextures: this.peakTextures, peakGeometries: this.peakGeometries,
    };
    Object.assign(window, { __perf: report });
    if (this.panel) this.panel.textContent = [
      `${report.fps} fps · ${report.frame} ms · ${width}×${height}`,
      `p50/95/99 ${frameMs.p50}/${frameMs.p95}/${frameMs.p99} ms`,
      `${report.calls} draws · ${report.triangles} tris`,
      `GPU ${report.gpu ?? '?'} ms · ${Math.round(report.scale * 100)} %`,
      ...Object.entries(report.passes).map(([k, v]) => `  ${k} ${v}`),
      ...Object.entries(report.js).map(([k, v]) => `JS ${k} ${v}`),
    ].join('\n');
    if (bench) {
      const link = document.createElement('a');
      link.textContent = 'Télécharger le relevé JSON';
      link.download = `raptor-${bench.scene}.json`;
      link.href = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }));
      link.style.cssText = 'pointer-events:auto;color:inherit';
      this.panel!.append('\n', link);
    }
    this.samples = [];
    this.since = 0;
  }
}
