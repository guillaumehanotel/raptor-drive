import type { Arena, Part } from '../labs/contract';

/** One line at a time, each for as long as it takes to read it. */
export class Talk implements Part {
  private queue: { who: string; text: string; age: number; stays: boolean }[] = [];
  private left = 0;
  constructor(private readonly arena: Arena) { arena.add(this); }
  /** What waited too long is about something already done: it is dropped, unless it `stays`. */
  say(who: string, text: string, stays = false): void { this.queue.push({ who, text, age: 0, stays }); }
  hush(): void { this.queue.length = 0; this.left = 0; }
  get busy(): boolean { return this.left > 0 || this.queue.length > 0; }
  update(dt: number): void {
    for (const one of this.queue) one.age += dt;
    if ((this.left -= dt) > 0) return;
    this.queue = this.queue.filter((one) => one.stays || one.age < 5);
    const next = this.queue.shift();
    if (!next) return;
    const time = 1.8 + next.text.length * 0.052;
    this.left = time + 0.35;
    this.arena.say(`${next.who} : ${next.text}`, time);
  }
}
