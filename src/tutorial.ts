import { bench } from './benchmark';
import { engrave } from './help-drawings';
import type { DriveInput } from './input';
import { TOUCH_ICONS } from './touch';

const STORAGE_KEY = 'raptor-drive:tutorial';
const PAUSE = 0.6; // s between two lessons
const TURNING = 0.5; // s
const LAST_TIME = 8; // s the last one stays when nobody presses the key
const ALONE = 40; // s of lessons, after which they no longer have the screen for themselves

interface State { speed: number; input: DriveInput }

/** Text with keys between brackets: on the keyboard, on a gamepad, on a touch screen. */
const DEVICES = ['keys', 'buttons', 'touches'];
const LESSONS: [string, string, string][] = [
  ['Maintenez [↑] pour avancer', 'Maintenez [RT] pour avancer', 'Maintenez [throttle] pour avancer'],
  ['Utilisez [←] et [→] pour tourner', 'Penchez le [stick gauche] pour tourner', 'Glissez l’autre pouce vers [←] ou [→] pour tourner'],
  ['Maintenez [↓] pour freiner', 'Maintenez [LT] pour freiner', 'Maintenez [reverse] pour freiner'],
  ['En cas de problème, appuyez sur [R] pour remettre le véhicule sur ses roues', 'En cas de problème, appuyez sur [Y] pour remettre le véhicule sur ses roues', 'En cas de problème, touchez [help] puis « Replacer le véhicule »'],
];

/** The first drive: one thing to do at a time, each gone once it is done. Seen once. */
export class Tutorial {
  private step = localStorage.getItem(STORAGE_KEY) || bench ? LESSONS.length : 0;
  private written = -1;
  private time = 0; // s spent doing what is asked
  private fastest = 0;
  private pause = 1; // s
  private taught = 0; // s since the first one
  private readonly element = document.querySelector<HTMLElement>('#lesson')!;

  /** One lesson at a time: nothing else is suggested. Not for ever, some never touch the brakes. */
  get teaching(): boolean { return this.step < LESSONS.length && this.taught < ALONE; }

  /** Once per drawn frame on the road. `aside`: something more urgent is written. */
  update({ speed, input }: State, dt: number, aside: boolean): void {
    if (this.step >= LESSONS.length) return;
    this.pause -= dt;
    this.taught += dt;
    if (this.pause <= 0) this.write();
    this.element.hidden = aside || this.pause > 0;
    if (this.pause > 0) return;

    const moving = Math.abs(speed);
    this.fastest = Math.max(this.fastest, moving);
    const doing = [input.throttle > 0.3 && speed > 4, Math.abs(input.steer) > 0.3 && moving > 2, input.reverse > 0.3, !aside][this.step];
    if (doing) this.time += dt;
    const done = [this.time > 0, this.time > TURNING, this.time > 0.3 && moving < 0.6 * this.fastest, this.time > LAST_TIME][this.step];
    if (done) this.next();
  }

  /** The vehicle was put back on its wheels. */
  rescued(): void {
    if (this.step === LESSONS.length - 1) this.next();
  }

  private next(): void {
    this.step++;
    this.time = this.fastest = 0;
    this.pause = PAUSE;
    this.element.hidden = true;
    if (this.step === LESSONS.length) localStorage.setItem(STORAGE_KEY, 'done');
  }

  private write(): void {
    if (this.written === this.step) return;
    this.written = this.step;
    this.element.replaceChildren(...LESSONS[this.step].map((text, i) => {
      const line = document.createElement('span');
      line.className = DEVICES[i];
      line.append(...text.split(/[[\]]/).map((part, n) => {
        if (n % 2 === 0) return part;
        const key = document.createElement('kbd');
        if (part in TOUCH_ICONS) key.innerHTML = TOUCH_ICONS[part as keyof typeof TOUCH_ICONS];
        else engrave(key, part);
        return key;
      }));
      return line;
    }));
  }
}
