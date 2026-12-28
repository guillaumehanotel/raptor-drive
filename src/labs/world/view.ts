import { type Category, DESERTS, LEVEL, LEVELS, type Limit, LIMIT_NAMES, PAPER, type PlaceSpec, type Point, REGION_NAMES, type Route, SIDES, type Style } from '../../realm';
import { Crew, TILE } from './crew';
import type { Sheet } from './worker';

export const LAYERS = {
  roads: 'Routes', towns: 'Villes et villages', points: 'Points d’intérêt', corrupted: 'Zones corrompues', water: 'Hydrographie', rails: 'Voies ferrées', shapes: 'Formations', borders: 'Frontières', regions: 'Régions',
} as const;
export type Layer = keyof typeof LAYERS;
const INK = '#43261f', RED = '#a3301c', HALO = 'rgb(246 233 205 / 0.88)', WATER = '#176f7a', BONE = '#f7ecd3';
/** Signs of the places: colour, size in px, and the zoom (px per km) from which it shows, then its name. */
const SIGNS: Record<Category, { fill: string; size: number; from: number; named: number; font: string }> = {
  capital: { fill: RED, size: 13, from: 0, named: 0, font: '700 30px' }, city: { fill: RED, size: 10, from: 0, named: 0, font: '700 25px' }, town: { fill: INK, size: 7, from: 0, named: 0, font: '700 19px' },
  village: { fill: INK, size: 4.6, from: 0, named: 34, font: '600 16px' }, relay: { fill: '#17676d', size: 4, from: 20, named: 62, font: '600 15px' },
  works: { fill: '#2c7d85', size: 5, from: 22, named: 85, font: '600 14px' }, wreck: { fill: '#8c5a2b', size: 5, from: 22, named: 85, font: '600 14px' }, ruin: { fill: '#75624f', size: 5, from: 22, named: 85, font: '600 14px' },
  challenge: { fill: '#d0801c', size: 5, from: 22, named: 85, font: '600 14px' }, climb: { fill: '#b1492f', size: 5, from: 22, named: 85, font: '600 14px' }, view: { fill: '#4b6f2e', size: 5, from: 22, named: 85, font: '600 14px' },
  secret: { fill: '#33302f', size: 4.5, from: 30, named: 85, font: '600 14px' }, anomaly: { fill: '#7b3f8c', size: 5, from: 22, named: 85, font: '600 14px' }, story: { fill: '#a3301c', size: 5, from: 22, named: 85, font: '600 14px' },
};
const ORDER = Object.keys(SIGNS) as Category[];
const DISPLAY = "'Barlow Condensed', 'Arial Narrow', sans-serif";
const EDGE_INK: Record<Limit, string> = { range: '#5b3a35', rift: '#3c2230', sandsea: '#a05f1c', storm: '#8a5a48', blight: '#6c3b7c', roots: '#5a3a1c' };

/** The outline of a sign: each family of places has its own, to be told apart without their colour. */
export function sign(ctx: CanvasRenderingContext2D, category: Category, x: number, y: number, r: number): void {
  const poly = (points: [number, number][]) => { points.forEach(([a, b], n) => (n ? ctx.lineTo(x + a * r, y + b * r) : ctx.moveTo(x + a * r, y + b * r))); ctx.closePath(); };
  ctx.beginPath();
  if (category === 'capital') {
    // The flower of La Corolle.
    for (let n = 0; n < 6; n++) { const a = n * Math.PI / 3 - Math.PI / 2; ctx.moveTo(x, y); ctx.ellipse(x + 0.62 * r * Math.cos(a), y + 0.62 * r * Math.sin(a), 0.56 * r, 0.36 * r, a, 0, 7); }
  } else if (category === 'town') poly([[-1, -0.8], [1, -0.8], [1, 0.8], [-1, 0.8]]);
  else if (category === 'works') poly([[0, -1.25], [1, 0.15], [0.62, 1], [-0.62, 1], [-1, 0.15]]);
  else if (category === 'wreck') poly([[-1.2, -0.3], [1.2, -0.6], [0.8, 0.8], [-0.8, 0.8]]);
  else if (category === 'ruin') poly([[-1, 0.9], [-1, -0.9], [-0.35, -0.9], [-0.35, 0], [0.35, 0], [0.35, -0.9], [1, -0.9], [1, 0.9]]);
  else if (category === 'challenge') poly([[-0.8, -1.1], [1.1, -0.35], [-0.3, 0.2], [-0.3, 1.1], [-0.8, 1.1]]);
  else if (category === 'climb') poly([[-1.1, 1], [-0.1, -1.1], [1.1, 1]]);
  else if (category === 'view') { ctx.ellipse(x, y, 1.25 * r, 0.75 * r, 0, 0, 7); } else if (category === 'anomaly') poly([[0, -1.3], [0.35, -0.35], [1.3, 0], [0.35, 0.35], [0, 1.3], [-0.35, 0.35], [-1.3, 0], [-0.35, -0.35]]);
  else if (category === 'story') poly([[0, -1.15], [1.15, 0], [0, 1.15], [-1.15, 0]]);
  else if (category === 'secret') poly([[-0.85, -0.85], [0.85, 0.85], [0.85, 0.85], [0, 0], [0.85, -0.85], [-0.85, 0.85], [0, 0]]);
  else ctx.arc(x, y, r, 0, 7);
}
export const colorOf = (category: Category): string => SIGNS[category].fill;

export interface Trace { a: Point; b: Point | null; road: Route | null; land: Route | null }

/** The sheet itself: moved with the mouse, the fingers or the keys. */
export class View {
  readonly canvas = document.createElement('canvas');
  readonly layers: Record<Layer, boolean> = { roads: true, towns: true, points: true, corrupted: true, water: false, rails: true, shapes: false, borders: true, regions: true };
  style: Style = 'relief';
  /** Middle of the view, m, and px per m. */
  x = 0;
  z = 0;
  scale = 0.02;
  trace: Trace | null = null;
  chosen: PlaceSpec | Point | null = null;
  /** Where the player is, when the map goes with the 3D view. */
  me: { x: number; z: number; heading: number } | null = null;
  hidden: (p: PlaceSpec) => boolean = () => false;
  stageOf: (p: PlaceSpec) => number = () => 0;
  onTap: (at: Point, place: PlaceSpec | null) => void = () => {};
  onMove: () => void = () => {};
  /** px kept clear on the left by the panel. */
  inset = 0;
  /** m, known before the rest. */
  extent = { width: 0, height: 0 };
  private sheet: Sheet | null = null;
  private lines: { path: Path2D; closed: Path2D; kind: string; box: [number, number, number, number] }[] = [];
  private beds: HTMLCanvasElement | null = null;
  private dirty = true;
  private wide = 1;
  private tall = 1;
  private ratio = 1;
  private readonly keys = new Set<string>();
  private readonly fingers = new Map<number, { x: number; y: number }>();
  private spread = 0;
  private travelled = 0;
  private last = 0;
  private readonly ctx: CanvasRenderingContext2D;

  constructor(readonly crew: Crew, into: HTMLElement, private readonly small = false) {
    this.ctx = this.canvas.getContext('2d')!;
    this.canvas.className = 'realm-map';
    this.canvas.tabIndex = 0;
    this.canvas.setAttribute('aria-label', 'Carte');
    into.append(this.canvas);
    if (!small) this.listen();
    new ResizeObserver(() => this.resize()).observe(this.canvas);
    this.resize();
    // A canvas does not wait for its letters.
    for (const weight of [600, 700]) void document.fonts.load(`${weight} 20px 'Barlow Condensed'`).then(() => this.touch());
    requestAnimationFrame((now) => this.frame(now));
  }

  touch(): void { this.dirty = true; }

  /** Another ground is coming: nothing of the former one is drawn over it. */
  clear(): void { this.sheet = null; this.touch(); }

  show(sheet: Sheet): void {
    this.sheet = sheet;
    this.extent = sheet.config;
    this.lines = sheet.ways.map(({ points, kind }, n) => {
      const path = new Path2D(), closed = new Path2D(), open = sheet.open[n], box: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
      let before = 0;
      for (let k = 0; k < open.length; k++) {
        const x = points[k * 3], z = points[k * 3 + 1], here = open[k];
        box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], z); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], z);
        if (here) { const into = here === 1 ? path : closed; if (before === here) into.lineTo(x, z); else if (before) { path.lineTo(x, z); closed.lineTo(x, z); into.moveTo(x, z); } else into.moveTo(x, z); }
        before = here;
      }
      return { path, closed, kind, box };
    });
    const { wide, deep, values } = sheet.beds, image = new ImageData(wide, deep);
    values.forEach((v, k) => image.data.set([23, 111, 122, v * 0.55], k * 4));
    this.beds = document.createElement('canvas');
    Object.assign(this.beds, { width: wide, height: deep });
    this.beds.getContext('2d')!.putImageData(image, 0, 0);
    this.touch();
  }

  /** The whole realm in what is left beside the panel. */
  fit(width: number, height: number): void {
    const room = this.wide - this.inset;
    this.scale = 0.9 * Math.min(room / width, this.tall / height);
    this.x = -this.inset / 2 / this.scale;
    this.z = 0;
    this.touch();
  }
  go(x: number, z: number, scale = this.scale): void { this.scale = scale; this.x = x - this.inset / 2 / scale; this.z = z; this.touch(); this.onMove(); }

  private resize(): void {
    this.ratio = Math.min(2, devicePixelRatio);
    this.wide = this.canvas.clientWidth || 1;
    this.tall = this.canvas.clientHeight || 1;
    this.canvas.width = this.wide * this.ratio;
    this.canvas.height = this.tall * this.ratio;
    this.touch();
  }

  // ---- Hands

  toWorld(px: number, py: number): Point { return { x: this.x + (px - this.wide / 2) / this.scale, z: this.z + (py - this.tall / 2) / this.scale }; }
  private toScreen({ x, z }: Point): [number, number] { return [(x - this.x) * this.scale + this.wide / 2, (z - this.z) * this.scale + this.tall / 2]; }

  zoom(factor: number, px = (this.wide + this.inset) / 2, py = this.tall / 2): void {
    const at = this.toWorld(px, py);
    this.scale = Math.max(0.008, Math.min(0.7, this.scale * factor));
    const now = this.toWorld(px, py);
    this.x += at.x - now.x;
    this.z += at.z - now.z;
    this.moved();
  }
  private moved(): void {
    const { config } = this.sheet ?? {}, w = (config?.width ?? 60000) / 2 + 3000, h = (config?.height ?? 60000) / 2 + 3000;
    this.x = Math.max(-w, Math.min(w, this.x));
    this.z = Math.max(-h, Math.min(h, this.z));
    this.touch();
    this.onMove();
  }

  private listen(): void {
    const { canvas, fingers, keys } = this;
    canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); canvas.focus({ preventScroll: true }); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); this.spread = 0; if (fingers.size === 1) this.travelled = 0; else this.travelled = 99; });
    canvas.addEventListener('pointermove', (e) => {
      const finger = fingers.get(e.pointerId);
      if (!finger) { const near = this.placeAt(e.offsetX, e.offsetY); canvas.style.cursor = near ? 'pointer' : ''; return; }
      const dx = e.clientX - finger.x, dy = e.clientY - finger.y, many = fingers.size > 1;
      this.travelled += Math.abs(dx) + Math.abs(dy);
      if (!many && this.travelled < 6) return;
      finger.x = e.clientX; finger.y = e.clientY;
      if (many) {
        const [a, b] = [...fingers.values()], spread = Math.hypot(a.x - b.x, a.y - b.y);
        if (this.spread) this.zoom(spread / this.spread, (a.x + b.x) / 2, (a.y + b.y) / 2);
        this.spread = spread;
      }
      const share = many ? 0.5 : 1;
      this.x -= dx / this.scale * share;
      this.z -= dy / this.scale * share;
      this.moved();
    });
    canvas.addEventListener('pointerup', (e) => { if (fingers.size === 1 && this.travelled < 6) this.onTap(this.toWorld(e.offsetX, e.offsetY), this.placeAt(e.offsetX, e.offsetY, e.pointerType === 'mouse' ? 14 : 26)); });
    for (const end of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(end, (e) => { fingers.delete(e.pointerId); this.spread = 0; });
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom(Math.exp(-Math.max(-240, Math.min(240, e.deltaY)) * 0.0016), e.offsetX, e.offsetY); }, { passive: false });
    const typing = (e: KeyboardEvent) => e.target instanceof HTMLElement && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && (e.target as HTMLInputElement).type !== 'checkbox' && (e.target as HTMLInputElement).type !== 'radio';
    addEventListener('keydown', (e) => { if (!typing(e) && !e.ctrlKey && !e.metaKey && !e.altKey) keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key); });
    addEventListener('keyup', (e) => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
    addEventListener('blur', () => { keys.clear(); fingers.clear(); });
  }

  private held(dt: number): void {
    const { keys } = this, on = (...names: string[]) => (names.some((n) => keys.has(n)) ? 1 : 0);
    const x = on('ArrowRight', 'd') - on('ArrowLeft', 'q', 'a'), z = on('ArrowDown', 's') - on('ArrowUp', 'z', 'w'), zoom = on('+', '=') - on('-', '6');
    if (x || z) { this.x += x * dt * 760 / this.scale; this.z += z * dt * 760 / this.scale; this.moved(); }
    if (zoom) this.zoom(Math.exp(zoom * dt * 1.7));
  }

  private seen(p: PlaceSpec): boolean {
    const { from } = SIGNS[p.category], town = ORDER.indexOf(p.category) < 5;
    return this.layers[town ? 'towns' : 'points'] && this.scale * 1000 >= from && !this.hidden(p);
  }
  private placeAt(px: number, py: number, reach = 14): PlaceSpec | null {
    let best: PlaceSpec | null = null, least = reach;
    for (const p of this.sheet?.config.places ?? []) if (this.seen(p)) { const [x, y] = this.toScreen(p), d = Math.hypot(x - px, y - py) - SIGNS[p.category].size * 0.6; if (d < least) { least = d; best = p; } }
    return best;
  }

  // ---- Picture

  private frame(now: number): void {
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    if (!this.small) this.held(dt);
    if (this.dirty) { this.dirty = false; this.draw(); }
    requestAnimationFrame((next) => this.frame(next));
  }

  private ground(): void {
    const { ctx, crew, scale, wide, tall, style } = this, exact = 1 / (scale * Math.min(1.5, this.ratio));
    const step = 2 ** Math.max(1, Math.min(7, Math.round(Math.log2(exact)))), wanted: { key: string; x: number; z: number; step: number; style: Style; far: number }[] = [];
    const { width, height } = this.extent, over = 3000;
    // Coarser squares first: something is always there while the fine ones come.
    for (const level of [128, 64, 32, 16, 8, 4, 2].filter((s) => s >= step)) {
      const side = level * TILE, a = this.toWorld(0, 0), b = this.toWorld(wide, tall);
      const x0 = Math.max(a.x, -width / 2 - over), x1 = Math.min(b.x, width / 2 + over), z0 = Math.max(a.z, -height / 2 - over), z1 = Math.min(b.z, height / 2 + over);
      for (let j = Math.floor(z0 / side); j * side < z1; j++) for (let i = Math.floor(x0 / side); i * side < x1; i++) {
        const key = `${style}:${level}:${i}:${j}`, image = crew.tiles.get(key);
        if (image) {
          const [px, py] = this.toScreen({ x: i * side, z: j * side }), size = side * scale;
          ctx.drawImage(image, Math.floor(px), Math.floor(py), Math.ceil(px + size) - Math.floor(px), Math.ceil(py + size) - Math.floor(py));
        } else if (level === step || level === Math.max(64, step * 4)) wanted.push({ key, x: i * side, z: j * side, step: level, style, far: (level === step ? 1e6 : 0) + Math.hypot((i + 0.5) * side - this.x, (j + 0.5) * side - this.z) });
      }
    }
    crew.want(wanted.sort((a, b) => a.far - b.far));
  }

  draw(): void {
    const { ctx, wide, tall, ratio, sheet, scale, layers } = this;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = `rgb(${PAPER.join(' ')})`;
    ctx.fillRect(0, 0, wide, tall);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    this.ground();
    if (!sheet) return;
    const near = scale * 1000; // px per km
    if (layers.water) this.water(sheet);
    if (layers.corrupted) this.zones(sheet);
    if (layers.rails) this.ways(['pipe', 'rail'], near);
    if (layers.roads) this.ways(['lane', 'track', 'road', 'highway'], near);
    if (layers.borders) this.border(sheet, near);
    if (this.trace) this.route(this.trace);
    this.places(sheet, near);
    if (this.me) this.player(this.me);
  }

  private ways(kinds: string[], near: number): void {
    const { ctx, scale, ratio, wide, tall } = this, a = this.toWorld(0, 0), b = this.toWorld(wide, tall), grow = Math.max(0.75, Math.min(2.6, near / 42)), px = 1 / scale;
    const all = this.lines.filter((l) => kinds.includes(l.kind) && l.box[2] > a.x && l.box[0] < b.x && l.box[3] > a.z && l.box[1] < b.z);
    ctx.save();
    ctx.setTransform(ratio * scale, 0, 0, ratio * scale, ratio * (wide / 2 - this.x * scale), ratio * (tall / 2 - this.z * scale));
    ctx.lineJoin = 'round';
    const stroke = (kind: string, color: string, width: number, dash: number[] = [], which: 'path' | 'closed' = 'path') => {
      ctx.strokeStyle = color; ctx.lineWidth = width * grow * px; ctx.setLineDash(dash.map((d) => d * grow * px)); ctx.lineCap = dash.length ? 'butt' : 'round';
      for (const l of all) if (l.kind === kind) ctx.stroke(l[which]);
    };
    if (kinds.includes('rail')) {
      stroke('pipe', '#2f7f86', 1.1, [7, 3]);
      stroke('rail', INK, 1);
      stroke('rail', INK, 4, [1, 6]);
    } else {
      for (const kind of ['highway', 'road']) stroke(kind, INK, kind === 'highway' ? 2 : 1.2, [3, 3.5], 'closed');
      if (near > 30) stroke('lane', '#7a573f', 0.8);
      stroke('track', 'rgb(247 236 211 / 0.75)', 2.2);
      stroke('track', '#7a4a30', 1.2, [5, 2.6]);
      stroke('road', INK, 2.7);
      stroke('road', '#f3dfb4', 1.15);
      stroke('highway', INK, 5);
      stroke('highway', '#d9622b', 3.1);
      stroke('highway', '#f9e3b0', 0.7);
    }
    ctx.restore();
  }

  private water({ water, beds }: Sheet): void {
    const { ctx, scale } = this;
    if (this.beds) { const [x, y] = this.toScreen({ x: beds.x - beds.step / 2, z: beds.z - beds.step / 2 }); ctx.globalAlpha = 0.75; ctx.drawImage(this.beds, x, y, beds.wide * beds.step * scale, beds.deep * beds.step * scale); ctx.globalAlpha = 1; }
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const under of [true, false]) for (const { points, flow } of water.canals) {
      ctx.beginPath();
      points.forEach((p, n) => { const [x, y] = this.toScreen({ x: p[0], z: p[1] }); if (n) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
      ctx.strokeStyle = under ? HALO : WATER;
      ctx.lineWidth = Math.min(6, 1.4 + 0.42 * flow) + (under ? 2.4 : 0);
      ctx.stroke();
    }
    for (const s of water.springs) { const [x, y] = this.toScreen(s); ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.bezierCurveTo(x + 11, y + 2, x + 6, y + 9, x, y + 9); ctx.bezierCurveTo(x - 6, y + 9, x - 11, y + 2, x, y - 12); ctx.fillStyle = WATER; ctx.fill(); ctx.strokeStyle = BONE; ctx.lineWidth = 2; ctx.stroke(); }
  }

  private zones({ config }: Sheet): void {
    const { ctx, scale } = this;
    for (const { x, z, radius, kind } of config.zones ?? []) {
      const [px, py] = this.toScreen({ x, z }), r = radius * scale;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, 7);
      ctx.strokeStyle = kind === 'corrupted' ? '#6c2f80' : '#8c5a2b';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([2, 5]);
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  private border({ outline }: Sheet, near: number): void {
    const { ctx } = this, { points, sides } = outline, { limits } = this.sheet!.config, count = points.length, screen = points.map(([x, z]) => this.toScreen({ x, z }));
    for (let n = 0; n < count;) {
      let m = n;
      while (m < count && sides[m] === sides[n]) m++;
      ctx.beginPath();
      for (let k = n; k <= m; k++) { const [x, y] = screen[k % count]; if (k > n) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.strokeStyle = EDGE_INK[limits[SIDES[sides[n]]]];
      ctx.lineWidth = Math.max(1.6, Math.min(4, near / 14));
      ctx.setLineDash([9, 5]);
      ctx.lineCap = 'butt';
      ctx.stroke();
      n = m;
    }
    ctx.setLineDash([]);
    if (near < 14 || this.small) return;
    // The name of each limit, along the line, outside.
    for (let side = 0; side < 8; side++) {
      const own = points.map((_, k) => k).filter((k) => sides[k] === side);
      if (own.length < 8) continue;
      // (The first side goes through the end of the list.)
      const turned = own.map((k) => (side === 0 && k > count / 2 ? k - count : k)).sort((a, b) => a - b), mid = turned[turned.length >> 1], at = (k: number) => screen[((k % count) + count) % count];
      const [ax, ay] = at(mid - 9), [bx, by] = at(mid + 9), [mx, my] = at(mid);
      let angle = Math.atan2(by - ay, bx - ax), out = -1;
      if (Math.abs(angle) > Math.PI / 2) { angle += Math.PI; out = 1; }
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(angle);
      ctx.font = `600 ${near > 30 ? 21 : 18}px ${DISPLAY}`;
      ctx.letterSpacing = '1.5px';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      this.ink(LIMIT_NAMES[limits[SIDES[side]]], 0, out * 22, EDGE_INK[limits[SIDES[side]]]);
      ctx.restore();
      ctx.letterSpacing = '0px';
    }
  }

  private ink(text: string, x: number, y: number, color: string, halo = 4): void {
    const { ctx } = this;
    ctx.lineJoin = 'round';
    ctx.lineWidth = halo;
    ctx.strokeStyle = HALO;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  private route({ a, b, road, land }: Trace): void {
    const { ctx } = this, line = (points: [number, number][], color: string, width: number, dash: number[] = []) => {
      ctx.beginPath();
      points.forEach((p, n) => { const [x, y] = this.toScreen({ x: p[0], z: p[1] }); if (n) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash(dash); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); ctx.setLineDash([]);
    };
    if (b) line([[a.x, a.z], [b.x, b.z]], 'rgb(67 38 31 / 0.55)', 1.5, [2, 6]);
    if (land) { line(land.points, BONE, 6, [1, 9]); line(land.points, '#205d3f', 4, [1, 9]); }
    if (road) { line(road.points, BONE, 9); line(road.points, '#1c6fa3', 5); }
    for (const [n, p] of [a, b].entries()) if (p) {
      const [x, y] = this.toScreen(p);
      ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.fillStyle = '#1c6fa3'; ctx.fill(); ctx.strokeStyle = BONE; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.font = `700 17px ${DISPLAY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = BONE; ctx.fillText(n ? 'B' : 'A', x, y + 1);
    }
  }

  private places({ config, formations, water }: Sheet, near: number): void {
    const { ctx, layers, wide, tall, chosen } = this, taken: [number, number, number, number][] = [];
    const free = (box: [number, number, number, number]) => taken.every((t) => box[2] < t[0] || box[0] > t[2] || box[3] < t[1] || box[1] > t[3]);
    const label = (text: string, x: number, y: number, r: number, font: string, color = INK, force = false) => {
      const size = Number.parseInt(font.slice(4), 10);
      ctx.font = `${font} ${DISPLAY}`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      const w = ctx.measureText(text).width, spots: [number, number][] = [[x + r + 5, y], [x - r - 5 - w, y], [x - w / 2, y + r + size * 0.62], [x - w / 2, y - r - size * 0.6]];
      const at = spots.find(([a, b]) => free([a - 3, b - size * 0.55, a + w + 3, b + size * 0.55])) ?? (force ? spots[0] : null);
      if (!at) return;
      taken.push([at[0] - 3, at[1] - size * 0.55, at[0] + w + 3, at[1] + size * 0.55]);
      this.ink(text, at[0], at[1] + 1, color);
    };
    const shown = (config.places ?? []).filter((p) => this.seen(p)).map((p) => ({ p, at: this.toScreen(p) })).filter(({ at: [x, y] }) => x > -60 && x < wide + 60 && y > -40 && y < tall + 40);
    const grow = Math.max(0.85, Math.min(1.7, near / 40)) * (this.small ? 0.7 : 1);
    for (const { p, at: [x, y] } of shown) { const r = SIGNS[p.category].size * grow; taken.push([x - r, y - r, x + r, y + r]); }
    if (layers.shapes) for (const f of formations) {
      const [x, y] = this.toScreen(f), r = f.radius * this.scale;
      if (x < -r || x > wide + r || y < -r || y > tall + r) continue;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.strokeStyle = 'rgb(163 48 28 / 0.8)'; ctx.lineWidth = 1.6; ctx.stroke();
    }
    for (const kind of [...ORDER].reverse()) for (const { p, at: [x, y] } of shown) if (p.category === kind) {
      const { fill, size } = SIGNS[p.category], stage = this.stageOf(p);
      sign(ctx, p.category, x, y, size * grow);
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3.2; ctx.strokeStyle = BONE; ctx.stroke();
      ctx.fillStyle = fill; ctx.fill();
      if (p.content === 'free' && ORDER.indexOf(p.category) > 4) { ctx.save(); ctx.clip(); ctx.beginPath(); ctx.arc(x, y, size * grow * 0.42, 0, 7); ctx.fillStyle = BONE; ctx.fill(); ctx.restore(); }
      if (stage) { ctx.beginPath(); ctx.arc(x, y, size * grow + 5, -Math.PI / 2, -Math.PI / 2 + stage / 3 * Math.PI * 2); ctx.strokeStyle = '#2d6b2f'; ctx.lineWidth = 3; ctx.stroke(); }
      if (chosen && 'id' in chosen && chosen.id === p.id) { ctx.beginPath(); ctx.arc(x, y, size * grow + 9, 0, 7); ctx.strokeStyle = '#1c6fa3'; ctx.lineWidth = 3; ctx.stroke(); }
    }
    if (chosen && !('id' in chosen)) { const [x, y] = this.toScreen(chosen); ctx.beginPath(); ctx.moveTo(x - 11, y); ctx.lineTo(x + 11, y); ctx.moveTo(x, y - 11); ctx.lineTo(x, y + 11); ctx.strokeStyle = BONE; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = '#1c6fa3'; ctx.lineWidth = 3; ctx.stroke(); }
    for (const kind of ORDER) for (const { p, at: [x, y] } of shown) if (p.category === kind) {
      const { font, named, size } = SIGNS[kind], picked = !!chosen && 'id' in chosen && chosen.id === p.id;
      if (near >= named || picked) label(p.name, x, y, size * grow, this.small ? font.replace(/\d+px/, (s) => `${Math.round(Number.parseInt(s, 10) * 0.72)}px`) : font, kind === 'capital' || kind === 'city' ? '#7c1f10' : INK, picked);
    }
    if (layers.regions && !this.small && near < 60) {
      // At the heart of each desert, or as near to it as there is room.
      const heart = DESERTS.map(() => ({ x: 0, z: 0, n: 0 }));
      for (const p of config.places ?? []) { const h = heart[DESERTS.indexOf(p.region)]; h.x += p.x; h.z += p.z; h.n++; }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.letterSpacing = '4px';
      ctx.font = `600 ${near > 30 ? 27 : 22}px ${DISPLAY}`;
      DESERTS.forEach((d, n) => {
        if (!heart[n].n) return;
        const text = REGION_NAMES[d].toLocaleUpperCase('fr'), w = ctx.measureText(text).width / 2 + 4, [x, y] = this.toScreen({ x: heart[n].x / heart[n].n, z: heart[n].z / heart[n].n });
        for (let k = 0; k < 90; k++) {
          const a = k * 2.4, r = 9 * Math.sqrt(k), cx = x + 1.4 * r * Math.cos(a), cy = y + r * Math.sin(a), box: [number, number, number, number] = [cx - w, cy - 15, cx + w, cy + 15];
          if (!free(box)) continue;
          taken.push(box);
          this.ink(text, cx, cy, 'rgb(92 44 32 / 0.92)', 5);
          break;
        }
      });
      ctx.letterSpacing = '0px';
    }
    if (layers.corrupted && near > 24) for (const z of config.zones ?? []) { const [x, y] = this.toScreen(z); label(z.name, x, y, 0, '600 16px', '#5a2469'); }
    if (layers.water && near > 20) {
      for (const s of water.springs) { const [x, y] = this.toScreen(s); label(s.name, x, y, 10, '600 17px', '#0d525c'); }
      for (const b of water.basins.slice(0, 6)) { const [x, y] = this.toScreen(b); label(`Bassin sec, ${Math.round(b.area)} km²`, x, y, 0, '600 15px', '#0d525c'); }
    }
    if (layers.shapes && near > 45) for (const f of formations) { const [x, y] = this.toScreen(f); label(SHAPES[f.kind] ?? f.kind, x, y, 0, '600 14px', '#7c1f10'); }
  }

  private player({ x, z, heading }: NonNullable<View['me']>): void {
    const { ctx } = this, [px, py] = this.toScreen({ x, z });
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(Math.PI - heading);
    ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(9, 10); ctx.lineTo(0, 5); ctx.lineTo(-9, 10); ctx.closePath();
    ctx.fillStyle = '#1c6fa3'; ctx.strokeStyle = BONE; ctx.lineWidth = 2.5; ctx.stroke(); ctx.fill();
    ctx.restore();
  }
}
export const SHAPES: Record<string, string> = {
  monolith: 'Monolithe', volcano: 'Volcan', cinder: 'Cône de cendres', cirque: 'Cirque', gates: 'Portes', meteor: 'Cratère', split: 'Mesa fendue', ramp: 'Rampe', serpentine: 'Serpentine', dryfall: 'Cascade sèche',
  horseshoe: 'Méandre', basin: 'Cuvette', forest: 'Forêt de pierre', ridge: 'Crête', amphitheatre: 'Amphithéâtre',
};
/** The key of the heights, from the lowest. */
export const levels = (): [string, string][] => LEVELS.map((c, n) => [`rgb(${c.join(' ')})`, `${LEVEL.from + n * LEVEL.step}`]);
