import { minor, type Site } from './atlas';
import type { Discoveries } from './discovery';
import { BONE, GRAPHITE } from './palette';
import { INK, paper, relief, SAND } from './paper';
import { drawPete, drawPictogram } from './pictograms';
import { drawSite, drawUnknown } from './site-icons';
import { distanceTo, type Terrain } from './terrain';
import { FULL, type Sheet, sizeOf } from './survey';
import { SIDE } from './worldgen';

const SIZE = 288; // CSS pixels
const RADIUS = 132;
const RANGE = { still: 260, fast: 620 }; // m, from the truck to the rim
const FAST = 50; // m/s
const ZOOM_RATE = 0.7; // 1/s
const SCALE_BAR = 250; // m
const CONTOUR = 7; // m of height between two lines
const REDRAW = 1 / 30; // s

/** Topographic map centered on the truck, turning with the view: up is always straight ahead. */
export class Minimap {
  private readonly context: CanvasRenderingContext2D;
  private readonly pictures = new WeakMap<Sheet, HTMLCanvasElement>();
  private wait = 0;
  private range = RANGE.still;

  constructor(canvas: HTMLCanvasElement, private readonly scaleBar: HTMLElement, private readonly terrain: Terrain, private readonly discoveries: Discoveries) {
    const ratio = Math.min(window.devicePixelRatio, 2);
    canvas.width = canvas.height = SIZE * ratio;
    this.context = canvas.getContext('2d')!;
    this.context.scale(ratio, ratio);
  }

  /** `goal` and `parked`, the vehicle Pete got out of, stay on the rim until they are in range. `view` is the direction shown upward, `heading` the one the truck points to (radians). Going fast shows farther. */
  update(x: number, z: number, view: number, heading: number, speed: number, dt: number, goal: { x: number; z: number } | null, parked: { x: number; z: number } | null = null): void {
    const wanted = RANGE.still + (RANGE.fast - RANGE.still) * Math.min(1, Math.abs(speed) / FAST);
    this.range += (wanted - this.range) * (1 - Math.exp(-ZOOM_RATE * dt));
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = REDRAW;

    const c = this.context;
    const scale = RADIUS / this.range;
    this.scaleBar.style.width = `${Math.round(SCALE_BAR * scale)}px`;
    const [sin, cos] = [Math.sin(view) * scale, Math.cos(view) * scale];
    c.clearRect(0, 0, SIZE, SIZE);
    c.save();
    c.translate(SIZE / 2, SIZE / 2);

    c.save();
    c.beginPath();
    c.arc(0, 0, RADIUS, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = `rgb(${SAND.join(' ')})`;
    c.fillRect(-RADIUS, -RADIUS, SIZE, SIZE);
    c.save();
    c.transform(-cos, -sin, sin, -cos, 0, 0); // meters from the truck, along the world axes
    const sites: Site[] = [];
    // The coarse ground first: the finer one covers it where it is known.
    for (const sheet of this.terrain.sheets()) {
      const size = sizeOf(sheet.level);
      if (distanceTo(sheet.i, sheet.j, x, z, size) > this.range) continue;
      const overlap = size / (SIDE - 1); // hides the joints
      c.drawImage(this.picture(sheet), sheet.i * size - x, sheet.j * size - z, size + overlap, size + overlap);
    }
    for (const { sites: all } of this.terrain.tiles()) for (const site of all) if (!minor(site) && Math.hypot(site.x - x, site.z - z) < this.range + 40) sites.push(site);
    c.restore();

    const toScreen = (dx: number, dz: number): [number, number] => [-dx * cos + dz * sin, -dx * sin - dz * cos];
    for (const site of sites) {
      const [px, py] = toScreen(site.x - x, site.z - z);
      if (this.discoveries.knows(site)) drawSite(c, site.kind, px, py, 24);
      else drawUnknown(c, px, py, 24);
    }
    // The start stays on the rim when it is out of range.
    const [sx, sy] = toScreen(-x, -z);
    const inside = Math.min(1, (RADIUS - 14) / Math.max(Math.hypot(sx, sy), 1));
    drawPictogram(c, 'start', sx * inside, sy * inside, 16);
    if (goal) {
      const [gx, gy] = toScreen(goal.x - x, goal.z - z);
      const within = Math.min(1, (RADIUS - 14) / Math.max(Math.hypot(gx, gy), 1));
      drawPictogram(c, 'goal', gx * within, gy * within, 20);
    }

    if (parked) {
      const [px, py] = toScreen(parked.x - x, parked.z - z), within = Math.min(1, (RADIUS - 16) / Math.max(Math.hypot(px, py), 1));
      drawPictogram(c, 'vehicle', px * within, py * within, 24);
    }

    c.rotate(view - heading);
    if (parked) drawPete(c, 25);
    else {
      c.beginPath();
      c.moveTo(0, -13);
      c.lineTo(9, 10);
      c.lineTo(0, 5);
      c.lineTo(-9, 10);
      c.closePath();
      this.ink(BONE, 2.5);
    }
    c.restore();

    c.beginPath();
    c.arc(0, 0, RADIUS, 0, Math.PI * 2);
    c.lineWidth = 2.5;
    c.strokeStyle = BONE;
    c.stroke();

    // Degrees along the rim, turning with the north.
    const [nx, ny] = toScreen(0, -1 / scale);
    const north = Math.atan2(ny, nx);
    for (const [step, length, width] of [[10, 5, 1], [30, 9, 2]]) {
      c.beginPath();
      for (let angle = 0; angle < 360; angle += step) {
        const a = north + (angle * Math.PI) / 180;
        c.moveTo(Math.cos(a) * RADIUS, Math.sin(a) * RADIUS);
        c.lineTo(Math.cos(a) * (RADIUS - length), Math.sin(a) * (RADIUS - length));
      }
      c.lineWidth = width;
      c.stroke();
    }
    c.beginPath();
    c.arc(nx * RADIUS, ny * RADIUS, 11, 0, Math.PI * 2);
    c.fillStyle = GRAPHITE;
    c.fill();
    c.fillStyle = BONE;
    c.font = '700 16px "Barlow Condensed", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('N', nx * RADIUS, ny * RADIUS + 1);
    c.restore();
  }

  /** Draw one missing picture around (x, z), or all of them, so that the first map does not have to. */
  prepare(x: number, z: number, all = false): void {
    for (const sheet of this.terrain.sheets()) {
      if (this.pictures.has(sheet) || distanceTo(sheet.i, sheet.j, x, z, sizeOf(sheet.level)) > RANGE.still) continue;
      this.picture(sheet);
      if (!all) return;
    }
  }

  private ink(fill: string, line: number): void {
    const c = this.context;
    c.lineWidth = line;
    c.lineJoin = 'round';
    c.strokeStyle = GRAPHITE;
    c.fillStyle = fill;
    c.stroke();
    c.fill();
  }

  private picture(sheet: Sheet): HTMLCanvasElement {
    const known = this.pictures.get(sheet);
    if (known) return known;
    const size = SIDE - 1;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const context = canvas.getContext('2d')!;
    const image = context.createImageData(size, size);
    const { heights, slopes, surface, trail, routes } = sheet, color = [0, 0, 0], height = (k: number) => Math.floor(heights[k * 2] / CONTOUR);
    for (let j = 0; j < size; j++) {
      for (let i = 0; i < size; i++) {
        const k = j * SIDE + i;
        const line = height(k) !== height(k + 1) || height(k) !== height(k + SIDE), nx = slopes[k * 4] / FULL, nz = slopes[k * 4 + 1] / FULL;
        const rock = surface[k * 4] > 0.4 * 255 || Math.hypot(nx, nz) > 0.694;
        const light = relief(nx, nz), road = routes[k * 4];
        paper(color, { rock, salt: surface[k * 4 + 1] / 255, gravel: surface[k * 4 + 2] / 255, trail: trail[k] / 255, mud: routes[k * 4 + 3] ?? 0 });
        for (let n = 0; n < 3; n++) {
          let v = color[n];
          if (road > 0) v += ((routes[k * 4 + 2] > 0 ? 70 : INK[n] + 30) - v) * (0.45 + road * 0.55);
          v *= light;
          if (line) v += (INK[n] - v) * (rock ? 0.5 : 0.38);
          image.data[(j * size + i) * 4 + n] = v;
        }
        image.data[(j * size + i) * 4 + 3] = 255;
      }
    }
    context.putImageData(image, 0, 0);
    this.pictures.set(sheet, canvas);
    return canvas;
  }
}
