import { minor, type Site } from './atlas';
import { BONE, GRAPHITE } from './palette';
import { drawPictogram } from './pictograms';
import type { Terrain } from './terrain';
import { CHUNK, type ChunkData, SIDE } from './worldgen';

const SIZE = 288; // CSS pixels
const RADIUS = 132;
const RANGE = { still: 260, fast: 620 }; // m, from the truck to the rim
const FAST = 50; // m/s
const ZOOM_RATE = 0.7; // 1/s
const SCALE_BAR = 250; // m
const CONTOUR = 7; // m of height between two lines
const REDRAW = 1 / 30; // s

// Paper map tints.
const SAND = [213, 189, 150];
const ROCK = [141, 112, 88];
const GRAVEL = [186, 164, 134];
const SALT = [240, 233, 218];
const TRAIL = [238, 219, 182];
const INK = [92, 68, 50];

/** Topographic map centered on the truck, turning with the view: up is always straight ahead. */
export class Minimap {
  private readonly context: CanvasRenderingContext2D;
  private readonly tiles = new WeakMap<ChunkData, HTMLCanvasElement>();
  private wait = 0;
  private range = RANGE.still;

  constructor(canvas: HTMLCanvasElement, private readonly scaleBar: HTMLElement, private readonly terrain: Terrain) {
    const ratio = Math.min(window.devicePixelRatio, 2);
    canvas.width = canvas.height = SIZE * ratio;
    this.context = canvas.getContext('2d')!;
    this.context.scale(ratio, ratio);
  }

  /** `goal` stays on the rim until it is in range. `view` is the direction shown upward, `heading` the one the truck points to (radians). Going fast shows farther. */
  update(x: number, z: number, view: number, heading: number, speed: number, dt: number, goal: { x: number; z: number } | null): void {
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
    for (const data of this.terrain.loadedChunks()) {
      const [left, top] = [data.cx * CHUNK - x, data.cz * CHUNK - z];
      if (Math.hypot(left + CHUNK / 2, top + CHUNK / 2) > this.range + CHUNK) continue;
      c.drawImage(this.tile(data), left, top, CHUNK + 2, CHUNK + 2); // the overlap hides the joints
      for (const site of data.sites) if (!minor(site)) sites.push(site);
    }
    c.restore();

    const toScreen = (dx: number, dz: number): [number, number] => [-dx * cos + dz * sin, -dx * sin - dz * cos];
    for (const site of sites) {
      const [px, py] = toScreen(site.x - x, site.z - z);
      c.fillStyle = site.kind === 'oasis' ? '#237878' : '#9d4228';
      c.strokeStyle = '#fff1d0';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(px, py - 7);
      c.lineTo(px + 6, py);
      c.lineTo(px, py + 7);
      c.lineTo(px - 6, py);
      c.closePath();
      c.fill();
      c.stroke();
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

    c.rotate(view - heading);
    c.beginPath();
    c.moveTo(0, -13);
    c.lineTo(9, 10);
    c.lineTo(0, 5);
    c.lineTo(-9, 10);
    c.closePath();
    this.ink(BONE, 2.5);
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

  /** Draw one missing tile around (x, z), or all of them, so that the first map does not have to. */
  prepare(x: number, z: number, all = false): void {
    for (const data of this.terrain.loadedChunks()) {
      if (this.tiles.has(data) || Math.hypot((data.cx + 0.5) * CHUNK - x, (data.cz + 0.5) * CHUNK - z) > RANGE.still + CHUNK) continue;
      this.tile(data);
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

  private tile(data: ChunkData): HTMLCanvasElement {
    const known = this.tiles.get(data);
    if (known) return known;
    const size = SIDE - 1;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const context = canvas.getContext('2d')!;
    const image = context.createImageData(size, size);
    const { heights, normals, surface, trail, routes } = data;
    for (let j = 0; j < size; j++) {
      for (let i = 0; i < size; i++) {
        const k = j * SIDE + i;
        const level = Math.floor(heights[k] / CONTOUR);
        const line = level !== Math.floor(heights[k + 1] / CONTOUR) || level !== Math.floor(heights[k + SIDE] / CONTOUR);
        const rock = surface[k * 4] > 0.4 || normals[k * 3 + 1] < 0.72 ? 1 : 0; // flat tints, as printed
        // Light from the top left of the sheet, whatever the real sun does: the map-making habit.
        const relief = 1 + 0.32 * (-normals[k * 3] - normals[k * 3 + 2]);
        for (let n = 0; n < 3; n++) {
          let v = SAND[n];
          v += (GRAVEL[n] - v) * Math.min(1, surface[k * 4 + 2] * 1.2);
          v += (SALT[n] - v) * surface[k * 4 + 1];
          v += (TRAIL[n] - v) * Math.min(1, trail[k] * 1.6);
          if (rock) v = ROCK[n];
          const wet = routes[k * 4 + 3] ?? 0;
          if (wet > 0) v += ([78, 144, 136][n] - v) * wet;
          else v *= 1 + wet * 0.45;
          const road = routes[k * 4];
          if (road > 0) v += ((routes[k * 4 + 2] > 0 ? 70 : INK[n] + 30) - v) * (0.45 + road * 0.55);
          v *= relief;
          if (line) v += (INK[n] - v) * (rock ? 0.5 : 0.38);
          image.data[(j * size + i) * 4 + n] = v;
        }
        image.data[(j * size + i) * 4 + 3] = 255;
      }
    }
    context.putImageData(image, 0, 0);
    this.tiles.set(data, canvas);
    return canvas;
  }
}
