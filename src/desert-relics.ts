import { Color } from 'three';
import type { Shape } from './cactus';

/** At the same scale each stands about a metre tall. +z faces the old pool or the crater. */
type Detail = 0 | 1 | 2; // silhouette, middle distance, close
type Section = [out: number, height: number, radius: number, tint: Color];
const TAU = Math.PI * 2;
const SANDSTONE = new Color(0xbb7551), OCHRE = new Color(0xe4a24e), BISQUE = new Color(0xffdaa1);
const COPPER = new Color(0x398581), GLAZE = new Color(0x65bca5), SOOT = new Color(0x392937);
const ROOT = new Color(0x582e36), POD = new Color(0x798747), THORN = new Color(0xe6bc77);
const PLUM = new Color(0x86294d), FLOWER = new Color(0xeb418e), POLLEN = new Color(0xff9fca);

function point(shape: Shape, x: number, y: number, z: number, tint: Color, brightness = 1): void {
  shape.points.push(x, y, z);
  shape.colors.push(tint.r * brightness, tint.g * brightness, tint.b * brightness);
}

/** A pipe or shoot in one upright plane. Each section carries its own colour, so rings of glaze and
 * bands of brass stay on the same material as the stone. The dark end of a pipe sits inside its mouth. */
function sweep(shape: Shape, turn: number, path: Section[], sides: number, flutes = false, pipe = false): void {
  const c = Math.cos(turn), s = Math.sin(turn), first = shape.points.length / 3;
  for (let k = 0; k < path.length; k++) {
    const [out, y, radius, tint] = path[k], a = path[Math.max(0, k - 1)], b = path[Math.min(k + 1, path.length - 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
    for (let i = 0; i < sides; i++) {
      const angle = i * TAU / sides, dark = flutes && i % 2, r = dark ? radius * 0.83 : radius;
      const u = r * Math.cos(angle) / length, w = r * Math.sin(angle), x = out + u * dy;
      point(shape, c * x + s * w, y - u * dx, s * x - c * w, tint, dark ? 0.55 : 1);
      if (k === 0) continue;
      const p = first + (k - 1) * sides + i, q = first + (k - 1) * sides + (i + 1) % sides;
      shape.index.push(p, q, p + sides, q, q + sides, p + sides);
    }
  }
  const last = first + (path.length - 1) * sides, top = shape.points.length / 3;
  if (sides === 3) {
    shape.index.push(last, last + 1, last + 2, first + 2, first + 1, first);
    return;
  }
  const [x, y, , tint] = path[path.length - 1];
  point(shape, c * x, y, s * x, pipe ? SOOT : tint);
  point(shape, c * path[0][0], path[0][1], s * path[0][0], path[0][3]);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    shape.index.push(last + i, last + j, top, first + j, first + i, top + 1);
  }
}

/** A length of the irrigation line. Water went through two upturned calyxes. A tear of glazed clay
 * stands between them. On the broken one only a bent nozzle and the stump of a pipe remain. */
export function irrigation(shape: Shape, broken: boolean, detail: Detail): void {
  const fine = detail === 2, sides = [4, 6, 12][detail], arm = [3, 4, 8][detail];
  const foot: Section[] = [[0, -0.08, 0.17, SANDSTONE], [0, 0.13, 0.145, OCHRE]];
  if (fine) foot.push([0, 0.15, 0.15, BISQUE], [0, 0.19, 0.15, COPPER], [0, 0.22, 0.105, GLAZE]);
  if (detail) foot.push([0, 0.32, 0.095, SANDSTONE]);
  foot.push([0, 0.54, 0.115, BISQUE]);
  if (fine) foot.push([0, 0.56, 0.142, OCHRE], [0, 0.61, 0.142, COPPER]);
  foot.push([0, 0.66, 0.118, GLAZE], [0, 0.71, 0.085, broken ? SANDSTONE : OCHRE]);
  if (broken && fine) foot.push([0, 0.716, 0.066, SOOT]);
  sweep(shape, 0, foot, sides, false, broken);

  for (const sign of [-1, 1]) {
    const short = broken && sign < 0, lip = !broken ? 0.81 : short ? 0.57 : 0.98;
    const x = short ? 0.25 : 0.295, end = short ? 0.305 : 0.31;
    const pipe: Section[] = [[0, 0.55, 0.067, COPPER], [0.19, 0.55, 0.055, GLAZE]];
    if (!short) pipe.push([x, 0.63, 0.047, COPPER]);
    if (detail) pipe.push([x, lip - (short ? 0.01 : 0.045), 0.069, OCHRE]);
    pipe.push([end, lip, 0.075, short ? SANDSTONE : BISQUE]);
    if (fine) pipe.push([end + 0.06 * (end - x), lip + (short ? 0.0006 : 0.0027), 0.053, SOOT]);
    sweep(shape, sign < 0 ? Math.PI : 0, pipe, arm, false, true);
    if (broken) continue;
    // Both sides of the hollow droplet meet at the point, even in silhouette.
    const leaf: Section[] = [[0, 0.69, 0.04, COPPER], [0.106, 0.8, 0.028, GLAZE]];
    if (detail) leaf.push([0.088, 0.88, 0.022, GLAZE]);
    leaf.push([0, 1.01, 0.018, OCHRE]);
    sweep(shape, sign < 0 ? Math.PI : 0, leaf, arm);
  }
  if (!broken && detail) sweep(shape, 0, [[0, 0.68, 0.023, SANDSTONE], [0, 0.79, 0.052, OCHRE], [0, 0.89, 0.008, BISQUE]], arm);
  if (fine) for (let n = 0; n < 6; n++) {
    // Leaves in relief around the pot. The colours echo the two nozzles.
    sweep(shape, TAU * n / 6, [[0.071, 0.22, 0.012, COPPER], [0.101, 0.37, 0.037, GLAZE], [0.11, 0.5, 0.006, OCHRE]], 4);
  }
}

/** A thistle bulb split into ribs, with hooked arms. The second form carries two smaller heads. */
export function blight(shape: Shape, fork: boolean, detail: Detail): void {
  const sides = [4, 6, 14][detail], stem = [3, 4, 6][detail], fine = detail === 2;
  const pod: Section[] = [[0, -0.08, 0.104, ROOT], [0, 0.12, 0.097, ROOT]];
  if (detail) pod.push([0, 0.24, 0.145, POD]);
  pod.push([0, 0.36, fork ? 0.14 : 0.186, POD], [0, fork ? 0.5 : 0.63, 0.067, ROOT]);
  sweep(shape, 0, pod, sides, fine);
  const head = (turn: number, out: number, top: number, width: number) => {
    const bud: Section[] = [[0, fork ? 0.41 : 0.55, 0.055, POD]];
    if (detail) bud.push([out * 0.9, top - 1.9 * width, 0.45 * width, POD]);
    bud.push([out, top - width, width, PLUM], [out * 1.05, top, width * 0.25, FLOWER]);
    sweep(shape, turn, bud, sides, fine);
    if (!fine) return;
    const petals = 11;
    for (let i = 0; i < petals; i++) {
      const n = shape.points.length, angle = TAU * i / petals, r = width * (i % 2 ? 0.7 : 1);
      sweep(shape, angle, [[width * 0.42, top - 1.23 * width, width * 0.32, PLUM],
        [r, top - width * 0.49, width * 0.35, FLOWER], [r * 1.18, top + (i % 2 ? 0.14 : -0.15) * width, width * 0.025, POLLEN]], 3);
      for (let j = n; j < shape.points.length; j += 3) {
        shape.points[j] += Math.cos(turn) * out;
        shape.points[j + 2] += Math.sin(turn) * out;
      }
    }
  };
  if (fork) {
    head(0.7, 0.175, 0.98, 0.106);
    head(3.75, 0.203, 0.75, 0.09);
  } else head(Math.PI / 2, 0.04, 0.98, 0.148);
  for (const sign of [-1, 1]) {
    const height = sign > 0 ? 0.61 : 0.49;
    const curl: Section[] = [[0, 0.23, 0.054, ROOT], [0.235, 0.195, 0.04, ROOT], [0.335, height - 0.08, 0.03, POD]];
    if (detail) curl.push([0.307, height, 0.025, POD], [0.24, height + 0.01, 0.02, THORN]);
    curl.push([0.21, height - 0.045, 0.008, THORN]);
    sweep(shape, sign > 0 ? 0.4 : 2.74, curl, stem, fine);
  }
  if (fine) for (let i = 0; i < 13; i++) {
    const y = 0.22 + 0.022 * i, r = fork ? 0.104 : 0.123;
    sweep(shape, i * 2.4, [[r, y, 0.025, ROOT], [r + 0.11, y + 0.073, 0.003, THORN]], 3);
  }
}

const SALT = new Color(0xe4fded), WATER = new Color(0x52d5d3), DEPTH = new Color(0x276681);
/** Crystal faces do not share vertices. Each facet catches a different light, even with smooth normals. */
export function crystal(shape: Shape, detail: Detail): void {
  const sides = detail ? 6 : 4, count = [3, 4, 7][detail];
  for (let n = 0; n < count; n++) {
    const turn = Math.PI / 2 + n * 2.4, c = Math.cos(turn), s = Math.sin(turn);
    const height = [1, 0.63, 0.48, 0.39, 0.24, 0.32, 0.28][n], radius = 0.064 + 0.065 * height;
    const foot = n === 0 ? 0 : 0.105 + 0.014 * n, lean = n === 0 ? 0.098 : height * 0.38;
    for (let i = 0; i < sides; i++) {
      const first = shape.points.length / 3, bright = 0.67 + 0.32 * ((i + n) % 3) / 2;
      const edge = (t: number, radius: number, tint: Color) => {
        const out = foot + lean * t;
        for (const k of [i, i + 1]) {
          const a = turn + TAU * k / sides;
          point(shape, out * c + radius * Math.cos(a), t * height, out * s - radius * Math.sin(a), tint, bright);
        }
      };
      edge(-0.085 / height, radius, detail === 2 ? SANDSTONE : DEPTH);
      if (detail === 2) {
        edge(0.16, radius * 1.05, DEPTH);
        edge(0.68, radius, WATER);
      }
      edge(0.81, radius * 0.92, WATER);
      const tip = shape.points.length / 3;
      point(shape, (foot + lean) * c, height, (foot + lean) * s, SALT, bright);
      for (let k = first; k < tip - 2; k += 2) shape.index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      shape.index.push(tip - 2, tip - 1, tip);
    }
  }
}
