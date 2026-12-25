import { CLIMATES, type Site, SITE_NAMES, SPACING } from './atlas';
import { strongest } from './biome-map';
import { formatDistance } from './compass';
import { UNKNOWN } from './discovery';
import type { XboxPad } from './gamepad';
import { cornerOf, type MapOrder, type MapReply, pointsOf, type Way } from './map-tiles';
import MapWorker from './map.worker?worker';
import { BONE, GRAPHITE } from './palette';
import { SAND } from './paper';
import { type Trip, TRIPS } from './journeys';
import { drawPete, drawPictogram } from './pictograms';
import { drawSite, drawUnknown, rankOf } from './site-icons';
import type { World } from './worldgen';

const ZOOM = { closest: 3, first: 9, farthest: 24 }; // m per pixel
const COARSE = 24; // m between two points of the ground, seen from far
const FINE = 8;
const FINE_FROM = 11; // m per pixel, closer than this the ground gets its details
const KEEP = { [COARSE]: 500, [FINE]: 120 }; // districts of ground in memory
const MOST_FINE = 100; // districts on screen: a huge screen keeps the coarse ground a little longer
const WORKERS = 3;
/** By rank of the place: size, and the zoom from which it shows. */
const ICONS = [{ size: 24, from: 7 }, { size: 27, from: 13 }, { size: 32, from: Infinity }];
const PAN = 700; // pixels/s with the keys or the stick
const PAD_ZOOM = 2.2; // times per second
const WHEEL = 0.0016;
const LONG_PRESS = 450; // ms, chooses a place on a touch screen
const SLOP = 14; // pixels, same as below for a finger
const CLICK = 5; // pixels, a pointer that moved more was dragging
const REACH = 22; // pixels around a place where it can be picked
const NAME_CELL = 1500; // m, how finely the extent of a desert is looked at
const RIM = 34; // pixels
const BARS = [250, 500, 1000, 2000, 5000]; // m
const MOVES: Record<string, [number, number]> = {
  KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};

interface Truck { x: number; z: number; heading: number }
interface District { sites: Site[]; ways: { kind: Way['kind']; wide: boolean; path: Path2D }[] }
interface Guide {
  readonly goal: Site | null; choose: (site: Site) => void; knows: (site: Site) => boolean;
  /** Where the trip goes, the next place first. */
  readonly stops: Site[]; readonly trip: Trip | null; readonly searching: Trip | null; leave: (trip: Trip, x: number, z: number) => Promise<void>;
}
const TRIP_KEYS = Object.keys(TRIPS) as Trip[]; // 1, 2, 3

/** Is this the key of the map? By its letter: M is not at the same place on every keyboard. */
export const isMapKey = (e: KeyboardEvent): boolean => e.key.toLowerCase() === 'm' && !e.ctrlKey && !e.metaKey && !e.altKey;

/** The whole world on a sheet, north up. The game waits behind it. */
export class WorldMap {
  isOpen = false;
  private readonly dialog = document.querySelector<HTMLDialogElement>('#world-map')!;
  private readonly canvas = this.dialog.querySelector('canvas')!;
  private readonly tag = this.dialog.querySelector<HTMLElement>('#map-tag')!;
  private readonly c = this.canvas.getContext('2d', { alpha: false })!;
  private world: World | null = null;
  private readonly districts = new Map<string, District>();
  private readonly grounds = new Map<string, HTMLCanvasElement>();
  private readonly asked = new Set<string>();
  private readonly idle: Worker[] = [];
  private readonly keys = new Set<string>();
  private center = { x: 0, z: 0 };
  private scale = ZOOM.first; // m per pixel
  private truck: Truck = { x: 0, z: 0, heading: 0 };
  /** Pete is on foot, and his vehicle there. */
  private parked: { x: number; z: number } | null = null;
  private pointer: { x: number; y: number } | null = null;
  private pressed: { x: number; y: number; button: number; moved: boolean } | null = null;
  private readonly fingers = new Map<number, { x: number; y: number }>();
  private pressing = 0; // timer of the long press
  private aiming = false; // with a gamepad: the middle of the screen is the pointer
  private hovered: Site | null = null;
  private shown: Site[] = [];
  private stale = true;
  private readonly trips = new Map<Trip, HTMLButtonElement>();
  private route: Site[] = []; // as it was drawn

  constructor(private readonly guide: Guide, private readonly onToggle: (open: boolean) => void, private readonly travel: (x: number, z: number) => void) {
    const { canvas, dialog } = this;
    dialog.addEventListener('close', () => this.close());
    dialog.querySelector('#close-map')!.addEventListener('click', () => this.close());
    for (const trip of TRIP_KEYS) {
      const button = dialog.querySelector<HTMLButtonElement>(`[data-trip="${trip}"]`)!;
      this.trips.set(trip, button);
      button.addEventListener('click', () => this.leaveFor(trip));
    }
    window.addEventListener('resize', () => { if (this.isOpen) this.resize(); });
    window.addEventListener('blur', () => this.keys.clear());
    window.addEventListener('keyup', (e) => this.keys.delete(e.code), true);
    // Before the game and its menu, which must not hear these keys.
    window.addEventListener('keydown', (e) => {
      if (!this.isOpen || /^F\d+$/.test(e.key) || e.ctrlKey || e.metaKey) return;
      e.stopImmediatePropagation();
      if (e.key === 'Escape' || isMapKey(e)) {
        e.preventDefault();
        if (!e.repeat) this.close();
      } else if (e.code === 'KeyC') this.recenter();
      else if (/^Digit[123]$/.test(e.code)) { if (!e.repeat) this.leaveFor(TRIP_KEYS[Number(e.code[5]) - 1]); }
      else if (e.code in MOVES) {
        e.preventDefault();
        this.keys.add(e.code);
      }
    }, true);

    canvas.addEventListener('pointerdown', (e) => {
      if (e.button > 2) return;
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      this.point(e);
      clearTimeout(this.pressing);
      if (e.pointerType === 'touch') {
        this.fingers.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
        if (this.fingers.size > 1) { this.pressed = null; return; } // two fingers zoom
        this.pressing = window.setTimeout(() => {
          if (!this.isOpen || !this.pressed || this.pressed.moved) return;
          this.choose(this.at(this.pressed.x, this.pressed.y));
          this.pressed = null;
        }, LONG_PRESS);
      }
      this.pressed = { x: e.offsetX, y: e.offsetY, button: e.button, moved: false };
    });
    canvas.addEventListener('pointermove', (e) => {
      const { pressed, fingers } = this;
      if (fingers.size > 1 && fingers.has(e.pointerId)) return this.pinch(e);
      if (pressed && pressed.button !== 2 && (pressed.moved || Math.hypot(e.offsetX - pressed.x, e.offsetY - pressed.y) > (e.pointerType === 'touch' ? SLOP : CLICK))) {
        this.pan(pressed.x - e.offsetX, pressed.y - e.offsetY);
        this.pressed = { ...pressed, x: e.offsetX, y: e.offsetY, moved: true };
      }
      this.point(e);
    });
    canvas.addEventListener('pointerup', (e) => {
      const { pressed } = this;
      this.pressed = null;
      clearTimeout(this.pressing);
      this.fingers.delete(e.pointerId);
      this.point(e);
      if (!pressed || pressed.moved || pressed.button !== e.button) return;
      if (e.button === 0) this.leave(e.offsetX, e.offsetY);
      else if (e.button === 2) this.choose(this.at(e.offsetX, e.offsetY));
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('pointercancel', (e) => { this.pressed = null; clearTimeout(this.pressing); this.fingers.delete(e.pointerId); });
    canvas.addEventListener('pointerleave', () => { if (!this.pressed) { this.pointer = null; this.stale = true; } });
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.point(e);
      this.zoom(Math.exp(Math.max(-150, Math.min(150, e.deltaY * (e.deltaMode ? 33 : 1))) * WHEEL), e.offsetX, e.offsetY);
    }, { passive: false });
  }

  /** `truck`: where the player is. `parked`: the vehicle he got out of. */
  open(world: World, truck: Truck, parked: { x: number; z: number } | null = null): void {
    if (this.isOpen) return;
    if (!this.world?.is(world.seed, world.gen)) {
      this.districts.clear();
      this.grounds.clear();
      this.asked.clear();
    }
    this.world = world;
    this.truck = truck;
    this.parked = parked;
    this.isOpen = true;
    this.keys.clear();
    this.fingers.clear();
    this.pressed = this.pointer = null;
    if (!this.idle.length && !this.asked.size) for (let n = 0; n < Math.min(WORKERS, Math.max(1, (navigator.hardwareConcurrency || 4) - 2)); n++) this.hire();
    this.dialog.showModal();
    this.dialog.focus(); // not its button: the space bar may be down
    this.onToggle(true);
    this.resize();
    this.recenter();
    this.route = this.guide.stops;
    this.showTrip();
    this.pump();
    this.draw();
  }

  close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.dialog.close();
    this.onToggle(false);
  }

  recenter(): void {
    this.center = { x: this.truck.x, z: this.truck.z };
    this.stale = true;
  }

  /** Once per image while it is open. */
  update(pad: XboxPad, dt: number): void {
    const { menu, stick } = pad;
    if (menu.back || menu.pause || pad.clicked.left) return this.close();
    if (pad.active) this.aiming = true;
    if (pad.clicked.right) this.recenter();
    let [x, y] = [stick.x, stick.y];
    for (const key of this.keys) [x, y] = [x + MOVES[key][0], y + MOVES[key][1]];
    if (x || y) this.pan(x * PAN * dt, y * PAN * dt);
    const closer = pad.throttle - pad.brake;
    if (closer) this.zoom(PAD_ZOOM ** (-closer * dt), this.width / 2, this.height / 2);
    if (menu.confirm) return this.leave(this.width / 2, this.height / 2);
    if (menu.choose) this.choose(this.at(this.width / 2, this.height / 2));
    if (pad.pressed.has('Y')) this.nextTrip();
    if (this.guide.stops !== this.route) {
      this.route = this.guide.stops;
      if (this.guide.trip) this.frame();
      this.showTrip();
      this.stale = true;
    }
    if (!this.stale) return;
    this.pump();
    this.draw();
  }

  private leaveFor(trip: Trip): void {
    void this.guide.leave(trip, this.truck.x, this.truck.z);
    this.showTrip();
  }

  /** With a single button: each trip in turn, then none. */
  private nextTrip(): void {
    const now = this.guide.trip ?? this.guide.searching, next = now ? TRIP_KEYS.indexOf(now) + 1 : 0;
    this.leaveFor(TRIP_KEYS[next] ?? now!);
  }

  private showTrip(): void {
    const { trip, searching } = this.guide;
    for (const [name, button] of this.trips) {
      button.setAttribute('aria-pressed', String(name === trip));
      button.setAttribute('aria-busy', String(name === searching));
    }
  }

  /** The whole trip on the sheet. */
  private frame(): void {
    const all = [this.truck, ...this.route], [x0, x1, z0, z1] = [Math.min(...all.map((p) => p.x)), Math.max(...all.map((p) => p.x)), Math.min(...all.map((p) => p.z)), Math.max(...all.map((p) => p.z))];
    this.center = { x: (x0 + x1) / 2, z: (z0 + z1) / 2 };
    this.scale = Math.min(ZOOM.farthest, Math.max(ZOOM.closest, (x1 - x0) / Math.max(100, this.width - 200), (z1 - z0) / Math.max(100, this.height - 240)));
  }

  private get width(): number { return this.canvas.clientWidth; }
  private get height(): number { return this.canvas.clientHeight; }

  private resize(): void {
    const ratio = Math.min(window.devicePixelRatio, 2);
    this.canvas.width = Math.round(this.width * ratio);
    this.canvas.height = Math.round(this.height * ratio);
    this.stale = true;
  }

  private point(e: MouseEvent): void {
    this.pointer = { x: e.offsetX, y: e.offsetY };
    this.aiming = false;
    this.stale = true;
  }

  private pan(x: number, y: number): void {
    this.center.x += x * this.scale;
    this.center.z += y * this.scale;
    this.stale = true;
  }

  /** The ground stays under both fingers. */
  private pinch(e: PointerEvent): void {
    const measure = () => {
      const [a, b] = [...this.fingers.values()];
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, gap: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) };
    };
    const before = measure();
    this.fingers.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
    const after = measure();
    this.pan(before.x - after.x, before.y - after.y);
    this.zoom(before.gap / after.gap, after.x, after.y);
  }

  /** What is under (x, y) stays there. */
  private zoom(times: number, x: number, y: number): void {
    const before = this.scale;
    this.scale = Math.min(ZOOM.farthest, Math.max(ZOOM.closest, before * times));
    this.center.x += (x - this.width / 2) * (before - this.scale);
    this.center.z += (y - this.height / 2) * (before - this.scale);
    this.stale = true;
  }

  private toScreen(x: number, z: number): [number, number] {
    return [this.width / 2 + (x - this.center.x) / this.scale, this.height / 2 + (z - this.center.z) / this.scale];
  }

  private toWorld(x: number, y: number): { x: number; z: number } {
    return { x: this.center.x + (x - this.width / 2) * this.scale, z: this.center.z + (y - this.height / 2) * this.scale };
  }

  private at(x: number, y: number): Site | null {
    let found: Site | null = null, best = REACH;
    for (const site of this.shown) {
      const [sx, sy] = this.toScreen(site.x, site.z), d = Math.hypot(sx - x, sy - y);
      if (d < best) [best, found] = [d, site];
    }
    return found;
  }

  /** To the place under (x, y) on the screen, or to that very point. */
  private leave(x: number, y: number): void {
    const to = this.at(x, y) ?? this.toWorld(x, y);
    this.close();
    this.travel(to.x, to.z);
  }

  private choose(site: Site | null): void {
    if (!site) return;
    this.guide.choose(site);
    this.stale = true;
  }

  // ——— What the workers compute ———

  private hire(): void {
    const worker = new MapWorker();
    worker.onmessage = ({ data }: MessageEvent<MapReply>) => {
      this.idle.push(worker);
      if (this.world?.is(data.seed, data.gen)) this.receive(data); // else asked for the world left behind
      if (this.isOpen) this.pump();
    };
    worker.onerror = (e) => console.error('Map worker failed', e.message);
    this.idle.push(worker);
  }

  private receive({ i, j, step, sites, ways, image }: MapReply): void {
    const key = `${i},${j},${step}`;
    this.asked.delete(key);
    this.stale = true;
    if (!image) {
      this.districts.set(key, { sites, ways: ways.map(({ kind, wide, points }) => {
        const path = new Path2D();
        path.moveTo(points[0], points[1]);
        for (let n = 2; n < points.length; n += 2) path.lineTo(points[n], points[n + 1]);
        return { kind, wide, path };
      }) });
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = pointsOf(step);
    canvas.getContext('2d')!.putImageData(new ImageData(image, canvas.width), 0, 0);
    this.grounds.set(key, canvas);
    this.forget(step);
  }

  /** The grounds farthest from the screen go first. */
  private forget(step: number): void {
    const known = [...this.grounds.keys()].filter((key) => key.endsWith(`,${step}`));
    if (known.length <= KEEP[step as keyof typeof KEEP]) return;
    const away = (key: string) => { const [i, j] = key.split(',').map(Number), [x, z] = cornerOf(i + 0.5, j + 0.5); return Math.hypot(x - this.center.x, z - this.center.z); };
    this.grounds.delete(known.reduce((far, key) => (away(key) > away(far) ? key : far)));
  }

  /** Districts on screen, from the middle outward. */
  private visible(margin = 0): [number, number][] {
    const halfX = (this.width / 2) * this.scale + margin, halfZ = (this.height / 2) * this.scale + margin, { x, z } = this.center;
    const list: [number, number][] = [];
    for (let i = Math.floor((x - halfX) / SPACING); i * SPACING < x + halfX; i++) {
      for (let j = Math.floor((z - halfZ + 512) / SPACING); j * SPACING - 512 < z + halfZ; j++) list.push([i, j]);
    }
    const away = ([i, j]: [number, number]) => { const [a, b] = cornerOf(i + 0.5, j + 0.5); return Math.hypot(a - x, b - z); };
    return list.sort((a, b) => away(a) - away(b));
  }

  /** Gives every idle worker the most useful thing to do: places and roads first, then the ground, then its details. */
  private pump(): void {
    if (!this.world || !this.idle.length) return;
    const { seed, gen } = this.world;
    const steps = this.scale < FINE_FROM && this.visible().length <= MOST_FINE ? [0, COARSE, FINE] : [0, COARSE];
    for (const step of steps) for (const [i, j] of this.visible(step ? 0 : 800)) {
      const key = `${i},${j},${step}`;
      if (this.asked.has(key) || (step ? this.grounds : this.districts).has(key)) continue;
      const worker = this.idle.pop();
      if (!worker) return;
      this.asked.add(key);
      worker.postMessage({ seed, gen, i, j, step } satisfies MapOrder);
    }
  }

  // ——— Drawing ———

  private draw(): void {
    this.stale = false;
    const { c, scale } = this, ratio = this.canvas.width / this.width, districts = this.visible(800);
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.fillStyle = `rgb(${SAND.join(' ')})`;
    c.fillRect(0, 0, this.width, this.height);
    for (const step of this.scale < FINE_FROM ? [COARSE, FINE] : [COARSE]) for (const [i, j] of districts) {
      const ground = this.grounds.get(`${i},${j},${step}`);
      if (!ground) continue;
      const [x, z] = cornerOf(i, j), [px, py] = this.toScreen(x - step / 2, z - step / 2), size = (pointsOf(step) * step) / scale;
      c.drawImage(ground, px, py, size, size);
    }
    this.drawWays(districts, ratio);
    this.drawNames();
    this.drawTrip();
    this.drawPlaces(districts);
    this.drawTruck();
    this.drawBar();
    if (this.aiming) {
      const [x, y] = [this.width / 2, this.height / 2];
      c.beginPath();
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(x + a * 20, y + b * 20); c.lineTo(x + a * 30, y + b * 30); }
      this.outline(BONE, 3);
    }
  }

  /** Lines drawn twice, dark then light, over the whole sheet: the junctions stay open. */
  private drawWays(districts: [number, number][], ratio: number): void {
    const { c, scale } = this, thin = Math.min(1.5, Math.max(0.75, 9 / scale));
    const styles: [Way['kind'][], (wide: boolean) => number, string, number[]][] = [
      [['pipe'], () => 1.5 * thin, 'rgb(92 68 50 / 0.45)', []],
      [['rail'], () => 1.3 * thin, '#4a3a30', []],
      [['rail'], () => 5 * thin, '#4a3a30', [1.4 * thin, 7 * thin]], // sleepers
      ...(scale < 12 ? [[['lane'], () => 1.4 * thin, 'rgb(92 68 50 / 0.75)', []] as [Way['kind'][], () => number, string, number[]]] : []),
      [['track'], () => 1.9 * thin, '#6d4f37', [6 * thin, 3 * thin]],
      [['road'], (wide) => (wide ? 6 : 4) * thin, '#4a3a30', []],
      [['road'], (wide) => (wide ? 3.6 : 2) * thin, '#f7e3b0', []],
    ];
    c.lineCap = 'butt';
    c.lineJoin = 'round';
    for (const [kinds, width, color, dash] of styles) {
      c.strokeStyle = color;
      c.setLineDash(dash.map((d) => d * scale));
      for (const [i, j] of districts) {
        const district = this.districts.get(`${i},${j},0`);
        if (!district) continue;
        const [px, py] = this.toScreen(...cornerOf(i, j));
        c.setTransform(ratio / scale, 0, 0, ratio / scale, px * ratio, py * ratio);
        for (const way of district.ways) if (kinds.includes(way.kind)) { c.lineWidth = width(way.wide) * scale; c.stroke(way.path); }
      }
    }
    c.setLineDash([]);
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  /** The name of each desert, in the middle of what is seen of it. */
  private drawNames(): void {
    const { c, scale, world } = this;
    const x0 = Math.ceil((this.center.x - (this.width / 2) * scale) / NAME_CELL), z0 = Math.ceil((this.center.z - (this.height / 2) * scale) / NAME_CELL);
    const cols = Math.floor((this.width * scale) / NAME_CELL), rows = Math.floor((this.height * scale) / NAME_CELL);
    const deserts = Array.from({ length: cols * rows }, (_, k) => strongest(world!.biomesAt((x0 + (k % cols)) * NAME_CELL, (z0 + Math.floor(k / cols)) * NAME_CELL)));
    const seen = new Uint8Array(deserts.length);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '700 44px "Barlow Condensed", sans-serif';
    c.letterSpacing = '12px';
    c.fillStyle = 'rgb(60 38 22 / 0.62)';
    c.strokeStyle = 'rgb(255 241 208 / 0.4)';
    c.lineWidth = 5;
    for (let k = 0; k < deserts.length; k++) {
      if (seen[k]) continue;
      const patch = [k];
      seen[k] = 1;
      for (let n = 0; n < patch.length; n++) {
        const at = patch[n], u = at % cols;
        for (const next of [u ? at - 1 : -1, u < cols - 1 ? at + 1 : -1, at - cols, at + cols]) {
          if (next >= 0 && next < deserts.length && !seen[next] && deserts[next] === deserts[k]) { seen[next] = 1; patch.push(next); }
        }
      }
      if (patch.length * (NAME_CELL / scale) ** 2 < 45_000) continue; // a corner of it: no room for a name
      const u = patch.reduce((sum, at) => sum + (at % cols), 0) / patch.length, v = patch.reduce((sum, at) => sum + Math.floor(at / cols), 0) / patch.length;
      const [px, py] = this.toScreen((x0 + u) * NAME_CELL, (z0 + v) * NAME_CELL), name = CLIMATES[deserts[k]].toUpperCase();
      c.strokeText(name, px, py);
      c.fillText(name, px, py);
    }
    c.letterSpacing = '0px';
  }

  /** From the truck to each place of the trip, as the crow flies. */
  private drawTrip(): void {
    const { c } = this, { stops, trip } = this.guide;
    if (!trip) return;
    c.beginPath();
    c.moveTo(...this.toScreen(this.truck.x, this.truck.z));
    for (const stop of stops) c.lineTo(...this.toScreen(stop.x, stop.z));
    c.setLineDash([14, 9]);
    this.outline(BONE, 2.5);
    c.setLineDash([]);
  }

  private drawPlaces(districts: [number, number][]): void {
    const { c, scale, width, height } = this, goal = this.guide.goal, [, ...later] = this.guide.stops;
    const same = (a: Site, b: Site | null) => !!b && a.x === b.x && a.z === b.z, onTrip = (s: Site) => later.some((stop) => same(s, stop));
    const all = districts.flatMap(([i, j]) => this.districts.get(`${i},${j},0`)?.sites ?? []).filter((s) => same(s, goal) || onTrip(s) || scale < ICONS[rankOf(s.kind)].from);
    // The most important first, always in the same order: nothing flickers as the sheet moves.
    all.sort((a, b) => Number(same(b, goal)) - Number(same(a, goal)) || Number(onTrip(b)) - Number(onTrip(a)) || rankOf(b.kind) - rankOf(a.kind) || a.seed - b.seed);
    const placed: { site: Site; x: number; y: number; size: number }[] = [];
    for (const site of all) {
      const [x, y] = this.toScreen(site.x, site.z), { size } = ICONS[rankOf(site.kind)];
      if (placed.every((p) => Math.hypot(p.x - x, p.y - y) > (p.size + size) * 0.46)) placed.push({ site, x, y, size });
    }
    this.shown = placed.map(({ site }) => site);
    const eye = this.aiming ? { x: width / 2, y: height / 2 } : this.pressed?.moved ? null : this.pointer;
    this.hovered = eye && this.at(eye.x, eye.y);
    for (const { site, x, y, size } of placed.reverse()) {
      const across = site === this.hovered ? size * 1.25 : size;
      if (this.guide.knows(site)) drawSite(c, site.kind, x, y, across);
      else drawUnknown(c, x, y, across);
    }

    drawPictogram(c, 'start', ...this.toScreen(0, 0), 24);
    c.font = '700 18px "Barlow Condensed", sans-serif';
    c.lineJoin = 'round';
    for (const [n, stop] of later.entries()) {
      const [x, y] = this.toScreen(stop.x, stop.z), number = String(n + 2);
      c.lineWidth = 5;
      c.strokeStyle = GRAPHITE;
      c.strokeText(number, x, y - 24);
      c.fillStyle = BONE;
      c.fillText(number, x, y - 24);
    }
    if (goal) {
      const [x, y] = this.toScreen(goal.x, goal.z), px = Math.min(width - RIM, Math.max(RIM, x)), py = Math.min(height - RIM, Math.max(RIM, y));
      drawPictogram(c, 'goal', px, px === x && py === y ? Math.max(RIM / 2, y - 30) : py, 30);
    }
    this.canvas.style.cursor = this.pressed?.moved ? 'grabbing' : this.hovered ? 'pointer' : 'crosshair';
    this.tag.hidden = !this.hovered;
    if (!this.hovered) return;
    const { kind, x, z } = this.hovered, [px, py] = this.toScreen(x, z);
    this.tag.textContent = `${this.guide.knows(this.hovered) ? SITE_NAMES[kind] : UNKNOWN} · ${formatDistance(Math.hypot(x - this.truck.x, z - this.truck.z))}`;
    this.tag.classList.toggle('left', px > width - 280);
    this.tag.style.translate = `${Math.round(px)}px ${Math.round(py)}px`;
  }

  private drawTruck(): void {
    const { c, parked } = this, [x, y] = this.toScreen(this.truck.x, this.truck.z);
    if (parked) drawPictogram(c, 'vehicle', ...this.toScreen(parked.x, parked.z), 28);
    c.save();
    c.translate(x, y);
    c.rotate(Math.PI - this.truck.heading);
    if (parked) {
      drawPete(c, 34);
      c.restore();
      return;
    }
    c.beginPath();
    c.moveTo(0, -17);
    c.lineTo(12, 13);
    c.lineTo(0, 7);
    c.lineTo(-12, 13);
    c.closePath();
    this.outline(BONE, 0);
    c.fillStyle = BONE;
    c.fill();
    c.restore();
  }

  private drawBar(): void {
    const { c, scale, height } = this, bar = BARS.find((m) => m / scale > 80) ?? BARS[BARS.length - 1], long = bar / scale, [x, y] = [28, height - 28];
    c.beginPath();
    c.moveTo(x, y - 8);
    c.lineTo(x, y);
    c.lineTo(x + long, y);
    c.lineTo(x + long, y - 8);
    this.outline(BONE, 2.5);
    c.font = '700 18px "Barlow Condensed", sans-serif';
    c.strokeStyle = GRAPHITE;
    c.lineWidth = 4;
    c.fillStyle = BONE;
    const text = bar < 1000 ? `${bar} m` : `${bar / 1000} km`;
    c.strokeText(text, x + long / 2, y - 14);
    c.fillText(text, x + long / 2, y - 14);
  }

  /** The current path, edged with graphite. */
  private outline(color: string, line: number): void {
    const { c } = this;
    c.lineJoin = 'round';
    c.lineWidth = line + 4;
    c.strokeStyle = GRAPHITE;
    c.stroke();
    if (!line) return;
    c.lineWidth = line;
    c.strokeStyle = color;
    c.stroke();
  }
}
