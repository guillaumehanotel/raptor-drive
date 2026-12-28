import { archway, box, carve, ellipsoid, fuse, prism, rect } from '../architecture/clay/sdf';
import { type Builder, type P2, type P3 } from '../architecture/mesh';
import { lantern, timber } from '../quarter/fittings';
import { railing, rope } from '../quarter/parts-a';
import { rug } from '../quarter/parts-e';
import { axles, bar, beam, BRASS, canopy, chassis, cloth, dented, enamel, fender, headlamp, helm, IRON, lerp, metal, seat, wood } from './parts';
import { wagon } from './plan';

const { axles: AXLES } = wagon('stairs');
/** What it is: the steps, from the ground up to the landing, over the cab. */
export const STEPS = 12, LANDING = 2.5, TOP_Z = 0.42, FOOT_Z = -3.0, FRONT_Z = 2.1, WIDE = 1.36;
const RISE = LANDING / STEPS, RUN = (TOP_Z - FOOT_Z) / STEPS;
const CITRON = 0xc9b84e, ROSE = 0xefc9ae, INDIGO = 0x46548c;

/** Up there, some doors open on nothing: the stairs fell with the cliff. This one goes from door to door, and it is the lorry itself. */
export function stairs(b: Builder, rolling = false): void {
  chassis(b, -1.9, 2.0, 0.78, 0.4);
  beam(b, AXLES[0], 0.7); beam(b, AXLES[1], 0.62, 0.9);
  flight(b); under(b); cab(b); landing(b);
  // One climbs it for real.
  b.at([0, 0, 0], 0, () => {
    const rise = Math.atan2(LANDING, TOP_Z - FOOT_Z), long = Math.hypot(LANDING, TOP_Z - FOOT_Z);
    b.at([0, LANDING / 2, (TOP_Z + FOOT_Z) / 2], 0, () => b.stopPlate(WIDE, long), Math.PI / 2 - rise);
    b.at([0, LANDING, (TOP_Z + FRONT_Z) / 2], 0, () => b.stopPlate(WIDE + 0.1, FRONT_Z - TOP_Z), Math.PI / 2);
    for (const s of [-1, 1]) { b.at([s * 0.74, LANDING + 0.45, (TOP_Z + FRONT_Z) / 2], Math.PI / 2, () => b.stopPlate(FRONT_Z - TOP_Z, 0.9)); b.at([s * 0.74, LANDING / 2 - 0.2, (TOP_Z + FOOT_Z) / 2], s * Math.PI / 2, () => b.stopPlate(long, 2.2), 0, s * rise); }
  });
  b.at([0, LANDING + 0.42, FRONT_Z], 0, () => b.stopPlate(WIDE + 0.1, 0.84));
  bar(b, [0, 0.3, 1.2], 1.6, 2.1, 1.8);
  if (!rolling) axles(b, AXLES);
}

function flight(b: Builder): void {
  // Two strings cut from one long beam, painted when there was paint left.
  for (const s of [-1, 1]) {
    const line: P2[] = [[FOOT_Z - 0.02, 0.05], [FOOT_Z - 0.02, 0.24]];
    for (let k = 0; k < STEPS; k++) line.push([FOOT_Z + k * RUN + 0.02, (k + 1) * RISE + 0.03], [FOOT_Z + (k + 1) * RUN + 0.02, (k + 1) * RISE + 0.03]);
    line.push([TOP_Z + 0.02, LANDING - 0.36], [FOOT_Z + 0.4, 0.05]);
    b.at([s * (WIDE / 2 + 0.03) + (s > 0 ? -0.03 : 0.03), 0, 0], 0, () => b.at([0, 0, 0], -Math.PI / 2, () => b.slab(line.map(([z, y]): P2 => [z, y]), 0.06, { ...wood(CITRON, 0.05), soft: true })));
  }
  for (let k = 0; k < STEPS; k++) {
    const y = (k + 1) * RISE, z = FOOT_Z + (k + 0.5) * RUN, spare = k === 4;
    // Worn in the middle by all those who went home that way.
    b.sheet((u, v) => { const x = (u - 0.5) * (WIDE - 0.06), dip = 0.018 * Math.exp(-(((x) / 0.26) ** 2)) * (1 - v * 0.5); return [-x, y - dip, z - RUN * 0.56 + v * RUN * 1.12]; }, b.far ? 2 : 6, 1, 0.045, wood(spare ? 0xd9b277 : b.between(0, 1) > 0.5 ? 0xa9744a : 0x9d6a42, spare ? 0.1 : 0.32));
    if (k > 0) b.at([0, y - RISE + 0.01, z - RUN * 0.44], Math.PI, () => b.at([0, (RISE - 0.05) / 2, 0], 0, () => b.slab([[-WIDE / 2 + 0.03, -RISE / 2 + 0.02], [WIDE / 2 - 0.03, -RISE / 2 + 0.02], [WIDE / 2 - 0.03, RISE / 2 - 0.02], [-WIDE / 2 + 0.03, RISE / 2 - 0.02]], 0.02, wood(k % 4 === 1 ? 0x6f9b63 : k % 4 === 3 ? 0xcc7a5c : ROSE, 0.1))));
  }
  // The handrail runs from the ground to the landing without a break: hands have made it shine.
  for (const s of [-1, 1]) {
    const x = s * (WIDE / 2 + 0.02), n = 5;
    b.tube([[x, 0.62, FOOT_Z - 0.16], [x, 0.94, FOOT_Z + 0.02], [x, LANDING + 0.92, TOP_Z + 0.05]], 0.03, 8, wood(0xb57a45, 0.12));
    for (let k = 0; k <= n; k++) { const t = k / n, z = lerp(FOOT_Z + 0.12, TOP_Z, t), y = lerp(0.18, LANDING, t); b.tube([[x, y, z], [x, y + 0.82, z]], 0.022, 6, wood(INDIGO, 0.08)); }
    b.tube([[x, 0.6, FOOT_Z + 0.12], [x, LANDING + 0.42, TOP_Z]], 0.012, 5, IRON);
  }
}

/** Cupboards under the steps: each floor has its own, with what was forgotten there. */
function under(b: Builder): void {
  const tall = (z: number) => ((z - FOOT_Z) / (TOP_Z - FOOT_Z)) * LANDING - 0.24;
  for (const s of [-1, 1]) {
    const line: P2[] = [[-1.95, 0.86], [0.36, 0.86], [0.36, tall(0.36)], [-1.95, Math.max(0.9, tall(-1.95))]];
    b.at([s * 0.6, 0, 0], -Math.PI / 2, () => b.slab(line, 0.04, wood(ROSE, 0.05)));
    for (const [z, w, color, open] of [[-0.92, 0.4, INDIGO, 0], [-0.42, 0.46, 0x6f9b63, s > 0 ? 0.5 : 0], [0.09, 0.44, INDIGO, 0]] as const) {
      const h = tall(z - w / 2) - 0.94;
      b.at([s * 0.655, 0.91, z], s * Math.PI / 2, () => { b.slab([[-w / 2 + 0.01, 0], [w / 2 - 0.01, 0], [w / 2 - 0.01, h], [-w / 2 + 0.01, h]], 0.012, metal(0x3b2f2a, 0.2)); b.at([-w / 2 + 0.02, 0.01, 0.014], open ? -open : 0, () => { b.slab([[0, 0], [w - 0.04, 0], [w - 0.04, h - 0.02], [0, h - 0.02]], 0.03, { ...wood(color, 0.05), bevel: 0.01, soft: true }); b.at([w - 0.1, h * 0.5, 0.032], 0, () => b.lathe([[0.02, 0], [0.024, 0.012], [0, 0.02]], 8, BRASS), Math.PI / 2); }); });
    }
    b.at([s * AXLES[1].x, AXLES[1].r, AXLES[1].z], 0, () => fender(b, 0.45, 0.3, enamel(CITRON, 0.05), 0.08, 0.92));
  }
}

function cab(b: Builder): void {
  const paint = enamel(0xbb6748), blue = enamel(INDIGO);
  const doors = prism(archway(0.68, 1.42, 0, 0, 0.22), -2, 2, 0.05).at(0, 0.8, 1.0, Math.PI / 2);
  const shell = carve(0.025, fuse(0.09, box(1.42, 1.52, 1.24, 0.1).at(0, 0.82, 1.02), box(1.22, 0.62, 1.0, 0.24).at(0, 0.74, 1.66)), box(1.28, 1.34, 1.08, 0.1).at(0, 0.92, 1.0), doors, prism(rect(1.1, 0.56, 0, 0, 0.1), 0, 1).at(0, 1.86, 1.2));
  b.clay(dented(shell, 0.007, 0.6, 11), paint, { cell: 0.06, error: 0.009, care: 0.6, zones: [{ in: box(3, 0.4, 3).at(0, 0.7, 1.2), look: blue }, { in: box(3, 0.45, 3).at(0, 0.7, 1.2), look: enamel(0xe7cfa0) }, { in: box(1.31, 1.38, 1.12, 0.1).at(0, 0.9, 1.0), look: enamel(ROSE) }] });
  b.at([0, 2.3, 1.68], 0, () => canopy(b, 1.4, 0.44, 0.17, 0x6f9b63, 0xf0dcbc));
  b.at([0, 1.36, 0.72], 0, () => seat(b, 1.1, 0x6f7f4a, 0.55));
  helm(b, [0.3, 1.66, 1.2], 0.19, 0.5);
  // A flat, honest face: slats like a shutter, one lamp larger than the other since the bend at the third terrace.
  b.at([0, 0.86, 2.15], 0, () => { b.slab([[-0.3, 0], [0.3, 0], [0.3, 0.44], [-0.3, 0.44]], 0.02, { color: 0x3b2f2a, kind: 'metal', ghost: true }); for (let k = 0; k < 5; k++) b.at([0, 0.045 + k * 0.088, 0.02], 0, () => b.box(0.58, 0.05, 0.035, { ...blue, bevel: 0.01, soft: true }), -0.4); });
  for (const s of [-1, 1]) {
    b.at([s * 0.47, 1.12, 2.12], s * 0.04, () => headlamp(b, s > 0 ? 0.15 : 0.115));
    b.at([s * AXLES[0].x, AXLES[0].r, AXLES[0].z], 0, () => fender(b, 0.7, 0.4, enamel(CITRON, 0.05), 0.08, 0.95));
    b.at([s * 0.86, 0.42, 0.42], 0, () => { b.box(0.3, 0.05, 0.46, wood(0x9a6a40, 0.35)); b.tube([[0, 0.03, 0], [-s * 0.4, 0.32, 0]], 0.022, 5, IRON); });
  }
  timber(b, [-0.84, 0.62, 2.26], [0.84, 0.62, 2.26], 0.13, 0.22, wood(0x9a6a40, 0.4));
}

function landing(b: Builder): void {
  const z0 = TOP_Z - 0.05, z1 = FRONT_Z, mid = (z0 + z1) / 2, half = WIDE / 2 + 0.05;
  for (let k = 0; k < 7; k++) b.at([0, LANDING - 0.045, z0 + 0.12 + k * ((z1 - z0 - 0.24) / 6)], 0, () => b.box(half * 2 + b.between(-0.03, 0.04), 0.05, (z1 - z0) / 7 - 0.012, wood(k === 2 ? 0xc49a62 : 0xa9744a, 0.32)));
  for (const s of [-1, 1]) { timber(b, [s * 0.6, LANDING - 0.1, z0], [s * 0.6, LANDING - 0.1, z1], 0.1, 0.12, wood(0x7a4c2e, 0.3)); for (const z of [0.5, 1.6]) b.tube([[s * 0.6, 2.24, z], [s * 0.6, LANDING - 0.1, z]], 0.035, 7, IRON); }
  // It is somebody’s threshold for five minutes: a rail, a lamp, a mat, and boots nobody has claimed.
  for (const s of [-1, 1]) railing(b, [[s * half, LANDING, z0], [s * half, LANDING, z1]], 0.92, { each: 0.17, look: wood(INDIGO, 0.08), post: 0.05, ends: true });
  // The front opens: that is the side of the doors. A chain in the meantime.
  rope(b, [-half, LANDING + 0.82, z1], [half, LANDING + 0.82, z1], 0.14, 0.018);
  b.at([0, LANDING - 0.02, z1 - 0.02], 0, () => { const n = b.far ? 1 : 4; for (let k = 0; k < n; k++) b.at([0, 0, 0.09 + k * 0.17], 0, () => b.box(0.86, 0.035, n > 1 ? 0.155 : 0.62, wood(0x9d6a42, 0.35))); for (const s of [-1, 1]) b.tube([[s * 0.36, 0.0, 0], [s * 0.36, -0.01, 0.7]], 0.024, 6, IRON); });
  b.at([half - 0.04, LANDING, z1 - 0.04], 0, () => { b.tube([[0, 0.9, 0], [0, 1.52, 0], [-0.03, 1.62, 0.06], [-0.05, 1.6, 0.2]], 0.022, 6, IRON); b.at([-0.05, 1.6, 0.2], 0, () => lantern(b, 0.04, 0.8, 0.8, 0)); });
  b.at([0.02, LANDING + 0.012, mid + 0.18], 0, () => rug(b, 0.62, 0.42, [0xb5603f, 0xe7cfa0, 0x6f9b63, 0xe7cfa0, 0xb5603f]));
  b.at([-0.46, LANDING + 0.01, mid + 0.42], 0.3, () => pair(b));
  // Post of the round: one small box for each terrace.
  b.at([-half - 0.03, LANDING + 0.36, mid - 0.2], -Math.PI / 2, () => { for (let k = 0; k < 3; k++) b.at([(k - 1) * 0.3, 0, 0], 0, () => { b.box(0.24, 0.3, 0.14, wood([0xcc7a5c, 0xc9b84e, 0x6f9b63][k], 0.35)); b.at([0, 0.2, 0.072], 0, () => b.slab([[-0.08, 0], [0.08, 0], [0.08, 0.02], [-0.08, 0.02]], 0.004, { color: 0x3b2f2a, kind: 'plain', ghost: true, fine: true })); }); });
  const dry: P3 = [half, LANDING + 0.9, z0 + 0.25];
  b.at(dry, 0, () => b.sheet((u, v) => { const a = (v - 0.4) * 2; return [0.04 * (a > 0 ? 1 : -1) * Math.min(1, Math.abs(a) * 6) + 0.012 * Math.sin(u * 13), -Math.abs(a) * 0.3 + 0.035, u * 0.42]; }, 3, 6, 0.01, cloth(0xe0503a, 0.1), undefined, (_, v) => (Math.abs(v - 0.85) < 0.06 || Math.abs(v - 0.1) < 0.06 ? 0xf0dcbc : 0xc8553c)));
}
/** Boots, one fallen over. */
function pair(b: Builder): void {
  if (b.far) return;
  for (const s of [-1, 1]) b.at([s * 0.08, s > 0 ? 0.06 : 0, 0], s * 0.2, () => { b.lathe([[0.05, 0.02], [0.058, 0.06], [0.05, 0.13], [0.062, 0.25], [0.054, 0.25], [0.03, 0.12]], 10, { color: 0x7a4530, kind: 'cloth', wear: 0.2, ghost: true }); b.clay(ellipsoid(0.055, 0.045, 0.11).at(0, 0.035, 0.06), { color: 0x7a4530, kind: 'cloth', wear: 0.2, ghost: true }, { cell: 0.05, error: 0.006 }); }, 0, s > 0 ? 1.4 : 0);
}
