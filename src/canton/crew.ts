import type { Baked } from './land';
import type { Answer, Order } from './worker';

/** The threads that build the land. Few of them: they would take the place of the images. */
export class Crew {
  private readonly hands: { worker: Worker; busy: number; /** Orders for one that does not listen yet. */ early: Order[] | null }[];
  private readonly wait = new Map<string, (answer: Answer) => void>();
  constructor(baked: Baked, count = 2) {
    this.hands = Array.from({ length: count }, () => {
      const hand = { worker: new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }), busy: 0, early: [{ kind: 'open', baked }] as Order[] | null };
      hand.worker.onmessage = ({ data }: MessageEvent<Answer>) => { if (data.kind === 'ready') { const { early } = hand; hand.early = null; for (const one of early ?? []) hand.worker.postMessage(one); return; } hand.busy--; const key = `${data.kind}/${'key' in data ? data.key : ''}`, done = this.wait.get(key); this.wait.delete(key); done?.(data); };
      hand.worker.onerror = (error) => console.error('Canton', error.message);
      return hand;
    });
  }
  /** Whether one of them has nothing to do, or nearly. */
  get idle(): boolean { return this.hands.some(({ busy }) => busy < 2); }
  ask(order: Exclude<Order, { kind: 'open' | 'sand' }>, done: (answer: Answer) => void): void {
    const hand = this.hands.reduce((a, b) => (b.busy < a.busy ? b : a));
    hand.busy++;
    this.wait.set(`${order.kind}/${'key' in order ? order.key : ''}`, done);
    if (hand.early) hand.early.push(order); else hand.worker.postMessage(order);
  }
  tell(order: Order): void { for (const { worker, early } of this.hands) if (early) early.push(order); else worker.postMessage(order); }
  dispose(): void { for (const { worker } of this.hands) worker.terminate(); }
}
