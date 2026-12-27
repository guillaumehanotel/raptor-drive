import { bench, render, ride } from './benchmark';

const STORAGE_KEY = 'raptor-drive:landscape';
/** In the order they go. Keep the clouds and their shade together. The stones last: they save the most, and are seen the closest. */
const BANDS = [['plumes', 'mist', 'creep'], ['cumulus', 'cloudShade'], ['stones']] as const;
type Choice = 'auto' | 'full' | 'light';
const params = new URLSearchParams(location.search);
const fixed = !!(bench || ride || params.has('environment-lab') || params.get('render')?.split(',').some(key => key === 'full-detail' || key === 'reference'));

/** A manual choice is permanent. In auto the resolution controller can suspend groups, never the chosen look. */
export class Landscape {
  choice: Choice;
  /** Exclude everything the address switched off. Ignore empty steps when running against the budget. */
  private readonly bands = BANDS.map(keys => keys.filter(key => render[key])).filter(keys => keys.length);
  private suspended = 0;
  /** Told when the ground at our feet has to do without its stones: another shader, which not every machine needs. */
  onBare: () => void = () => {};
  get full(): boolean { return this.choice !== 'light' && !this.suspended; }
  get reduced(): number { return this.suspended; }

  constructor() {
    const stored = localStorage.getItem(STORAGE_KEY);
    this.choice = bench || ride ? 'full' : stored === 'light' || stored === 'full' ? stored : 'auto';
    this.apply();
    for (const radio of Array.from(document.querySelectorAll<HTMLInputElement>('input[name="landscape"]'))) {
      radio.checked = radio.value === this.choice;
      radio.addEventListener('change', () => { if (radio.checked) this.set(radio.value as Choice); });
    }
  }

  set(choice: Choice | boolean): void {
    if (bench || ride) return;
    this.choice = typeof choice === 'boolean' ? choice ? 'full' : 'light' : choice;
    this.suspended = 0;
    localStorage.setItem(STORAGE_KEY, this.choice);
    this.apply();
  }

  /** A temporary limit is never saved as the player's preference. */
  limit(groups: number): boolean {
    if (fixed || this.choice !== 'auto') return false;
    const next = Math.max(0, Math.min(this.bands.length, groups));
    if (next === this.suspended) return false;
    this.suspended = next;
    this.apply();
    return true;
  }

  private apply(): void {
    this.bands.forEach((keys, n) => {
      for (const key of keys) render[key] = this.choice !== 'light' && n >= this.suspended;
    });
    if (!render.stones) this.onBare();
  }
}
