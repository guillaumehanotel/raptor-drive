import * as THREE from 'three';
import type { Built } from '../architecture/clay/pack';
import type { State } from '../cities/city';
import type { Cast, MasonAnswer, MasonOrder, Shade, TownPiece } from './mason.worker';
import type { Poses } from './places';

/** The thread that draws the places. Apart from those of the land: a house takes a second, the road cannot wait. It leaves when it has nothing to do. */
export class Mason {
  private worker: Worker | null = null;
  private next = 1;
  private rest = 0;
  /** It waits for its libraries before it listens, and what is sent meanwhile is lost: it says when. */
  private ready = false;
  private readonly orders: MasonOrder[] = [];
  private readonly wait = new Map<number, (answer: MasonAnswer) => boolean>();
  /** What was drawn once: small, and asked for again each time one comes back. */
  private readonly kept = new Map<string, Promise<Cast>>();

  private ask(order: MasonOrder, done: (answer: MasonAnswer) => boolean): void {
    clearTimeout(this.rest);
    this.wait.set(order.key, done);
    if (!this.worker) {
      this.ready = false;
      const worker = this.worker = new Worker(new URL('./mason.worker.ts', import.meta.url), { type: 'module' });
      this.worker.onerror = (error) => console.error('Canton, places', error.message);
      this.worker.onmessage = ({ data }: MessageEvent<MasonAnswer | 'ready'>) => {
        if (data === 'ready') { this.ready = true; for (const one of this.orders.splice(0)) worker.postMessage(one); return; }
        if (this.wait.get(data.key)?.(data)) this.wait.delete(data.key);
        if (!this.wait.size) this.rest = window.setTimeout(() => { this.worker?.terminate(); this.worker = null; }, 20000);
      };
    }
    if (this.ready) this.worker.postMessage(order); else this.orders.push(order);
  }
  draw(name: string, far: boolean, poses: Poses = []): Promise<Cast> {
    const id = `${name}/${far}/${poses[0] ?? ''}`;
    let one = this.kept.get(id);
    if (!one) this.kept.set(id, one = new Promise((done) => this.ask({ kind: 'draw', key: this.next++, name, far, poses }, (answer) => { if ('cast' in answer) done(answer.cast); return true; })));
    return one;
  }
  /** What a `Model` is made from, for the places that keep their own. `near`: detail of the builder. */
  walls(name: string, { x, y, z }: THREE.Vector3, heading: number, near: number): Promise<Built> {
    return new Promise((done) => this.ask({ kind: 'walls', key: this.next++, name, at: [x, y, z], heading, near }, (answer) => {
      if ('walls' in answer) { const { lamps } = answer.walls; for (const one of lamps) one.at = new THREE.Vector3(one.at.x, one.at.y, one.at.z); done(answer.walls); }
      return true;
    }));
  }
  /** A town comes piece by piece. */
  town(seed: number, state: State, piece: (one: TownPiece) => void): Promise<Shade> {
    let shade: Shade;
    return new Promise((done) => this.ask({ kind: 'town', key: this.next++, seed, state }, (answer) => { if ('piece' in answer) piece(answer.piece); else if ('shade' in answer) shade = answer.shade; else if ('done' in answer) { done(shade); return true; } return false; }));
  }
  get busy(): boolean { return this.wait.size > 0; }
  dispose(): void { clearTimeout(this.rest); this.worker?.terminate(); }
}
