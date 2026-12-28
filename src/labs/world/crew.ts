import type { Point, RealmConfig, Route, Speeds, Style } from '../../realm';
import type { Facts, Order, Reply, Sheet } from './worker';

const TILE = 128; // points a side
const LOOKS: Style[] = ['relief', 'heights'];
export { TILE };

/** The threads which know the realm: one finds the places and answers, the others paint. */
export class Crew {
  /** Painted squares by name, the oldest first. */
  readonly tiles = new Map<string, ImageBitmap>();
  sheet: Sheet | null = null;
  onSheet: (sheet: Sheet) => void = () => {};
  /** Every place is known: the map can be opened elsewhere. */
  onClosed: (config: RealmConfig) => void = () => {};
  onTile: () => void = () => {};
  onFail: (why: string) => void = () => {};
  private id = 0;
  private asked = 0;
  private readonly head = this.hire();
  private readonly painters: { worker: Worker; busy: number }[];
  private readonly wanted = new Map<string, Extract<Order, { do: 'tile' }>>();
  private readonly doing = new Set<string>();
  private readonly answers = new Map<number, (reply: Reply) => void>();
  private ready = false;

  constructor(most = 6) {
    this.painters = Array.from({ length: Math.max(1, Math.min(most, (navigator.hardwareConcurrency || 4) - 2)) }, () => ({ worker: this.hire(), busy: 0 }));
  }

  private hire(): Worker {
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<Reply>) => void this.hear(data, worker);
    worker.onerror = (e) => this.onFail(e.message);
    return worker;
  }

  open(config: RealmConfig): void {
    this.id++;
    this.ready = false;
    this.wanted.clear();
    this.doing.clear();
    this.answers.clear();
    for (const p of this.painters) p.busy = 0;
    this.send(this.head, { do: 'open', id: this.id, config, survey: true });
  }
  private send(worker: Worker, order: Order): void { worker.postMessage(order); }

  private async hear(reply: Reply, worker: Worker): Promise<void> {
    if (reply.id !== this.id) return;
    if (reply.do === 'closed') {
      for (const image of this.tiles.values()) image.close();
      this.tiles.clear();
      for (const p of this.painters) this.send(p.worker, { do: 'open', id: this.id, config: reply.config, survey: false });
      this.ready = true;
      this.onClosed(reply.config);
      this.onTile();
    } else if (reply.do === 'sheet') { this.sheet = reply.sheet; this.onSheet(reply.sheet); } else if (reply.do === 'failed') this.onFail(reply.why);
    else if (reply.do === 'tile') {
      const painter = this.painters.find((p) => p.worker === worker);
      if (painter) painter.busy--;
      this.doing.delete(reply.key);
      const image = await createImageBitmap(new ImageData(reply.image, reply.size, reply.size));
      if (reply.id !== this.id) return image.close();
      if (this.tiles.size > 700) { const [oldest, old] = this.tiles.entries().next().value!; old.close(); this.tiles.delete(oldest); }
      this.tiles.set(reply.key, image);
      this.feed();
      this.onTile();
    } else { this.answers.get(reply.ask)?.(reply); this.answers.delete(reply.ask); }
  }

  /** What the view would like to see, the most useful first. What it no longer wants is forgotten. */
  want(list: { key: string; x: number; z: number; step: number; style: Style }[]): void {
    this.wanted.clear();
    for (const { key, ...rest } of list) if (!this.tiles.has(key) && !this.doing.has(key)) this.wanted.set(key, { do: 'tile', id: this.id, key, size: TILE, ...rest });
    this.feed();
  }
  get idle(): boolean { return this.ready && !this.wanted.size && !this.doing.size; }

  private feed(): void {
    if (!this.ready) return;
    for (const [key, order] of this.wanted) {
      const free = this.painters.reduce((a, b) => (b.busy < a.busy ? b : a));
      if (free.busy > 1) return;
      free.busy++;
      this.wanted.delete(key);
      this.doing.add(key);
      this.send(free.worker, order);
    }
  }

  route(from: Point, to: Point, speeds: Speeds): Promise<{ road: Route | null; land: Route | null }> {
    return new Promise((done) => { const ask = ++this.asked; this.answers.set(ask, (r) => { if (r.do === 'route') done(r); }); this.send(this.head, { do: 'route', id: this.id, ask, from, to, speeds }); });
  }
  inspect(at: Point): Promise<Facts> {
    return new Promise((done) => { const ask = ++this.asked; this.answers.set(ask, (r) => { if (r.do === 'inspect') done(r.facts); }); this.send(this.head, { do: 'inspect', id: this.id, ask, at }); });
  }

  static style(name: string): Style { return LOOKS.includes(name as Style) ? name as Style : 'relief'; }
}
