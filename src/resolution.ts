import type * as THREE from 'three';

/** Share of the screen's pixels drawn: the GPU cost grows with it, the rest of the page stays sharp. */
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
    this.choice = stored && RESOLUTION_CHOICES.includes(stored) ? stored : 'auto';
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
    this.sum += elapsed;
    this.count++;
    if (this.sum < WINDOW) return;
    const mean = this.sum / this.count;
    this.sum = this.count = 0;
    if (mean > SLOW && this.step < STEPS.length - 1) {
      this.failures[this.step]++;
      this.fastFor = 0;
      this.move(1);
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
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2) * this.scale);
    this.wait = SETTLE;
    this.onChange(this.scale);
  }
}
