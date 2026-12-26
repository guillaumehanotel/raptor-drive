import { bench, render, ride } from './benchmark';

const STORAGE_KEY = 'raptor-drive:landscape';
/** What a slow graphics card can do without: the heaps of clouds, their shadows on the ground, the sand the wind drives along it. */
const EXTRAS = ['cumulus', 'cloudShade', 'creep'] as const;

/** How much of the landscape is drawn: everything, or what costs the least. The look stays the same. */
export class Landscape {
  full: boolean;
  /** What the address asked for: the setting never brings back what it left out. */
  private readonly asked = EXTRAS.map((key) => render[key]);

  constructor() {
    // A measure decides by its address alone.
    this.full = bench || ride ? true : localStorage.getItem(STORAGE_KEY) !== 'light';
    this.apply();
    for (const radio of Array.from(document.querySelectorAll<HTMLInputElement>('input[name="landscape"]'))) {
      radio.checked = (radio.value === 'full') === this.full;
      radio.addEventListener('change', () => { if (radio.checked) this.set(radio.value === 'full'); });
    }
  }

  set(full: boolean): void {
    this.full = full;
    localStorage.setItem(STORAGE_KEY, full ? 'full' : 'light');
    this.apply();
  }

  private apply(): void {
    EXTRAS.forEach((key, n) => { render[key] = this.asked[n] && this.full; });
  }
}
