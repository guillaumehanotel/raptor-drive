import type { Arena, Part } from '../labs/contract';

/** One line at a time, each for as long as it takes to read it. */
export class Talk implements Part {
  private readonly queue: { who: string; text: string }[] = [];
  private left = 0;
  constructor(private readonly arena: Arena) { arena.add(this); }
  say(who: string, text: string): void { this.queue.push({ who, text }); }
  hush(): void { this.queue.length = 0; this.left = 0; }
  get busy(): boolean { return this.left > 0 || this.queue.length > 0; }
  update(dt: number): void {
    if ((this.left -= dt) > 0) return;
    const next = this.queue.shift();
    if (!next) return;
    const time = 1.8 + next.text.length * 0.052;
    this.left = time + 0.35;
    this.arena.say(`${next.who} : ${next.text}`, time);
  }
}
