import type { Packed } from '../architecture/clay/pack';
import type { Design } from './design';

export interface Forged { built: Packed; ms: number }
interface Order { id: number; design: Design; far: boolean; done(one: Forged): void; fail(error: Error): void }

/** Sculpts several buildings at once, each on a thread of its own, and keeps the last ones: going back to one costs nothing. */
export class Forge {
  private readonly all: Worker[] = [];
  private readonly idle: Worker[] = [];
  private readonly queue: Order[] = [];
  private readonly busy = new Map<Worker, Order>();
  private readonly kept = new Map<string, Promise<Forged>>();
  private next = 0;
  constructor(count = Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 4) - 2)), private readonly most = 24) {
    for (let k = 0; k < count; k++) {
      const worker = new Worker(new URL('./sculpt.worker.ts', import.meta.url), { type: 'module' });
      // It waits for its simplifier before it listens, and what is sent meanwhile is lost: it says when.
      worker.onmessage = ({ data }: MessageEvent<'ready' | (Forged & { error?: string })>) => { if (data === 'ready') { this.free(worker); return; } const order = this.busy.get(worker); this.free(worker); if (data.error) order?.fail(new Error(data.error)); else order?.done(data); };
      worker.onerror = (e) => { const order = this.busy.get(worker); this.free(worker); order?.fail(new Error(e.message)); };
      this.all.push(worker);
    }
  }
  private free(worker: Worker): void { this.busy.delete(worker); this.idle.push(worker); this.go(); }
  private go(): void {
    while (this.idle.length && this.queue.length) { const worker = this.idle.pop()!, order = this.queue.shift()!; this.busy.set(worker, order); worker.postMessage({ id: order.id, design: order.design, far: order.far }); }
  }
  make(design: Design, far = false): Promise<Forged> {
    const key = JSON.stringify([design, far]), known = this.kept.get(key);
    if (known) { this.kept.delete(key); this.kept.set(key, known); return known; }
    const one = new Promise<Forged>((done, fail) => { this.queue.push({ id: this.next++, design, far, done, fail }); this.go(); });
    this.kept.set(key, one);
    one.catch(() => this.kept.delete(key));
    if (this.kept.size > this.most) this.kept.delete(this.kept.keys().next().value!);
    return one;
  }
  /** What nobody waits for any more is not begun. */
  forget(): void { for (const order of this.queue.splice(0)) { order.fail(new Error('abandonné')); } }
  dispose(): void { this.forget(); for (const worker of this.all) worker.terminate(); }
}
