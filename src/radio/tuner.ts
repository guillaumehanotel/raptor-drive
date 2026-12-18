import { auxPlace, BAND, nearest, place } from './dial';

const SETTLE = 160; // ms without moving before the station under the needle is heard
const NARROW = 560; // px, fewer marks below

export interface Stop {
  name: string;
  /** MHz, or null for an auxiliary input. */
  frequency: number | null;
}

/** The strip of frequencies: shows where the radio is, and is dragged to go elsewhere. */
export class Tuner {
  onTune: (index: number) => void = () => {};
  /** The needle passes over a station without stopping yet. */
  onPass: (index: number) => void = () => {};
  private readonly places: number[];
  private readonly scale = document.createElement('div');
  private readonly needle = document.createElement('div');
  private index = 0;
  private passed = 0;
  private dragging = false;
  private settling = 0;

  constructor(private readonly host: HTMLElement, private readonly stops: Stop[]) {
    const aux = stops.filter(({ frequency }) => frequency === null).length;
    const fm = stops.length - aux;
    this.places = stops.map(({ frequency }, i) => (frequency === null ? auxPlace(i - fm, aux) : place(frequency)));
    this.scale.className = 'scale';
    this.needle.className = 'needle';
    host.append(this.scale, this.needle);
    host.setAttribute('aria-valuemin', '1');
    host.setAttribute('aria-valuemax', String(stops.length));
    new ResizeObserver(() => this.draw()).observe(host);

    host.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      host.setPointerCapture(e.pointerId);
      this.dragging = true;
      host.classList.add('dragging');
      this.drag(e);
    });
    host.addEventListener('pointermove', (e) => { if (this.dragging) this.drag(e); });
    host.addEventListener('pointerup', () => this.release(true));
    host.addEventListener('pointercancel', () => this.release(false));
    host.addEventListener('keydown', (e) => {
      const last = stops.length - 1;
      const to = { ArrowLeft: this.index - 1, ArrowDown: this.index - 1, ArrowRight: this.index + 1, ArrowUp: this.index + 1, Home: 0, End: last }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      e.stopPropagation(); // the page has its own arrows
      this.onTune(Math.min(last, Math.max(0, to)));
    });
  }

  set(index: number): void {
    this.index = index;
    const { name, frequency } = this.stops[index];
    this.host.setAttribute('aria-valuenow', String(index + 1));
    this.host.setAttribute('aria-valuetext', frequency === null ? name : `${name}, ${frequency.toFixed(1)} MHz`);
    if (!this.dragging) this.point(this.places[index]);
  }

  private point(at: number): void {
    this.needle.style.translate = `${at * this.host.clientWidth}px 0`;
  }

  private drag(e: PointerEvent): void {
    const { left, width } = this.host.getBoundingClientRect();
    const at = Math.min(1, Math.max(0, (e.clientX - left) / width));
    this.point(at);
    const under = nearest(this.places, at);
    if (under !== this.passed) this.onPass(under);
    this.passed = under;
    clearTimeout(this.settling);
    this.settling = window.setTimeout(() => this.onTune(under), SETTLE);
  }

  private release(tune: boolean): void {
    if (!this.dragging) return;
    this.dragging = false;
    this.host.classList.remove('dragging');
    clearTimeout(this.settling);
    if (tune) this.onTune(this.passed);
    this.set(this.index);
    this.onPass(this.index);
  }

  /** Redrawn for the exact width, so that every mark falls on whole pixels. */
  private draw(): void {
    const { clientWidth: width, clientHeight: height } = this.host;
    if (!width) return;
    const step = width < NARROW ? 5 : 2; // tenths of MHz
    const marks: string[] = [];
    const x = (at: number) => Math.round(at * width) + 0.5;
    const base = height - 13.5;
    for (let tenths = BAND.low * 10; tenths <= BAND.high * 10; tenths += step) {
      const whole = tenths % 10 === 0;
      const labelled = tenths % 20 === 0;
      marks.push(`<path class="${whole ? 'thick' : 'thin'}" d="M${x(place(tenths / 10))} ${base}v${labelled ? -17 : whole ? -13 : -7}"/>`);
      if (labelled) marks.push(`<text x="${x(place(tenths / 10))}" y="14">${tenths / 10}</text>`);
    }
    const first = this.stops.findIndex(({ frequency }) => frequency === null);
    if (first >= 0) {
      const middle = (this.places[first] + this.places[this.places.length - 1]) / 2;
      const split = x((place(BAND.high) + this.places[first]) / 2);
      marks.push(`<path class="groove" d="M${split} 4V${height - 4}"/><text x="${x(middle)}" y="14">AUX</text>`);
    }
    this.places.forEach((at, i) => {
      if (i >= first && first >= 0) marks.push(`<path class="thick" d="M${x(at)} ${base}v-13"/>`);
      marks.push(`<path class="stop" d="M${x(at) - 2} ${base + 4}h4v5h-4z"/>`);
    });
    this.scale.innerHTML = `<svg width="${width}" height="${height}" aria-hidden="true">${marks.join('')}</svg>`;
    this.needle.style.transition = 'none';
    this.point(this.places[this.index]);
    void this.needle.offsetWidth;
    this.needle.style.transition = '';
  }
}
