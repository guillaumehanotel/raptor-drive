import type { Tilt } from './tilt';

const STORAGE_KEY = 'raptor-drive:touch';
const DEFAULTS = { steering: 'stick', pedals: 'right', size: 100, opacity: 80 };

/** The on-screen controls as each player likes them. */
export class TouchSettings {
  private readonly choices = { ...DEFAULTS };

  constructor(private readonly tilt: Tilt) {
    const { choices } = this;
    try { Object.assign(choices, JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')); } catch { /* the usual ones */ }
    for (const name of ['steering', 'pedals'] as const) for (const radio of Array.from(document.querySelectorAll<HTMLInputElement>(`input[name="touch-${name}"]`))) {
      radio.checked = radio.value === choices[name];
      radio.addEventListener('change', () => {
        if (!radio.checked) return;
        choices[name] = radio.value;
        this.save();
        if (name === 'steering') this.wake();
      });
    }
    for (const name of ['size', 'opacity'] as const) {
      const input = document.querySelector<HTMLInputElement>(`#touch-${name}`)!, [min, max] = [Number(input.min), Number(input.max)];
      const draw = () => {
        input.style.setProperty('--value', `${((input.valueAsNumber - min) / (max - min)) * 100}%`);
        document.getElementById(`touch-${name}-value`)!.textContent = `${input.valueAsNumber} %`;
      };
      input.valueAsNumber = choices[name];
      draw();
      input.addEventListener('input', () => { choices[name] = input.valueAsNumber; draw(); this.save(); });
    }
    this.apply();
    this.wake();
  }

  /** Listens to the sensor when it steers. */
  wake(): void {
    void this.tilt.set(this.choices.steering === 'tilt');
  }

  private save(): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.choices));
    this.apply();
  }

  private apply(): void {
    const { body } = document, { pedals, size, opacity } = this.choices;
    body.classList.toggle('lefty', pedals === 'left');
    body.style.setProperty('--control-size', String(size / 100));
    body.style.setProperty('--control-opacity', String(opacity / 100));
  }
}
