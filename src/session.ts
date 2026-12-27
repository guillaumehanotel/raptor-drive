import { setHidden } from './svg';

const ROLLING = 3; // m/s: standing still says nothing about how the game runs
const ENOUGH = 300; // images before an average means something
const LEAST = 100; // m driven before the pause speaks of it

/** This game since the page was opened: what the pause writes, and how well it runs with the graphics chosen now. */
export class Session {
  private readonly root = document.getElementById('session')!;
  private distance = 0; // m
  private fastest = 0; // m/s
  private images = 0;
  private spent = 0; // s
  private killed = -1; // of all time, when this game started

  /** One image at the wheel. `dt`: s of the game, `real`: s since the image before. */
  drive(speed: number, dt: number, real: number): void {
    const pace = Math.abs(speed);
    this.distance += pace * dt;
    if (pace > this.fastest) this.fastest = pace;
    if (pace < ROLLING || real <= 0 || real > 1) return;
    this.images++;
    this.spent += real;
  }

  /** Images per second at the wheel, null as long as it is too early to say. */
  get pace(): number | null {
    return this.images < ENOUGH ? null : Math.round(this.images / this.spent);
  }

  /** Other graphics: what was measured before no longer counts. */
  forgetPace(): void {
    this.images = this.spent = 0;
  }

  /** `kills`: of all time. */
  begin(kills: number): void {
    if (this.killed < 0) this.killed = kills;
  }

  write(kills: number): void {
    const run = kills - this.killed, facts = [
      [(this.distance / 1000).toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), 'km parcourus'],
      [String(Math.round(this.fastest * 3.6)), 'km/h au plus vite'],
      ...(run > 0 ? [[run.toLocaleString('fr-FR'), run > 1 ? 'créatures éclatées' : 'créature éclatée']] : []),
    ];
    this.root.replaceChildren(...facts.map(([figure, what]) => {
      const item = document.createElement('li'), strong = document.createElement('b');
      strong.textContent = figure;
      item.append(strong, ` ${what}`);
      return item;
    }));
    setHidden(this.root, this.distance < LEAST);
  }
}
