import { polar, svg } from './svg';

// Degrees clockwise from the top. The gear badge closes the dial after the red line.
const START = -128;
const END = 92;
const MAX_RPM = 7000;
const WARN_RPM = 5350;
const LIMIT_RPM = 5880;
const PER_THOUSAND = 6; // ticks
const TICKS = (MAX_RPM / 1000) * PER_THOUSAND;

/** Wrap-around rev counter with the speed in the middle. */
export class Speedometer {
  /** Each one twice, unlit and lit: only one of the two shows. */
  private readonly ticks: SVGElement[][] = [];
  private readonly dial: SVGSVGElement;
  private readonly speed: HTMLElement;
  private readonly gear: HTMLElement;
  private readonly revs: HTMLElement; // the same counter as a strip, on a touch screen
  private lit = -1;

  constructor(private readonly root: HTMLElement) {
    this.dial = root.querySelector('svg')!;
    this.speed = root.querySelector('#speed')!;
    this.gear = root.querySelector('#gear')!;
    this.revs = root.querySelector('#revs i')!;
    // The lit ticks beat together: one group to animate, not forty lines.
    const [unlit, lit] = ['unlit', 'lit'].map((name) => svg('g', { class: name }, this.dial));
    for (let i = 0; i <= TICKS; i++) {
      const angle = START + ((END - START) * i) / TICKS;
      const major = i % PER_THOUSAND === 0;
      const [[x1, y1], [x2, y2]] = [polar(angle, major ? 108 : 114), polar(angle, 128)];
      const high = (i / TICKS) * MAX_RPM >= WARN_RPM;
      this.ticks.push([unlit, lit].map((group) => svg('line', { x1, y1, x2, y2, class: `${major ? 'major' : ''}${high ? ' high' : ''}` }, group)));
      if (!major) continue;
      const [x, y] = polar(angle, 94);
      svg('text', { x, y: y + 5, class: high ? 'high' : '' }, this.dial).textContent = String(i / PER_THOUSAND);
    }
  }

  update(speed: number, rpm: number, gear: string, boosted = false): void {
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

    const lit = Math.round((Math.min(rpm, MAX_RPM) / MAX_RPM) * TICKS);
    if (lit !== this.lit) {
      this.ticks.forEach((pair, i) => pair.forEach((tick) => tick.classList.toggle('on', i <= lit)));
      this.revs.style.clipPath = `inset(0 ${(100 - (100 * lit) / TICKS).toFixed(1)}% 0 0)`;
      this.lit = lit;
    }
    this.dial.classList.toggle('warn', rpm > WARN_RPM);
    this.dial.classList.toggle('limit', rpm > LIMIT_RPM);
    this.root.classList.toggle('redline', rpm > LIMIT_RPM);
    this.root.classList.toggle('boosted', boosted);
  }
}
