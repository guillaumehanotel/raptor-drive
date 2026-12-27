import { bench, render, ride } from './benchmark';
import type { Landscape } from './landscape';
import type * as THREE from 'three';

/** Scale along each axis: the GPU cost grows with it, the rest of the page stays sharp. */
export type ResolutionChoice = 'auto' | '1' | '0.75' | '0.5';
export const RESOLUTION_CHOICES: ResolutionChoice[] = ['auto', '1', '0.75', '0.5'];
const STORAGE_KEY = 'raptor-drive:resolution';
const STEPS = [1, 0.85, 0.7, 0.6, 0.5];
const SLOW = 1 / 45; // s per frame: above this on average, draw fewer pixels
const FAST = 1 / 55; // s per frame: under this, try more pixels again
/** s of the graphics card per frame. Above the first, it cannot keep the pace by itself; it gets more pixels if it stays under the second. */
const CARD = { most: 0.0167, room: 0.0155 };
const FIXED = 0.2; // share of that time which does not depend on the pixels
const ENOUGH = 5; // times given by the card in a window, to rely on them
const WINDOW = 1; // s over which frames are averaged
const SETTLE = 2; // s after a change before judging again (the new size must be allocated and warm)
const SETTLE_EFFECTS = 0.35; // s, discard measurements still in flight, no canvas or texture to resize
const PATIENCE = [4, 20, 60]; // s of fast frames before going back up to a step that was already too slow, then more and more

/**
 * Lowers the drawn resolution when the frames take too long, raises it back when they leave room.
 * The browser stretches the picture over the whole canvas.
 *
 * Fewer pixels only help the graphics card. When the browser says how long it works, that alone decides: a frame that
 * waits for the processor would take as long in a blurred picture. Otherwise the pace of the frames has to do.
 */
export class Resolution {
  choice: ResolutionChoice;
  private step = 0;
  private sum = 0;
  private count = 0;
  private wait = SETTLE;
  private fastFor = 0;
  private readonly card: number[] = [];
  private readonly failures = STEPS.map(() => 0);
  private readonly attempts: number[] = []; // how often each group of effects has exceeded the budget

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    private readonly onChange: (scale: number) => void = () => {},
    private readonly landscape?: Landscape,
  ) {
    const stored = localStorage.getItem(STORAGE_KEY) as ResolutionChoice | null;
    this.choice = bench || ride ? String((bench ?? ride)!.scale) as ResolutionChoice : stored && RESOLUTION_CHOICES.includes(stored) ? stored : 'auto';
    this.apply();
  }

  get scale(): number {
    return this.choice === 'auto' ? STEPS[this.step] : Number(this.choice);
  }

  set(choice: ResolutionChoice): void {
    this.choice = choice;
    localStorage.setItem(STORAGE_KEY, choice);
    this.step = 0;
    this.fastFor = 0;
    this.attempts.length = 0;
    this.failures.fill(0);
    this.landscape?.limit(0);
    this.apply();
  }

  /** This many pixels on the long side, for one picture; null: back to the choice of the player. */
  hold(long: number | null): void {
    if (long === null) return this.apply();
    this.renderer.setPixelRatio(long / Math.max(window.innerWidth, window.innerHeight));
  }

  /** The time the graphics card took for a frame, in s, known a few frames later. Some browsers never say. */
  drawn(seconds: number): void {
    if (this.choice === 'auto' && this.wait <= 0) this.card.push(seconds);
  }

  /** Once per drawn frame, with the real time since the previous one. */
  update(elapsed: number): void {
    if (this.choice !== 'auto' || elapsed <= 0 || document.hidden) return;
    if ((this.wait -= elapsed) > 0) return;
    // A single reflection update or a tab switch should not lower the scale.
    this.sum += Math.min(elapsed, 0.1);
    this.count++;
    if (this.sum < WINDOW) return;
    const mean = this.sum / this.count, { step, scale, landscape } = this, last = STEPS.length - 1;
    const card = this.card.length < ENOUGH ? null : this.card.sort((a, b) => a - b)[this.card.length >> 1];
    this.clear();
    /** What a frame would take at another size: at least that on the way down, for a part of it does not depend on the pixels. */
    const at = (other: number, fixed = 0) => (card ?? mean) * (fixed + (1 - fixed) * (STEPS[other] / scale) ** 2);
    if (mean > SLOW && step < last && (card === null || card > CARD.most)) {
      // Try the lightest sacrifice first. A severely overloaded card cannot wait through several trials.
      if (landscape?.limit(landscape.reduced + 1)) {
        this.fastFor = 0;
        if ((card ?? mean) < 0.05) {
          this.wait = SETTLE_EFFECTS;
          return;
        }
        landscape.limit(Infinity);
      }
      // Far over budget, even the next size would be too slow: skip it, retest it on recovery.
      const enough = STEPS.findIndex((_, k) => k > step && at(k) <= (card === null ? SLOW * 1.5 : CARD.most));
      this.failures[step]++;
      this.move(Math.min(enough < 0 ? last : enough, card === null ? step + 2 : last) - step);
    } else if (step > 0 && (card === null ? mean < FAST : at(step - 1, FIXED) < CARD.room)) {
      this.fastFor += WINDOW;
      const above = this.failures[step - 1];
      if (this.fastFor >= PATIENCE[Math.min(above, PATIENCE.length - 1)]) this.move(-1);
    } else if (step === 0 && landscape?.reduced && mean < FAST && (card === null || card < CARD.room * 0.9)) {
      // Restore sharpness first, then clouds, then blowing sand. Each unsuccessful trial makes the next one rarer.
      this.fastFor += WINDOW;
      const group = landscape.reduced - 1, attempts = this.attempts[group] ?? 0;
      if (this.fastFor >= PATIENCE[Math.min(attempts, PATIENCE.length - 1)]) {
        landscape.limit(group);
        this.attempts[group] = attempts + 1;
        this.fastFor = 0;
        this.wait = SETTLE_EFFECTS;
      }
    } else this.fastFor = 0;
  }

  private move(by: number): void {
    this.step += by;
    this.fastFor = 0;
    this.apply();
  }

  private apply(): void {
    this.renderer.setPixelRatio((bench || ride ? 1 : Math.min(window.devicePixelRatio, 2)) * (render.sharpen ? 1 : this.scale));
    this.clear();
    this.wait = SETTLE;
    this.onChange(this.scale);
  }

  private clear(): void {
    this.sum = this.count = 0;
    this.card.length = 0;
  }
}
