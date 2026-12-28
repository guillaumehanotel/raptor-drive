import * as THREE from 'three';

const SMALLEST = 0.0048; // share of its distance
/** m from what the sun follows: no shadow is drawn further. The least of what casts one: under two points of the shadow map. */
const SHADED = 88, CAST = 0.18;
/** m: points closer than this are one, on the coarser models. Each serves from where that is two points of the screen. */
const MERGED = [0, 0.07, 0.24, 0.8, 1.15], FROM = 0.0032;
/** One more model, for the shadows: all of its points welded, so that no light comes through where an edge was taken away. */
const WELD = 0.1, MODELS = [...MERGED, WELD], WELDED = MERGED.length;
/** Neighbours, from the largest piece to the smallest: a shorter list is then the same place without its details. */
export interface Cell { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number; sizes: Float32Array; /** Where each piece ends in `index`, for each model from fine to coarse. */ ends: Uint32Array[]; start: number[] }
export type List = Uint32Array | Uint16Array;
export interface Order { index: List[]; cells: Cell[] }

/** Writes the triangles of one piece without those that vanish once its close points are one. Same points as before: only the list is shorter. */
class Merger {
  private spot = new Int32Array(1024);
  private own = new Int32Array(1024);
  constructor(private readonly position: ArrayLike<number>, private readonly normal: ArrayLike<number>) {}
  write(from: List, start: number, end: number, to: List, at: number, near: number, weld: boolean): number {
    const { position: p, normal: n } = this;
    let low = Infinity, high = -1;
    for (let k = start; k < end; k++) { const v = from[k]; if (v < low) low = v; if (v > high) high = v; }
    const count = high - low + 1;
    if (count <= 0) return at;
    if (count > this.spot.length) { this.spot = new Int32Array(count * 2); this.own = new Int32Array(count * 2); }
    const { spot, own } = this, large = count > 500, grid = new Map<string, number>(), chosen: number[] = [], kept = new Map<number, number>();
    spot.fill(-1, 0, count);
    for (let k = start; k < end; k++) {
      const v = from[k], i = v - low;
      if (spot[i] >= 0) continue;
      const x = p[v * 3], y = p[v * 3 + 1], z = p[v * 3 + 2];
      let found = -1;
      if (large) { const key = `${Math.round(x / near)},${Math.round(y / near)},${Math.round(z / near)}`; found = grid.get(key) ?? -1; if (found < 0) { grid.set(key, chosen.length); } }
      else for (let c = 0; c < chosen.length; c++) { const o = chosen[c] * 3, dx = p[o] - x, dy = p[o + 1] - y, dz = p[o + 2] - z; if (dx * dx + dy * dy + dz * dz < near * near) { found = c; break; } }
      if (found < 0) { found = chosen.length; chosen.push(v); }
      spot[i] = found;
      // Two sides of an edge keep their own light.
      const key = found * 125 + (Math.round(n[v * 3] / 64) + 2) * 25 + (Math.round(n[v * 3 + 1] / 64) + 2) * 5 + Math.round(n[v * 3 + 2] / 64) + 2, first = kept.get(key);
      if (first === undefined) kept.set(key, v);
      own[i] = weld ? chosen[found] : first ?? v;
    }
    const first = at;
    for (let k = start; k < end; k += 3) {
      const a = from[k] - low, b = from[k + 1] - low, c = from[k + 2] - low;
      if (spot[a] === spot[b] || spot[b] === spot[c] || spot[a] === spot[c]) continue;
      to[at++] = own[a]; to[at++] = own[b]; to[at++] = own[c];
    }
    // A long wire would go as a whole: it stays as it was.
    if (at === first) for (let k = start; k < end; k++) to[at++] = from[k];
    return at;
  }
}
/** Sorts the triangles by place, then by size. */
export function sort(geometry: THREE.BufferGeometry, marks: number[], side: number): Order {
  const index = geometry.index!.array as Uint32Array | Uint16Array, position = geometry.attributes.position.array, count = marks.length, size = new Float32Array(count), box = new Float32Array(count * 6), places = new Map<string, number[]>();
  for (let m = 0; m < count; m++) {
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let k = marks[m], end = marks[m + 1] ?? index.length; k < end; k++) { const v = index[k] * 3, x = position[v], y = position[v + 1], z = position[v + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    if (x1 < x0) continue;
    // The middle one of its three sides: a wire is long, and thin all the same. A wall counts by its area: without it a house has no body left.
    const sides = [x1 - x0, y1 - y0, z1 - z0].sort((a, b) => a - b);
    size[m] = sides[1] > 2.4 ? Math.sqrt(sides[1] * sides[2]) : Math.max(sides[1], sides[2] * 0.12);
    box.set([x0, y0, z0, x1, y1, z1], m * 6);
    const place = `${Math.floor((x0 + x1) / 2 / side)},${Math.floor((z0 + z1) / 2 / side)}`, there = places.get(place);
    if (there) there.push(m); else places.set(place, [m]);
  }
  const Kind = index.constructor as Uint32ArrayConstructor, cells: Cell[] = [], lists: number[][] = [...places.values()].map((list) => list.sort((a, b) => size[b] - size[a]));
  for (const list of lists) {
    const cell: Cell = { x0: Infinity, y0: Infinity, z0: Infinity, x1: -Infinity, y1: -Infinity, z1: -Infinity, sizes: Float32Array.from(list, (m) => size[m]), ends: MODELS.map(() => new Uint32Array(list.length)), start: MODELS.map(() => 0) };
    for (const m of list) { const o = m * 6; cell.x0 = Math.min(cell.x0, box[o]); cell.y0 = Math.min(cell.y0, box[o + 1]); cell.z0 = Math.min(cell.z0, box[o + 2]); cell.x1 = Math.max(cell.x1, box[o + 3]); cell.y1 = Math.max(cell.y1, box[o + 4]); cell.z1 = Math.max(cell.z1, box[o + 5]); }
    cells.push(cell);
  }
  const merger = new Merger(position, geometry.attributes.normal.array), models: List[] = [];
  MODELS.forEach((near, l) => {
    const from = l === WELDED ? 0 : l - 1, before = models[from], next = new Kind(before?.length ?? index.length);
    let at = 0;
    lists.forEach((list, c) => {
      const cell = cells[c];
      cell.start[l] = at;
      list.forEach((m, k) => {
        if (l) at = merger.write(before, k ? cell.ends[from][k - 1] : cell.start[from], cell.ends[from][k], next, at, near, l === WELDED);
        else { const part = index.subarray(marks[m], marks[m + 1] ?? index.length); next.set(part, at); at += part.length; }
        cell.ends[l][k] = at;
      });
    });
    models.push(next.slice(0, at));
  });
  return { index: models, cells };
}
const gap = (v: number, low: number, high: number) => (v < low ? low - v : v > high ? v - high : 0);
/** How many of the triangles of a cell are at least this large: where they end. */
function until({ sizes, ends, start }: Cell, least: number, l: number): number {
  let low = 0, top = sizes.length;
  while (low < top) { const k = (low + top) >> 1; if (sizes[k] >= least) low = k + 1; else top = k; }
  return low ? ends[l][low - 1] : start[l];
}

const model = (away: number) => { let l = MERGED.length - 1; while (MERGED[l] > away * FROM) l--; return l; };
/** One mesh whose list of triangles is written again as the eye moves: what casts a shadow, then what is seen. */
export class Trimmed {
  readonly eye = new THREE.Vector3(Infinity, 0, 0);
  private readonly sin: number;
  private readonly cos: number;
  private cast = 0;
  private count = 0;

  constructor(private readonly mesh: THREE.Mesh, private readonly order: Order, turn: number, private readonly far: boolean) {
    this.sin = Math.sin(turn); this.cos = Math.cos(turn);
    const { geometry } = mesh;
    if (far) return;
    mesh.onBeforeShadow = () => geometry.setDrawRange(0, this.cast);
    mesh.onAfterShadow = () => geometry.setDrawRange(this.cast, this.count);
  }

  /** `around`: what the shadows follow. */
  write(eye: THREE.Vector3, high: number, around: THREE.Vector3): void {
    this.eye.copy(eye);
    const { order: { index, cells }, sin, cos, far, mesh: { geometry } } = this, ex = eye.x * cos - eye.z * sin, ez = eye.x * sin + eye.z * cos, ax = around.x * cos - around.z * sin, az = around.x * sin + around.z * cos;
    const share = SMALLEST * (far ? (high < 14 ? 3.4 : 1.25) : 1);
    // First the length, to find room for it.
    let total = 0;
    for (const cell of cells) { const away = this.away(cell, ex, eye.y, ez), l = model(away); total += until(cell, share * away, l) - cell.start[l]; if (this.shades(cell, ax, az)) total += until(cell, Math.max(CAST, share * away), WELDED) - cell.start[WELDED]; }
    let list = geometry.index!;
    if (list.count < total) { list = new THREE.BufferAttribute(new (index[0].constructor as Uint32ArrayConstructor)(Math.ceil(total * 1.2)), 1); list.setUsage(THREE.DynamicDrawUsage); geometry.setIndex(list); }
    const to = list.array as Uint32Array;
    let at = 0;
    for (const cast of [true, false]) {
      for (const cell of cells) {
        if (cast && !this.shades(cell, ax, az)) continue;
        const away = this.away(cell, ex, eye.y, ez), l = cast ? WELDED : model(away), end = until(cell, cast ? Math.max(CAST, share * away) : share * away, l);
        if (end > cell.start[l]) { to.set(index[l].subarray(cell.start[l], end), at); at += end - cell.start[l]; }
      }
      if (cast) this.cast = at;
    }
    this.count = at - this.cast;
    list.clearUpdateRanges(); list.addUpdateRange(0, at); list.needsUpdate = true;
    geometry.setDrawRange(this.cast, this.count);
  }
  private shades(cell: Cell, x: number, z: number): boolean { return !this.far && Math.hypot(gap(x, cell.x0, cell.x1), gap(z, cell.z0, cell.z1)) < SHADED; }
  private away(cell: Cell, x: number, y: number, z: number): number { return Math.sqrt(gap(x, cell.x0, cell.x1) ** 2 + gap(y, cell.y0, cell.y1) ** 2 + gap(z, cell.z0, cell.z1) ** 2 + 1); }
}
