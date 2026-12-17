import type * as THREE from 'three';

const REPORT_EVERY = 1; // s

/**
 * `?perf` in the URL: time per frame, real GPU time (when the browser gives it) and JS time per section,
 * averaged over a second, in a corner and in `window.__perf` for automated checks.
 */
export class Perf {
  readonly enabled = new URLSearchParams(location.search).has('perf');
  private readonly sections = new Map<string, number>();
  private readonly starts = new Map<string, number>();
  private readonly gl: WebGL2RenderingContext;
  private readonly timer: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null = null;
  private readonly queries: WebGLQuery[] = [];
  private query: WebGLQuery | null = null;
  private gpu = 0;
  private gpuFrames = 0;
  private frames = 0;
  private frameTime = 0;
  private since = 0;
  private readonly panel: HTMLPreElement | null = null;
  scale = 1;

  constructor(renderer: THREE.WebGLRenderer) {
    this.gl = renderer.getContext() as WebGL2RenderingContext;
    if (!this.enabled) return;
    this.timer = this.gl.getExtension('EXT_disjoint_timer_query_webgl2');
    this.panel = document.createElement('pre');
    this.panel.id = 'perf';
    document.body.append(this.panel);
  }

  /** Measures `run` as one JS section of the frame. */
  time<T>(name: string, run: () => T): T {
    if (!this.enabled) return run();
    const start = performance.now();
    const result = run();
    this.sections.set(name, (this.sections.get(name) ?? 0) + performance.now() - start);
    return result;
  }

  begin(name: string): void {
    if (this.enabled) this.starts.set(name, performance.now());
  }

  end(name: string): void {
    if (!this.enabled) return;
    this.sections.set(name, (this.sections.get(name) ?? 0) + performance.now() - (this.starts.get(name) ?? performance.now()));
  }

  /** Around everything the GPU is asked to draw in a frame. */
  gpuBegin(): void {
    if (!this.timer || this.query) return;
    this.query = this.queries.pop() ?? this.gl.createQuery()!;
    this.gl.beginQuery(this.timer.TIME_ELAPSED_EXT, this.query);
  }

  gpuEnd(): void {
    if (!this.timer || !this.query) return;
    this.gl.endQuery(this.timer.TIME_ELAPSED_EXT);
    const query = this.query;
    this.query = null;
    // The answer comes a few frames later.
    const poll = () => {
      const gl = this.gl;
      if (!gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) { requestAnimationFrame(poll); return; }
      if (!gl.getParameter(this.timer!.GPU_DISJOINT_EXT)) {
        this.gpu += gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
        this.gpuFrames++;
      }
      this.queries.push(query);
    };
    requestAnimationFrame(poll);
  }

  /** Once per drawn frame, with the time since the previous one. */
  frame(elapsed: number): void {
    if (!this.enabled) return;
    this.frames++;
    this.frameTime += elapsed;
    this.since += elapsed;
    if (this.since < REPORT_EVERY) return;
    const ms = (total: number) => Math.round((total / this.frames) * 10) / 10;
    const report = {
      fps: Math.round(this.frames / this.since),
      frame: ms(this.frameTime * 1000),
      gpu: this.gpuFrames ? Math.round((this.gpu / this.gpuFrames) * 10) / 10 : null,
      scale: this.scale,
      js: Object.fromEntries([...this.sections].sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, ms(v)])),
    };
    (window as unknown as { __perf: unknown }).__perf = report;
    this.panel!.textContent = [
      `${report.fps} fps · ${report.frame} ms`,
      `GPU ${report.gpu ?? '?'} ms · rendu ${Math.round(report.scale * 100)} %`,
      ...Object.entries(report.js).map(([k, v]) => `${k} ${v}`),
    ].join('\n');
    this.sections.clear();
    this.frames = this.frameTime = this.since = this.gpu = this.gpuFrames = 0;
  }
}
