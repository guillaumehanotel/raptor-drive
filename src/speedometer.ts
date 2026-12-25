import { polar, svg } from './svg';

// Degrees clockwise from the top. The gear badge closes the dial after the red line.
const START = -128;
const END = 92;
const WARN = 0.935; // of the red line: the lit ticks beat, a gear is about to change...
const LIMIT = 0.995; // ...then they all turn red
// Around forty ticks, whether the dial ends at 3 000 or at 12 000 rpm: [up to this many thousands, ticks for each].
const DENSITY = [[3, 12], [5, 8], [7, 6], [9, 5], [Infinity, 4]];

/** Wrap-around rev counter with the speed in the middle. */
export class Speedometer {
  /** Each one twice, unlit and lit: only one of the two shows. */
  private readonly ticks: SVGElement[][] = [];
  private readonly dial: SVGSVGElement;
  private readonly speed: HTMLElement;
  private readonly gear: HTMLElement;
  private readonly revs: HTMLElement; // the same counter as a strip, on a touch screen
  private lit = -1;

  private readonly face: SVGElement[]; // unlit, lit, numbers
  private redline = 0;
  private max = 0;

  constructor(private readonly root: HTMLElement) {
    this.dial = root.querySelector('svg')!;
    this.speed = root.querySelector('#speed')!;
    this.gear = root.querySelector('#gear')!;
    this.revs = root.querySelector('#revs i')!;
    // The lit ticks beat together: one group to animate, not forty lines.
    this.face = ['unlit', 'lit', 'numbers'].map((name) => svg('g', { class: name }, this.dial));
  }

  /** A dial cut for one engine, with some room after its red line. */
  private fit(redline: number): void {
    this.redline = redline;
    const thousands = Math.ceil((redline * 1.07) / 1000), dense = DENSITY.find(([up]) => thousands <= up)![1], count = thousands * dense;
    this.max = thousands * 1000;
    this.lit = -1;
    this.ticks.length = 0;
    const [unlit, lit, numbers] = this.face;
    for (const group of this.face) group.replaceChildren();
    for (let i = 0; i <= count; i++) {
      const angle = START + ((END - START) * i) / count;
      const major = i % dense === 0;
      const [[x1, y1], [x2, y2]] = [polar(angle, major ? 108 : 114), polar(angle, 128)];
      const high = (i / count) * this.max >= redline;
      this.ticks.push([unlit, lit].map((group) => svg('line', { x1, y1, x2, y2, class: `${major ? 'major' : ''}${high ? ' high' : ''}` }, group)));
      if (!major) continue;
      const [x, y] = polar(angle, 94);
      svg('text', { x, y: y + 5, class: high ? 'high' : '' }, numbers).textContent = String(i / dense);
    }
    this.root.style.setProperty('--redline', `${((100 * redline) / this.max).toFixed(1)}%`);
  }

  update(speed: number, rpm: number, redline: number, gear: string, boosted = false): void {
    if (redline !== this.redline) this.fit(redline);
    const kmh = String(Math.abs(Math.round(speed * 3.6)));
    if (this.speed.textContent !== kmh) this.speed.textContent = kmh;

    const before = this.gear.textContent;
    if (before !== gear) {
      this.gear.textContent = gear;
      if (before && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const from = Number(gear) < Number(before) ? -60 : 60;
        this.gear.animate([{ translate: `0 ${from}%`, opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 170, easing: 'ease-out' });
      }
    }

    const last = this.ticks.length - 1, lit = Math.round((Math.min(rpm, this.max) / this.max) * last);
    if (lit !== this.lit) {
      this.ticks.forEach((pair, i) => pair.forEach((tick) => tick.classList.toggle('on', i <= lit)));
      this.revs.style.clipPath = `inset(0 ${(100 - (100 * lit) / last).toFixed(1)}% 0 0)`;
      this.lit = lit;
    }
    this.dial.classList.toggle('warn', rpm > WARN * redline);
    this.dial.classList.toggle('limit', rpm > LIMIT * redline);
    this.root.classList.toggle('redline', rpm > LIMIT * redline);
    this.root.classList.toggle('boosted', boosted);
  }
}
