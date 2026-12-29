import { type Box, type World, heightsOf, overlay, paintGround } from '../../world';

const SVG = 'http://www.w3.org/2000/svg';
export interface Point { x: number; z: number }

/**
 * The sheet of the world on the screen: the ground as an image (drawn a little at a time, coarse first), and over it
 * everything else as SVG in metres, so that a line is a thing one can take hold of. One drags to move, the wheel zooms.
 */
export class MapView {
  readonly root = document.createElement('div');
  private readonly canvas = document.createElement('canvas');
  private readonly svg = document.createElementNS(SVG, 'svg');
  private readonly drawn = document.createElementNS(SVG, 'g');
  private readonly marks = document.createElementNS(SVG, 'g');
  /** Middle of the view, and metres to the pixel. */
  x = 0; z = 0; u = 34;
  ground = 'relief';
  layers = new Set<string>();
  /** What the workshop draws over the sheet: handles, a measure, a trip. */
  decorate: (u: number) => string = () => '';
  /** What a lab draws with the sheet itself, under its marks: a town, at the scale of the view. */
  over: (u: number) => string = () => '';
  /** Pressed on the sheet. Answers true when it takes the gesture: the sheet is not moved then. */
  down: (at: Point, event: PointerEvent) => boolean = () => false;
  drag: (at: Point, event: PointerEvent) => void = () => {};
  up: (at: Point, event: PointerEvent, moved: boolean) => void = () => {};
  hover: (at: Point) => void = () => {};
  twice: (at: Point) => void = () => {};
  moved: () => void = () => {};
  private painted: { image: HTMLCanvasElement; box: Box } | null = null;
  private job = 0;
  private drawnAt = 0;
  private later = 0;

  constructor(public world: World) {
    this.root.className = 'land-map';
    this.svg.append(this.drawn, this.marks);
    this.root.append(this.canvas, this.svg);
    let held: { x: number; z: number; px: number; pz: number; taken: boolean; moved: boolean } | null = null;
    this.root.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      this.root.setPointerCapture(event.pointerId);
      const at = this.at(event);
      held = { x: event.clientX, z: event.clientY, px: this.x, pz: this.z, taken: this.down(at, event), moved: false };
    });
    this.root.addEventListener('pointermove', (event) => {
      const at = this.at(event);
      if (!held) return this.hover(at);
      if (Math.hypot(event.clientX - held.x, event.clientY - held.z) > 4) held.moved = true;
      if (held.taken) return this.drag(at, event);
      if (held.moved) { this.x = held.px - (event.clientX - held.x) * this.u; this.z = held.pz - (event.clientY - held.z) * this.u; this.frame(); this.settle(); }
    });
    const release = (event: PointerEvent) => { if (!held) return; const was = held; held = null; this.up(this.at(event), event, was.moved); };
    this.root.addEventListener('pointerup', release);
    this.root.addEventListener('pointercancel', release);
    this.root.addEventListener('dblclick', (event) => this.twice(this.at(event)));
    this.root.addEventListener('wheel', (event) => {
      event.preventDefault();
      const at = this.at(event), next = Math.min(70, Math.max(0.12, this.u * Math.exp(event.deltaY * 0.0014)));
      this.x = at.x - (at.x - this.x) * (next / this.u); this.z = at.z - (at.z - this.z) * (next / this.u); this.u = next;
      this.frame(); this.settle();
    }, { passive: false });
    addEventListener('resize', () => { this.frame(); this.settle(); });
  }

  /** Where on the land a point of the screen is. */
  at(event: { clientX: number; clientY: number }): Point {
    const r = this.root.getBoundingClientRect();
    return { x: this.x + (event.clientX - r.left - r.width / 2) * this.u, z: this.z + (event.clientY - r.top - r.height / 2) * this.u };
  }
  get box(): Box { const w = this.root.clientWidth * this.u, h = this.root.clientHeight * this.u; return { x0: this.x - w / 2, z0: this.z - h / 2, x1: this.x + w / 2, z1: this.z + h / 2 }; }

  /** The whole sheet in the window. */
  fit(): void { const { box } = this.world; this.x = (box.x0 + box.x1) / 2; this.z = (box.z0 + box.z1) / 2; this.u = Math.max((box.x1 - box.x0) / (this.root.clientWidth - 330 || 900), (box.z1 - box.z0) / (this.root.clientHeight || 700)) * 1.04; this.x -= 150 * this.u; this.all(); }

  /** Everything again: the land has changed. */
  all(): void { this.painted = null; this.redraw(); this.frame(); this.paint(); }
  /** What is drawn over the ground, again. */
  redraw(): void { this.drawnAt = this.u; this.drawn.innerHTML = overlay(this.world, this.layers, this.u) + this.over(this.u); this.remark(); }
  /** A part of the sheet in the window, beside the panel. */
  look(box: Box): void { this.x = (box.x0 + box.x1) / 2; this.z = (box.z0 + box.z1) / 2; this.u = Math.max((box.x1 - box.x0) / (this.root.clientWidth - 330 || 900), (box.z1 - box.z0) / (this.root.clientHeight || 700)) * 1.04; this.x -= 150 * this.u; this.all(); }
  remark(): void { this.marks.innerHTML = this.decorate(this.u); }

  /** The view has moved: the lines keep their thickness, the ground is asked again once it rests. */
  private settle(): void {
    clearTimeout(this.later);
    this.later = window.setTimeout(() => { if (Math.abs(Math.log(this.u / this.drawnAt)) > 0.12) this.redraw(); this.paint(); this.moved(); }, 140);
    this.remark();
  }

  private frame(): void {
    const { canvas } = this, w = this.root.clientWidth, h = this.root.clientHeight, box = this.box;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    this.svg.setAttribute('viewBox', `${box.x0} ${box.z0} ${box.x1 - box.x0} ${box.z1 - box.z0}`);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#181c20'; ctx.fillRect(0, 0, w, h);
    if (!this.painted) return;
    const { image, box: of } = this.painted;
    // Nothing is drawn off the sheet: the land goes on there, but it is nobody's.
    const sheet = this.world.box;
    ctx.save();
    ctx.beginPath();
    ctx.rect((sheet.x0 - box.x0) / this.u, (sheet.z0 - box.z0) / this.u, (sheet.x1 - sheet.x0) / this.u, (sheet.z1 - sheet.z0) / this.u);
    ctx.clip();
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, (of.x0 - box.x0) / this.u, (of.z0 - box.z0) / this.u, (of.x1 - of.x0) / this.u, (of.z1 - of.z0) / this.u);
    ctx.restore();
  }

  /** The ground of the view: a coarse image at once, then the fine one a few lines at a time. */
  paint(): void {
    const job = ++this.job, box = this.box, { world, ground } = this, W = this.root.clientWidth, H = this.root.clientHeight;
    const pass = (scale: number) => {
      const w = Math.max(2, Math.ceil(W * scale)), h = Math.max(2, Math.ceil(H * scale)), image = document.createElement('canvas'), heights = new Float32Array((w + 2) * (h + 2)), pixels = new ImageData(w, h);
      image.width = w; image.height = h;
      return { w, h, image, heights, pixels };
    };
    const coarse = pass(0.11);
    heightsOf(world, box, coarse.w, coarse.h, undefined, coarse.heights);
    paintGround(world, box, coarse.w, coarse.h, coarse.heights, ground, coarse.pixels.data);
    coarse.image.getContext('2d')!.putImageData(coarse.pixels, 0, 0);
    this.painted = { image: coarse.image, box };
    this.frame();
    const fine = pass(0.5);
    let row = 0, stage = 0;
    const more = () => {
      if (job !== this.job) return;
      const until = performance.now() + 11;
      while (performance.now() < until) {
        const rows = stage ? fine.h : fine.h + 2, to = Math.min(rows, row + 6);
        if (stage) paintGround(world, box, fine.w, fine.h, fine.heights, ground, fine.pixels.data, [row, to]); else heightsOf(world, box, fine.w, fine.h, [row, to], fine.heights);
        row = to;
        if (row >= rows) { row = 0; if (stage++) { fine.image.getContext('2d')!.putImageData(fine.pixels, 0, 0); this.painted = { image: fine.image, box }; this.frame(); return; } }
      }
      requestAnimationFrame(more);
    };
    requestAnimationFrame(more);
  }
}
