import { bench, render, ride } from './benchmark';
import type * as THREE from 'three';

/** Scale along each axis: the GPU cost grows with it, the rest of the page stays sharp. */
export type ResolutionChoice = 'auto' | '1' | '0.75' | '0.5';
export const RESOLUTION_CHOICES: ResolutionChoice[] = ['auto', '1', '0.75', '0.5'];
const STORAGE_KEY = 'raptor-drive:resolution';
const STEPS = [1, 0.85, 0.7, 0.6, 0.5];
const SLOW = 1 / 45; // s per frame: above this on average, draw fewer pixels
const FAST = 1 / 55; // s per frame: under this, try more pixels again
const WINDOW = 1; // s over which frames are averaged
const SETTLE = 2; // s after a change before judging again (the new size must be allocated and warm)
const PATIENCE = [4, 20, 60]; // s of fast frames before going back up to a step that was already too slow, then more and more

/**
 * Lowers the drawn resolution when the frames take too long, raises it back when they leave room.
 * The browser stretches the picture over the whole canvas.
 */
export class Resolution {
  choice: ResolutionChoice;
  private step = 0;
  private sum = 0;
  private count = 0;
  private wait = SETTLE;
  private fastFor = 0;
  private readonly failures = STEPS.map(() => 0);

  constructor(private readonly renderer: THREE.WebGLRenderer, private readonly onChange: (scale: number) => void = () => {}) {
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
    this.failures.fill(0);
    this.apply();
  }

  /** Once per drawn frame, with the real time since the previous one. */
  update(elapsed: number): void {
    if (this.choice !== 'auto' || elapsed <= 0 || document.hidden) return;
    if ((this.wait -= elapsed) > 0) return;
    // A single reflection update or a tab switch should not lower the scale.
    this.sum += Math.min(elapsed, 0.1);
    this.count++;
    if (this.sum < WINDOW) return;
    const mean = this.sum / this.count;
    this.sum = this.count = 0;
    if (mean > SLOW && this.step < STEPS.length - 1) {
      this.failures[this.step]++;
      this.fastFor = 0;
      // When far over budget, even the next size would be too slow at a
      // purely pixel-bound cost. Skip it on the way down, retest on recovery.
      const ratio = STEPS[this.step + 1] / this.scale;
      this.move(this.step + 2 < STEPS.length && mean * ratio * ratio > SLOW * 1.5 ? 2 : 1);
    } else if (mean < FAST && this.step > 0) {
      this.fastFor += WINDOW;
      const above = this.failures[this.step - 1];
      if (this.fastFor >= PATIENCE[Math.min(above, PATIENCE.length - 1)]) this.move(-1);
    } else this.fastFor = 0;
  }

  private move(by: number): void {
    this.step += by;
    this.fastFor = 0;
    this.apply();
  }

  private apply(): void {
    this.renderer.setPixelRatio((bench || ride ? 1 : Math.min(window.devicePixelRatio, 2)) * (render.sharpen ? 1 : this.scale));
    this.sum = this.count = 0;
    this.wait = SETTLE;
    this.onChange(this.scale);
  }
}
