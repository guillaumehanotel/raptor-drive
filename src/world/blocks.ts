import { areaOf } from './geometry';

/**
 * THE BLOCKS OF A TOWN. A town is not built house by house along its streets: it is built block by block, and a block is
 * what its streets leave between them. They are found here from the ways that lie on the ground (the faces of that
 * drawing), each with the pieces of street that bound it — so that a block can be given a use, a yard, a way through.
 */
export interface BlockSide {
  /** The piece of way, and whether the block is walked round along it from its first end (1) or from its second (-1). */
  edge: number; way: 1 | -1;
}
export interface Block {
  id: number;
  /** Its outline along the middle of its streets: x, z. Closed without repeating its first point. */
  points: number[][];
  /** m², inside the middle of its streets. */
  area: number;
  /** Its middle. */
  x: number; z: number;
  sides: BlockSide[];
  /** m: its width where it is the narrowest, more or less (twice the farthest one gets from its edge). */
  girth: number;
  district?: string;
}
interface Knot { x: number; z: number }
interface Piece { id: number; a: number; b: number; line: number[][] }

/** The faces of the drawing made by the pieces of way given. The land outside them all is not a block. */
export function blocksOf(nodes: readonly Knot[], pieces: readonly Piece[]): Block[] {
  // Two half-pieces a piece: 2k goes from its first end, 2k + 1 comes back.
  const count = pieces.length * 2, from = (h: number) => (h & 1 ? pieces[h >> 1].b : pieces[h >> 1].a);
  const heading = (h: number): number => {
    const { line } = pieces[h >> 1], n = line.length, back = h & 1, first = line[back ? n - 1 : 0];
    // A few metres along, not the very first step: two streets that leave a crossing side by side are told apart.
    let k = 1;
    while (k < n - 1 && Math.hypot(line[back ? n - 1 - k : k][0] - first[0], line[back ? n - 1 - k : k][1] - first[1]) < 4) k++;
    const p = line[back ? n - 1 - k : k];
    return Math.atan2(p[1] - first[1], p[0] - first[0]);
  };
  const around: number[][] = nodes.map(() => []), angle = new Float64Array(count);
  for (let h = 0; h < count; h++) { angle[h] = heading(h); around[from(h)].push(h); }
  for (const list of around) list.sort((p, q) => angle[p] - angle[q]);
  const slot = new Int32Array(count);
  around.forEach((list) => list.forEach((h, i) => { slot[h] = i; }));
  /** After a half-piece, the one that leaves its far end just next to the way back. */
  const next = (h: number): number => { const twin = h ^ 1, list = around[from(twin)]; return list[(slot[twin] + 1) % list.length]; };
  const seen = new Uint8Array(count), faces: { sides: BlockSide[]; points: number[][]; signed: number }[] = [];
  for (let start = 0; start < count; start++) {
    if (seen[start]) continue;
    const sides: BlockSide[] = [], points: number[][] = [];
    for (let h = start, guard = 0; !seen[h] && guard < 4000; h = next(h), guard++) {
      seen[h] = 1;
      const { line } = pieces[h >> 1], back = h & 1;
      sides.push({ edge: pieces[h >> 1].id, way: back ? -1 : 1 });
      for (let k = 0; k < line.length - 1; k++) { const p = line[back ? line.length - 1 - k : k]; points.push([p[0], p[1]]); }
    }
    if (points.length < 3) continue;
    let signed = 0;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) signed += points[j][0] * points[i][1] - points[i][0] * points[j][1];
    faces.push({ sides, points, signed: signed / 2 });
  }
  // The outside is walked the other way round, and is the widest of its kind.
  const positive = faces.filter((f) => f.signed > 0), negative = faces.filter((f) => f.signed < 0), sum = (list: typeof faces) => list.reduce((total, f) => total + Math.abs(f.signed), 0);
  const kept = positive.length && (!negative.length || positive.length > negative.length || (positive.length === negative.length && sum(positive) < sum(negative))) ? positive : negative;
  return kept.filter((f) => Math.abs(f.signed) > 40).map((f, id) => {
    const area = areaOf(f.points);
    let x = 0, z = 0;
    for (const p of f.points) { x += p[0]; z += p[1]; }
    x /= f.points.length; z /= f.points.length;
    return { id, points: f.points, area, x, z, sides: f.sides, girth: girthOf(f.points, x, z) };
  });
}

/** Twice the distance from the best of a few inner points to the outline: how wide the block is where one can stand the farthest from its streets. */
function girthOf(points: number[][], cx: number, cz: number): number {
  const gap = (x: number, z: number): number => {
    let best = Infinity, odd = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [ax, az] = points[j], [bx, bz] = points[i], ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)));
      best = Math.min(best, Math.hypot(x - ax - t * ex, z - az - t * ez));
      if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) odd = !odd;
    }
    return odd ? best : -best;
  };
  let best = gap(cx, cz);
  const step = Math.max(2, Math.sqrt(areaOf(points)) / 9);
  for (let n = 0; n < points.length; n += Math.max(1, Math.floor(points.length / 24))) for (const t of [0.25, 0.5, 0.75]) best = Math.max(best, gap(points[n][0] + (cx - points[n][0]) * t, points[n][1] + (cz - points[n][1]) * t));
  void step;
  return 2 * Math.max(0, best);
}
