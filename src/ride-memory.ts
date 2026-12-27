import type { WebGLInfo } from 'three';

type Counters = Pick<WebGLInfo, 'memory' | 'programs'>;
type Clock = Performance & { memory?: { usedJSHeapSize: number; totalJSHeapSize: number } };
const METRICS = ['geometries', 'textures', 'programs', 'heapUsedBytes', 'heapTotalBytes'] as const;
type Metric = typeof METRICS[number];
type Point = { metres: number } & Record<Metric, number | null>;

/** Skip the first part of the road, then compare two separate groups of three readings. A single
 * heap reading just before garbage collection would say very little. Never force a collection. */
function summary(points: Point[], warmup: number, metric: Metric) {
  const known = points.filter(p => p[metric] !== null);
  if (!known.length) return null;
  const peak = known.reduce((a, b) => a[metric]! >= b[metric]! ? a : b);
  const after = known.filter(p => p.metres >= warmup);
  const median = (rows: Point[]) => rows.map(p => p[metric]!).sort((a, b) => a - b)[1];
  const settled = after.length >= 6 ? median(after.slice(0, 3)) : null;
  const end = after.length >= 6 ? median(after.slice(-3)) : null;
  return {
    start: points[0][metric], arrival: points.at(-1)![metric], peak: peak[metric], peakMetres: peak.metres,
    settled, end, delta: end !== null && settled !== null ? end - settled : null,
  };
}

/** Distance, not frame count: 201 readings at most, including both ends. These are counts of live
 * Three.js resources, not bytes of video memory. Chrome's optional JS heap estimate excludes workers. */
export class RideMemory {
  private readonly points: Point[] = [];
  private readonly step: number;
  private readonly warmup: number;
  private next = 0;

  constructor(private readonly length: number, readonly only: boolean) {
    this.step = 250 * Math.ceil(length / (200 * 250));
    this.warmup = Math.min(5000, Math.max(1000, length * 0.1));
  }

  note(at: number, info: Counters, clock: Clock = performance): void {
    if (at < this.next) return;
    const metres = Math.min(at, this.length);
    this.next = metres >= this.length ? Infinity : Math.min(this.length, (Math.floor(metres / this.step) + 1) * this.step);
    const heap = clock.memory;
    this.points.push({
      metres: Math.round(metres * 10) / 10, geometries: info.memory.geometries, textures: info.memory.textures,
      programs: info.programs?.length ?? null, heapUsedBytes: heap?.usedJSHeapSize ?? null, heapTotalBytes: heap?.totalJSHeapSize ?? null,
    });
  }

  report() {
    const metrics = Object.fromEntries(METRICS.map(key => [key, summary(this.points, this.warmup, key)]));
    return { only: this.only, stepMetres: this.step, warmupMetres: this.warmup, points: this.points, metrics };
  }
}
