import type { Tank } from './tank';
import './health.css';

const NS = 'http://www.w3.org/2000/svg', WIDE = 60, HIGH = 21, GAP = 3.5;
const node = (name: string, set: Record<string, string | number>, into: Element) => { const one = document.createElementNS(NS, name); for (const key in set) one.setAttribute(key, String(set[key])); into.append(one); return one; };

/** A cactus cut open: chambers one above the other, and the water in them. */
export class WaterGauge {
  private readonly root = document.createElement('div');
  private readonly waves: SVGElement[] = [];
  private readonly cells: SVGElement[] = [];
  private flower!: SVGElement;
  private level = 0;
  private time = 0;
  private chambers = 0;

  constructor(private readonly tank: Tank) {
    this.root.id = 'water';
    this.root.setAttribute('role', 'meter');
    this.root.ariaLabel = 'Eau de Pete';
    document.body.append(this.root);
    this.build();
    this.level = tank.water;
  }

  set shown(yes: boolean) { this.root.hidden = !yes; }

  private build(): void {
    const count = this.chambers = this.tank.chambers, tall = count * (HIGH + GAP) + GAP, svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 -20 ${WIDE + 36} ${tall + 22}`);
    svg.style.height = `${tall + 22}px`;
    this.root.replaceChildren(svg);
    this.waves.length = this.cells.length = 0;
    const defs = node('defs', {}, svg), skin = 'M18 22 Q18 0 48 0 Q78 0 78 22 V' + tall + ' H18 Z';
    // Two arms, the body, then what is inside.
    node('path', { class: 'skin', d: `M20 ${tall * 0.62} H9 Q3 ${tall * 0.62} 3 ${tall * 0.54} V${tall * 0.4} M76 ${tall * 0.5} H87 Q93 ${tall * 0.5} 93 ${tall * 0.42} V${tall * 0.28}`, style: 'fill:none;stroke-width:11;stroke-linecap:round;translate:0 0' }, svg);
    node('path', { class: 'skin', d: skin }, svg);
    const inside = node('clipPath', { id: 'water-inside' }, defs);
    node('path', { d: `M22 24 Q22 4 48 4 Q74 4 74 24 V${tall - GAP} H22 Z` }, inside);
    const flesh = node('g', { 'clip-path': 'url(#water-inside)' }, svg);
    for (let i = 0; i < count; i++) { // from the bottom
      const y = tall - (i + 1) * (HIGH + GAP), cell = node('g', { class: 'cell' }, flesh), clip = node('clipPath', { id: `water-${i}` }, defs);
      node('rect', { x: 22, y, width: 52, height: HIGH, rx: 6 }, clip);
      node('rect', { class: 'dry', x: 22, y, width: 52, height: HIGH, rx: 6 }, cell);
      const wet = node('g', { 'clip-path': `url(#water-${i})` }, cell);
      this.waves.push(node('path', { class: 'wet', d: `M-30 0 q6.5 -4 13 0 t13 0 t13 0 t13 0 t13 0 t13 0 t13 0 t13 0 t13 0 t13 0 V40 H-30 Z` }, wet) as SVGElement);
      this.cells.push(cell as SVGElement);
    }
    const flower = this.flower = node('g', { class: 'flower' }, svg) as SVGElement;
    for (let i = 0; i < 5; i++) node('ellipse', { cx: 48, cy: -10, rx: 4.6, ry: 8, transform: `rotate(${-64 + i * 32} 48 0)` }, flower);
  }

  update(dt: number, drinking: boolean): void {
    const { tank } = this;
    if (tank.chambers !== this.chambers) this.build();
    this.time += dt;
    const gap = tank.water - this.level;
    this.level += gap * (1 - Math.exp(-9 * dt));
    if (Math.abs(gap) < 0.002) this.level = tank.water;
    for (let i = 0; i < this.chambers; i++) {
      const full = Math.min(1, Math.max(0, this.level - i)), y = this.chambers * (HIGH + GAP) + GAP - (i + 1) * (HIGH + GAP) + HIGH * (1 - full) + (full > 0.98 ? -5 : 0);
      const part = full > 0.02 && full < 0.98;
      if (part || this.waves[i].dataset.full !== String(full)) {
        this.waves[i].setAttribute('transform', `translate(${part ? (this.time * 26 + 9 * i) % 26 : 0} ${full < 0.02 ? 999 : y})`);
        this.waves[i].dataset.full = String(full);
      }
    }
    this.root.classList.toggle('low', tank.water <= 1.01);
    this.root.classList.toggle('hit', tank.safe > 0.85 && tank.down <= 0);
    this.root.classList.toggle('drinks', drinking);
    this.flower.classList.toggle('open', tank.water >= tank.chambers - 0.01);
    const said = tank.water.toFixed(1);
    if (this.root.ariaValueNow !== said) { this.root.ariaValueNow = said; this.root.ariaValueMin = '0'; this.root.ariaValueMax = String(tank.chambers); }
  }

  dispose(): void { this.root.remove(); }
}
