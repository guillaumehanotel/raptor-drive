// Seven segments, lit from the top clockwise, the middle one last.
const SEGMENTS = ['M3 1H13L11 4H5Z', 'M14 2V14L11 12V5Z', 'M14 16V28L11 25V18Z', 'M3 29H13L11 26H5Z', 'M2 16V28L5 25V18Z', 'M2 2V14L5 12V5Z', 'M3 15L5 13.5H11L13 15L11 16.5H5Z'];
const DIGITS: Record<string, string> = {
  0: '012345', 1: '12', 2: '01346', 3: '01236', 4: '1256', 5: '02356', 6: '023456', 7: '012', 8: '0123456', 9: '012356',
};
const CELLS = 4;
const METER = 14;

export type Signal = 'off' | 'tuning' | 'on' | 'lost';
const WORDS: Record<Signal, string> = { off: '', tuning: 'TUNING', on: 'ON AIR', lost: 'SIGNAL LOST' };

/** The small screen of the car radio. */
export class Display {
  private readonly cells: SVGPathElement[][];
  private readonly dot: SVGElement;
  private readonly lights: HTMLElement[];

  constructor(private readonly host: HTMLElement) {
    const digits = host.querySelector('#digits')!;
    const cell = (i: number) => `<g transform="translate(${i * 18 + (i === CELLS - 1 ? 6 : 0)})">${SEGMENTS.map((d) => `<path d="${d}"/>`).join('')}</g>`;
    digits.innerHTML = `<svg viewBox="0 0 78 30" aria-hidden="true"><g transform="skewX(-6) translate(3)">${Array.from({ length: CELLS }, (_, i) => cell(i)).join('')}<path class="dot" d="M54.5 26H58V29.5H54.5Z"/></g></svg>`;
    this.cells = Array.from(digits.querySelectorAll('g g'), (g) => Array.from(g.querySelectorAll('path')));
    this.dot = digits.querySelector('.dot')!;
    const meter = host.querySelector('#meter')!;
    this.lights = Array.from({ length: METER }, () => meter.appendChild(document.createElement('i')));
  }

  /** A frequency in MHz, or the number of an auxiliary input. */
  show(frequency: number | null, input: number): void {
    const text = (frequency === null ? String(input) : (frequency * 10).toFixed(0)).padStart(CELLS);
    this.cells.forEach((paths, i) => paths.forEach((path, s) => path.classList.toggle('on', DIGITS[text[i]]?.includes(String(s)) ?? false)));
    this.dot.classList.toggle('on', frequency !== null);
    this.host.querySelector('#band')!.textContent = frequency === null ? 'AUX' : 'FM';
  }

  signal(signal: Signal): void {
    this.host.dataset.signal = signal;
    const status = this.host.querySelector('#status')!;
    if (status.textContent !== WORDS[signal]) status.textContent = WORDS[signal];
  }

  /** 0..1 */
  level(level: number): void {
    this.lights.forEach((light, i) => light.classList.toggle('on', level * METER > i + 0.5));
  }
}
