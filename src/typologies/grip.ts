import * as THREE from 'three';
import type { Builder, P3 } from '../architecture/mesh';

const SAP = 0xd873e6, SKIN = 0x8e3fa8;

/** The first wall met from the street at (x, y). Null over the roof and in front of an empty passage. */
function facing({ hull: { position: p, index } }: Builder, x: number, y: number, far = -2.6): { z: number } | null {
  let best = -Infinity;
  for (let k = 0; k < index.length; k += 3) {
    const a = index[k] * 3, b = index[k + 1] * 3, c = index[k + 2] * 3, ax = p[a] - x, bx = p[b] - x, cx = p[c] - x;
    if ((ax > 0 && bx > 0 && cx > 0) || (ax < 0 && bx < 0 && cx < 0)) continue;
    const ay = p[a + 1] - y, by = p[b + 1] - y, cy = p[c + 1] - y, u = bx * cy - cx * by, v = cx * ay - ax * cy, w = ax * by - bx * ay;
    if ((u < 0 || v < 0 || w < 0) && (u > 0 || v > 0 || w > 0)) continue;
    const sum = u + v + w;
    if (Math.abs(sum) < 1e-9) continue;
    const z = (u * p[a + 2] + v * p[b + 2] + w * p[c + 2]) / sum;
    if (z > best) best = z;
  }
  return best > far && best < 3 ? { z: best } : null;
}

/**
 * What the Porte-Greffe does to a front, whatever the front: one stock comes out of the ground at a corner, as thick as
 * somebody, and opens like a hand over the wall. Its fingers follow the joints, pass over the top and hold it from behind.
 * After everything else has been drawn, in the frame of the house.
 */
export function grip(b: Builder, level: number, wide: number, high: number): void {
  if (level <= 0.02) return;
  const side = b.random() < 0.5 ? -1 : 1, bark = new THREE.Color(0x5a3b34), dark = new THREE.Color(0x3b2430), own = new THREE.Color();
  // A hand: its fingers leave the same wrist, low and long toward the far side, short and upright near the corner.
  const hand = (from: number, way: number, strength: number, count: number) => {
    for (let k = 0; k < count; k++) b.apart(() => {
      const t0 = count > 1 ? k / (count - 1) : 0.5, up = 0.35 + 1.05 * t0, phase = b.random() * 6, thick = b.between(0.1, 0.15) * (0.6 + 0.7 * strength) * (1.15 - 0.35 * Math.abs(t0 - 0.4)), long = (2.2 + (0.5 + 0.55 * strength) * Math.hypot(wide * Math.cos(up), high * Math.sin(up) * 1.15)) * b.between(0.85, 1.1), steps = Math.round(long / 0.16), line: P3[] = [];
      let x = from + way * (k - count / 2) * 0.1, y = -0.3, turn = Math.PI / 2 - 0.12 * b.random(), z = 0.5, over = 0;
      for (let i = 0; i <= steps && over < 13; i++) {
        const t = i / steps, hit = over > 1 || y < 0.05 ? null : facing(b, x, y);
        if (hit) { over = 0; z += (hit.z + thick * (0.5 - 0.35 * t) - z) * (hit.z > z ? 0.8 : 0.42); } else if (y > 0.4) over++;
        line.push([x, y, z]);
        if (over > 1) {
          // Past the top it folds back like a finger over an edge, and comes down behind.
          const fold = Math.min(2.3, (over - 1) * 0.3);
          x += way * Math.cos(turn) * 0.08; y += Math.cos(fold) * 0.13; z -= Math.sin(fold) * 0.15;
          continue;
        }
        // It bends toward its own way, then wanders.
        turn += (up + 0.55 * Math.sin(t * 8 + phase) + 0.2 * Math.sin(t * 19 + phase * 2) - turn) * 0.16;
        x += way * Math.cos(turn) * 0.16; y += Math.sin(turn) * 0.16;
      }
      if (line.length < 8) return;
      const points = new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(...p))).getPoints(line.length * 2).map(({ x: px, y: py, z: pz }) => [px, py, pz] as P3);
      const swell = (t: number) => thick * (1.45 * (1 - t) ** 1.3 + 0.16) * (1 + 0.2 * Math.sin(t * 27 + phase) + 0.1 * Math.sin(t * 71 + phase)) + 0.006;
      b.tube(points, swell, 9, { color: own.copy(bark).lerp(dark, b.random()).getHex(), kind: 'wood', wear: 0.12, ghost: true });
      // The sap beats in one groove that turns around it, seen here and there.
      for (let from2 = 4; from2 < points.length * 0.8; from2 += 14 + Math.floor(b.random() * 12)) {
        const part = points.slice(from2, from2 + 5 + Math.floor(b.random() * 5)).map(([px, py, pz], i): P3 => { const r = swell((from2 + i) / points.length) * 0.97, a = 0.6 * Math.sin((from2 + i) * 0.35 + phase); return [px + Math.sin(a) * r, py, pz + Math.cos(a) * r]; });
        if (part.length > 3) b.tube(part, (t) => 0.003 + 0.011 * Math.sin(Math.PI * t) * (0.6 + strength), 5, { color: SAP, kind: 'lamp', glow: 0.5, ghost: true });
      }
      // Hairs: they leave it and lie flat on the wall.
      for (let n = 0; n < 3 + strength * 9; n++) {
        const at = Math.floor(b.between(0.1, 0.95) * (points.length - 1)), [px, py] = points[at], a = b.between(0.3, 2.6), reach = b.between(0.3, 0.95) * (0.5 + strength), bend = b.between(-0.9, 0.9), hair: P3[] = [points[at]];
        for (let i = 1; i <= 8; i++) { const t = i / 8, hx = px + way * Math.cos(a + bend * t) * reach * t, hy = py + Math.sin(a + bend * t) * reach * t, hit = facing(b, hx, hy); if (!hit || Math.abs(hit.z - hair[hair.length - 1][2]) > 0.4) break; hair.push([hx, hy, hit.z + 0.012]); }
        if (hair.length > 4) b.tube(hair, (t) => thick * 0.26 * (1 - t) ** 1.4 + 0.004, 6, { color: n % 4 ? dark.getHex() : SKIN, kind: 'wood', ghost: true });
      }
    });
  };
  hand(side * wide * 0.52, -side, level, Math.round(2 + level * 3));
  if (level > 0.6) hand(-side * wide * 0.5, side, level * 0.55, 2);
}
