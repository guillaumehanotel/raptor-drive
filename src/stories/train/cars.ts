import { tinted } from '../../architecture/clay/masonry';
import { box, capsule, cylinder, ellipsoid, fuse, prism } from '../../architecture/clay/sdf';
import { curve, type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import { awning, basket, climber, foliage, HUE, lantern, pot, sack, timber } from '../../quarter/fittings';
import { chair, pottedCactus, suitcase, wateringCan } from '../../quarter/parts-d';
import { boots, cloche, earthBed, rug, strokes } from '../../quarter/parts-e';
import { BAGS, CAR, CARS, PANES, pane, STEP } from './plan';

export const TAU = Math.PI * 2;
export const wood = (color: number, wear = 0.2): Look => ({ color, kind: 'wood', wear, ghost: true }), metal = (color: number, wear = 0.25): Look => ({ color, kind: 'metal', wear, ghost: true }), cloth = (color: number, wear = 0.12): Look => ({ color, kind: 'cloth', wear, ghost: true });
export const IRON = metal(0x3d332f, 0.22), BRASS = metal(HUE.brass, 0.12), DUST = 0xc99a63;
const { half, end, floor, high, wide, wall, door, doorHigh, stairs: [S0, S1] } = CAR;
const LINES: Record<number, P2[][]> = {
  3: [[[-0.32, 0.5], [0.1, 0.5], [0.3, 0.32], [0.08, 0.06], [-0.08, 0.06]], [[0.08, 0.06], [0.33, -0.2], [0.12, -0.48], [-0.32, -0.48]]], 4: [[[0.16, -0.5], [0.16, 0.5], [-0.34, -0.16], [0.36, -0.16]]],
  5: [[[0.3, 0.5], [-0.24, 0.5], [-0.28, 0.1], [0.1, 0.12], [0.32, -0.16], [0.12, -0.46], [-0.3, -0.48]]], 6: [[[0.22, 0.5], [-0.14, 0.26], [-0.32, -0.12], [-0.16, -0.46], [0.14, -0.48], [0.31, -0.2], [0.14, 0.05], [-0.26, -0.02]]], 7: [[[-0.32, 0.48], [0.32, 0.48], [-0.08, -0.5]]],
};
/** The number of a car, on its plate, facing +z. */
function number(b: Builder, n: number, r: number): void {
  b.at([0, 0, 0], 0, () => b.lathe([[0, 0.05], [r * 0.9, 0.05], [r * 0.94, 0.075], [r, 0.07], [r, 0], [0, 0]], 24, metal(0xefe3c8, 0.3)), Math.PI / 2);
  b.at([0, 0, 0.045], 0, () => b.clay(prism(strokes(LINES[n].map((line) => line.map(([x, y]) => [x * r * 1.1, y * r * 1.1] as P2)), r * 0.13), 0, 0.03, 0.006), metal(0x7e2f26, 0.15), { cell: r * 0.07, error: 0.004 }));
}
/** An arched window: its outline, from its sill. */
const arched = (x: number, w: number, y: number, h: number, by = 0): P2[] => [[x - w / 2 - by, y - by], [x + w / 2 + by, y - by], ...Array.from({ length: 7 }, (_, k): P2 => { const a = (k / 6) * Math.PI; return [x + Math.cos(a) * (w / 2 + by), y + h - 0.2 + Math.sin(a) * (0.2 + by)]; })];

/** Two wheels on their axle, along x: spokes and a tyre one can see turn. */
export function wheels(b: Builder, r: number): void {
  b.at([0, 0, 0], 0, () => {
    b.lathe([[0.06, -0.8], [0.06, 0.8]], 10, IRON);
    for (const s of [-1, 1]) b.at([0, s * 0.72, 0], 0, () => {
      b.lathe([[r * 0.82, -0.05], [r * 0.98, -0.055], [r * 1.0, 0.05], [r * 0.82, 0.05], [r * 0.82, -0.05]], 26, metal(0x5b4a42, 0.3));
      if (s > 0) b.lathe([[r * 0.98, -0.1], [r * 1.09, -0.095], [r * 1.08, -0.06], [r * 0.98, -0.05]], 24, IRON); else b.lathe([[r * 0.98, 0.05], [r * 1.08, 0.06], [r * 1.09, 0.095], [r * 0.98, 0.1]], 24, IRON);
      b.lathe([[0, -0.1], [r * 0.2, -0.1], [r * 0.24, -0.06], [r * 0.24, 0.06], [r * 0.2, 0.1], [0, 0.1]], 12, metal(0x8e3a2c, 0.2));
      const n = r > 0.6 ? 10 : 7;
      for (let k = 0; k < n; k++) b.at([0, 0, 0], (k / n) * TAU, () => b.at([r * 0.52, -0.025, 0], 0, () => b.box(r * 0.66, 0.05, r > 0.6 ? 0.08 : 0.07, metal(0x8e3a2c, 0.3))));
    });
  }, 0, Math.PI / 2);
}
/** What carries a car on its wheels: a cast frame, its springs, its boxes of grease. */
function bogie(b: Builder, z: number): void {
  b.at([0, 0.44, z], 0, () => {
    b.at([0, 0.1, 0], 0, () => b.box(1.5, 0.24, 0.4, IRON));
    for (const s of [-1, 1]) b.at([s * 0.94, 0, 0], 0, () => {
      b.clay(fuse(0.06, box(0.12, 0.16, 2.25, 0.04).at(0, 0.1, 0), box(0.14, 0.34, 0.3, 0.04).at(0, -0.14, -0.8), box(0.14, 0.34, 0.3, 0.04).at(0, -0.14, 0.8), box(0.13, 0.3, 0.7, 0.05).at(0, -0.02, 0)), metal(0x4a3d38, 0.3), { cell: b.far ? 0.12 : 0.055, error: 0.012 });
      if (b.far) return;
      for (const dz of [-0.8, 0.8]) b.at([s * 0.08, 0, dz], 0, () => b.lathe([[0, 0], [0.12, 0], [0.13, 0.05], [0.05, 0.09], [0, 0.09]], 12, metal(0x8a6a3a, 0.2)), 0, -s * Math.PI / 2);
      for (const dz of [-0.17, 0.17]) for (let k = 0; k < 4; k++) b.at([s * 0.05, -0.08 + k * 0.055, dz], 0, () => b.lathe([[0.05, 0], [0.085, 0.018], [0.05, 0.036]], 9, IRON));
    });
  });
}
interface Dress { hue: number; trim: number; inside: number; dado: number; blind: number; roof?: 'tin' | 'glass' }
const DRESS: Record<number, Dress> = {
  2: { hue: 0xc98a45, trim: 0xefdcae, inside: 0xe8dcb8, dado: 0x6f8f62, blind: 0x9db58a, roof: 'glass' }, 3: { hue: 0x3f8279, trim: 0xe9c270, inside: 0xf0e2c2, dado: 0x9c4a38, blind: 0xf0dcae },
  4: { hue: 0xa2412f, trim: 0xe9c98a, inside: 0xe6d0a2, dado: 0x8a5a38, blind: 0xd9b06a }, 5: { hue: 0x57734a, trim: 0xe4bd62, inside: 0xead8b0, dado: 0x7a2e2a, blind: 0xc9583f }, 6: { hue: 0xd19c3c, trim: 0xf1e2c0, inside: 0xf2e4c6, dado: 0x4d7f86, blind: 0x6fa3a0 },
};

/** The box of a car, with what all of them share. */
function shell(b: Builder, k: number, { hue, trim, inside, dado, blind, roof = 'tin' }: Dress): void {
  const holes = Array.from({ length: PANES.count }, (_, n) => arched(pane(n), PANES.w, PANES.sill, PANES.h)), { sill, h, w } = PANES, long = end * 2, planks = b.far ? 1 : 34;
  // Under the floor.
  for (const s of [-1, 1]) timber(b, [s * 1.38, floor - 0.2, -end + 0.05], [s * 1.38, floor - 0.2, end - 0.05], 0.14, 0.26, wood(0x5f3a2a, 0.3));
  b.at([0, floor - 0.34, 0], 0, () => b.box(0.5, 0.22, half * 2, IRON));
  for (const z of [-end + 0.08, end - 0.08]) b.at([0, floor - 0.36, z], 0, () => b.box(wide * 2 + 0.24, 0.32, 0.14, wood(0x5f3a2a, 0.3)));
  for (const s of [-1, 1]) { b.tube([[s * 1.15, floor - 0.3, -3], [s * 1.15, 0.5, -1.5], [s * 1.15, 0.5, 1.5], [s * 1.15, floor - 0.3, 3]], 0.03, 5, IRON); for (const z of [-1.5, 1.5]) b.at([s * 1.15, 0.5, z], 0, () => b.box(0.08, 0.4, 0.08, IRON)); }
  if (k % 2) b.at([0.72, 0.62, 0], 0, () => b.lathe([[0, -0.8], [0.2, -0.78], [0.24, -0.6], [0.24, 0.6], [0.2, 0.78], [0, 0.8]], 14, metal(0x6f5c50, 0.3)), Math.PI / 2); else b.at([-0.85, 0.45, 0], 0, () => b.box(0.5, 0.42, 1.5, wood(0x7a4c2e, 0.35), 0.03));
  bogie(b, -3.9); bogie(b, 3.9);
  // The couplings: they hold hands.
  for (const s of [-1, 1]) { b.at([0, 0.72, s * end], 0, () => b.clay(fuse(0.04, box(0.2, 0.2, 0.5, 0.05), cylinder(0.14, 0.24, 0.04).at(0, -0.02, s * 0.2)), IRON, { cell: 0.06, error: 0.01 })); for (const x of [-0.7, 0.7]) b.at([x, 0.84, s * (end - 0.02)], 0, () => b.lathe([[0.06, 0], [0.06, 0.16], [0.17, 0.18], [0.16, 0.23], [0, 0.25]], 12, IRON), (s * Math.PI) / 2); }
  // The floor, plank by plank.
  if (b.far) b.at([0, floor - 0.07, 0], 0, () => b.box(wide * 2 + 0.22, 0.07, long, wood(0x9a6b42)));
  else for (let n = 0; n < 15; n++) { const x = (n - 7) * 0.208; b.at([x, floor - 0.07, 0], 0, () => b.box(0.198, 0.07, Math.abs(x) > 0.98 ? S0 * 2 : long, { ...wood(tinted(b, 0x9a6b42, 0.12), 0.28), bevel: 0.008 })); }
  for (const s of [-1, 1]) for (const x of [-1, 1]) {
    const mid = (s * (S0 + S1)) / 2;
    b.at([x * 1.27, floor - 0.07, (s * (S1 + end)) / 2], 0, () => b.box(0.58, 0.07, end - S1, wood(0x9a6b42, 0.3)));
    // The steps, worn in their middle.
    b.at([x * 1.36, STEP - 0.06, mid], 0, () => b.box(0.74, 0.06, S1 - S0 - 0.04, { ...wood(0xa9743f, 0.35), bevel: 0.02 }));
    b.at([x * 1.36, STEP, mid], 0, () => b.box(0.5, 0.012, S1 - S0 - 0.22, { ...IRON, fine: true }));
    for (const dz of [-0.34, 0.34]) b.tube([[x * 0.98, floor - 0.12, mid + dz], [x * 1.02, STEP - 0.05, mid + dz], [x * 1.7, STEP - 0.06, mid + dz]], 0.026, 5, IRON);
    b.at([x * 0.97, STEP, mid], (x * Math.PI) / 2, () => b.slab([[-0.38, 0], [0.38, 0], [0.38, floor - STEP - 0.07], [-0.38, floor - STEP - 0.07]], 0.03, wood(hue, 0.35)));
    // The rail of the platform and the posts of the roof: wrought, with one curl.
    const post = [x * 1.5, end - 0.1] as const, rail = floor + 0.98;
    b.at([post[0], floor, s * post[1]], 0, () => b.lathe([[0.055, 0], [0.06, 0.08], [0.035, 0.14], [0.035, 1.0], [0.06, 1.05], [0.035, 1.1], [0.03, high]], 9, IRON));
    b.at([x * 1.5, floor, s * (S1 + 0.02)], 0, () => b.lathe([[0.04, 0], [0.03, 0.06], [0.03, 0.94], [0.055, 1.0], [0, 1.06]], 9, IRON));
    b.at([x * 0.56, floor, s * post[1]], 0, () => b.lathe([[0.04, 0], [0.03, 0.06], [0.03, 0.94], [0.055, 1.0], [0, 1.06]], 9, IRON));
    b.tube([[x * 0.56, rail, s * post[1]], [x * 1.5, rail, s * post[1]], [x * 1.5, rail, s * (S1 + 0.02)]], 0.032, 7, BRASS);
    b.tube([[x * 0.56, floor + 0.16, s * post[1]], [x * 1.5, floor + 0.16, s * post[1]], [x * 1.5, floor + 0.16, s * (S1 + 0.02)]], 0.02, 5, IRON);
    if (!b.far) for (let n = 1; n < 6; n++) b.tube([[x * (0.56 + n * 0.157), floor + 0.16, s * post[1]], [x * (0.56 + n * 0.157), rail, s * post[1]]], 0.012, 5, IRON);
    b.tube(curve([[x * 1.5, floor + high - 0.75, s * post[1]], [x * 1.42, floor + high - 0.3, s * post[1]], [x * 1.05, floor + high - 0.08, s * post[1]]], 8), 0.024, 5, IRON);
    // To pull oneself up by.
    b.tube([[x * (wide + 0.1), floor + 0.5, s * (half + 0.09)], [x * (wide + 0.02), floor + 0.55, s * (half + 0.2)], [x * (wide + 0.02), floor + 1.55, s * (half + 0.2)], [x * (wide + 0.1), floor + 1.6, s * (half + 0.09)]], 0.024, 6, BRASS);
  }
  // The walls: one plate, then planks under the windows, a frame round each, a line of brass over them.
  const plate: P2[] = [[-half, -0.12], [half, -0.12], [half, high], [-half, high]];
  for (const s of [-1, 1]) {
    b.at([s * wide, floor, 0], (s * Math.PI) / 2, () => {
      b.slab(plate, wall - 0.03, { ...wood(hue, 0.3), bevel: 0.01 }, holes);
      if (!b.far) for (let n = 0; n < planks; n++) { const x0 = -half + (n / planks) * half * 2, x1 = x0 + (half * 2) / planks - 0.012; b.slab([[x0, -0.1], [x1, -0.1], [x1, sill - 0.13], [x0, sill - 0.13]], wall + 0.012, { ...wood(tinted(b, hue, 0.09), 0.38), bevel: 0.008, front: true }); }
      for (const [y, tall, out, look] of [[sill - 0.12, 0.09, 0.05, wood(trim, 0.3)], [sill + h + 0.18, 0.07, 0.04, wood(trim, 0.3)], [-0.14, 0.1, 0.045, wood(0x5f3a2a, 0.3)], [high - 0.12, 0.12, 0.05, wood(trim, 0.3)]] as const) b.at([0, y, wall - 0.03], 0, () => b.slab([[-half - 0.02, 0], [half + 0.02, 0], [half + 0.02, tall], [-half - 0.02, tall]], out, { ...look, bevel: 0.014 }));
      for (const [n, hole] of holes.entries()) {
        b.at([0, 0, -0.02], 0, () => b.slab(arched(pane(n), w, sill, h, 0.075), wall + 0.035, { ...wood(trim, 0.32), bevel: 0.014 }, [hole]));
        // The upper pane is let down a little: the wind comes in, and so does the eye.
        // A blind, pulled down as far as somebody wanted.
        const low = [0.34, 0.3, 0.52, 0.32, 0.4][(n * 3 + k + (s > 0 ? 0 : 2)) % 5];
        b.at([0, 0, 0.035], 0, () => b.slab([[pane(n) - w / 2, sill + h - low], ...(b.far ? [] : Array.from({ length: 11 }, (_, i): P2 => [pane(n) - w / 2 + ((i + 0.5) / 11) * w, sill + h - low - (i % 2 ? 0 : 0.045)])), [pane(n) + w / 2, sill + h - low], ...hole.slice(2)], 0.014, { ...cloth(tinted(b, blind, 0.06), 0.15), bevel: 0 }));
        b.at([pane(n), sill + h - low + 0.02, 0.055], 0, () => b.tube([[0, 0, 0], [0, -0.17, 0]], 0.008, 4, { ...IRON, fine: true }));
      }
      b.at([half - 0.29, 1.42, wall + 0.0], 0, () => number(b, k + 1, 0.2)); b.at([-half + 0.29, 1.42, wall + 0.0], 0, () => number(b, k + 1, 0.2));
    });
    // Inside: a light paint, a dado, its rail, curtains tied by whoever had time.
    b.at([s * (wide + 0.002), floor, 0], (-s * Math.PI) / 2, () => {
      b.slab([[-half, 0], [half, 0], [half, high], [-half, high]], 0.03, { ...wood(inside, 0.1), front: true }, holes);
      b.at([0, 0, 0.02], 0, () => b.slab([[-half, 0], [half, 0], [half, sill - 0.1], [-half, sill - 0.1]], 0.03, { ...wood(dado, 0.15), front: true }));
      b.at([0, sill - 0.1, 0], 0, () => b.slab([[-half, 0], [half, 0], [half, 0.06], [-half, 0.06]], 0.08, { ...wood(HUE.wood, 0.1), bevel: 0.02 }));
    });
  }
  for (const s of [-1, 1]) {
    const gap: P2[] = [[-door / 2, -0.02], [door / 2, -0.02], [door / 2, doorHigh - 0.18], [door * 0.36, doorHigh - 0.02], [-door * 0.36, doorHigh - 0.02], [-door / 2, doorHigh - 0.18]], ring: P2[] = [[-wide, 0], [-door / 2, 0], [-door / 2, doorHigh - 0.18], [-door * 0.36, doorHigh - 0.02], [door * 0.36, doorHigh - 0.02], [door / 2, doorHigh - 0.18], [door / 2, 0], [wide, 0], [wide, high], [-wide, high]];
    b.at([0, floor, s * (half - wall / 2)], s > 0 ? 0 : Math.PI, () => {
      b.slab(ring, wall, { ...wood(hue, 0.3), bevel: 0.01 });
      b.at([0, 0, -0.025], 0, () => b.slab(ring, 0.03, wood(inside, 0.1)));
      for (const x of [-1, 1]) b.at([x * (door / 2 + 0.05), 0, wall], 0, () => b.box(0.1, doorHigh - 0.1, 0.05, wood(trim, 0.3)));
      b.at([0, doorHigh, wall], 0, () => b.box(door + 0.2, 0.09, 0.06, wood(trim, 0.3)));
      void gap;
      // The door, slid behind the wall for eleven years.
      b.at([door / 2 + 0.26, 0.02, -0.07], 0, () => b.slab([[-0.2, 0], [0.2, 0], [0.2, doorHigh - 0.1], [-0.2, doorHigh - 0.1]], 0.04, { ...wood(HUE.wood, 0.15), fine: true }));
    });
    // The corners of the box.
    for (const x of [-1, 1]) b.at([x * (wide + 0.05), floor - 0.1, s * half], 0, () => b.box(0.13, high + 0.12, 0.15, { ...wood(trim, 0.34), bevel: 0.03 }));
  }
  if (roof === 'tin') top(b, k); else ribs(b);
  // Under the roof of the platforms.
  b.at([0, floor + high + 0.22, end - 0.75], 0, () => lantern(b, 0.24, 0.85, 1, 6));
}
/** The roof: painted canvas, patched, its lantern of small panes along the ridge, ceiling of slats. */
function top(b: Builder, k: number): void {
  const y = floor + high, over = wide + 0.32, arc = (u: number) => 0.4 * Math.sin(Math.min(1, Math.max(0, u)) * Math.PI) ** 0.8, tone = [0, 0, 0, 0x8d8577, 0x8a7460, 0x7f7a6a, 0x9a7a5a][k];
  b.at([0, y, 0], 0, () => {
    b.sheet((u, v) => [(0.5 - u) * over * 2, arc(u) + 0.015 * Math.sin(v * 41 + u * 3), (v - 0.5) * (end * 2 + 0.24)], b.far ? 8 : 16, b.far ? 1 : 16, 0.07, { color: tone, kind: 'metal', wear: 0.45, ghost: true }, wood(0xd9c092, 0.15));
    for (const s of [-1, 1]) b.tube([[s * over, 0.0, -end - 0.1], [s * over, 0.0, end + 0.1]], 0.045, 6, metal(0x74bfa8, 0.3));
    // Slats of the ceiling.
    if (!b.far) for (let n = 0; n <= 10; n++) b.sheet((u, v) => [(0.5 - u) * wide * 1.98, arc(0.08 + u * 0.84) - 0.1, -half + 0.2 + n * (half * 2 - 0.4) / 10 + (v - 0.5) * 0.09], 10, 1, 0.05, { ...wood(HUE.wood, 0.1), fine: true });
    // The raised part and its panes: they glow in the evening from one end of the canyon.
    for (const s of [-1, 1]) b.at([s * 0.72, 0.3, 0], (s * Math.PI) / 2, () => {
      b.slab([[-half, 0], [half, 0], [half, 0.34], [-half, 0.34]], 0.06, wood(0x6b4630, 0.3));
      const n = b.far ? 5 : 11;
      for (let i = 0; i < n; i++) { const w = (half * 2) / n, x = -half + (i + 0.5) * w; b.at([0, 0, 0.055], 0, () => b.slab([[x - w * 0.4, 0.09], [x + w * 0.4, 0.09], [x + w * 0.4, 0.27], [x - w * 0.4, 0.27]], 0.015, { color: [0xd7a24a, 0x3f7f78, 0xb9583f][i % 3], kind: 'glass', glow: (i * 5 + k) % 4 ? 0.7 : 0.25, front: true, ghost: true })); }
    });
    b.sheet((u, v) => [(0.5 - u) * 1.86, 0.62 + 0.17 * Math.sin(u * Math.PI), (v - 0.5) * (half * 2 + 0.3)], 8, b.far ? 1 : 10, 0.06, { color: tone, kind: 'metal', wear: 0.5, ghost: true });
    // Mended where it leaked, when it rained.
    b.apart(() => { for (let n = 0; n < 4; n++) { const z = b.between(-5.4, 5.4), s = b.pick([-1, 1]), w = b.between(0.35, 0.55), color = b.pick([0xa5503f, 0x3f8279, 0xc7a15a, 0x5a6f78]); b.sheet((u, v) => { const q = 0.5 - s * (0.52 + 0.4 * u) / over / 2 * 1.65; return [(0.5 - q) * over * 2, arc(q) + 0.012, z + (v - 0.5) * w * 1.4 * -s]; }, 4, 1, 0.02, { color, kind: 'metal', wear: 0.4, ghost: true }); } });
    if (k === 3 || k === 6) b.at([k === 3 ? 0.35 : -0.35, 0.7, k === 3 ? -2.9 : 2.6], 0, () => { b.lathe([[0.09, 0], [0.09, 0.5]], 10, IRON); b.at([0, 0.5, 0], 0, () => b.lathe([[0.2, 0], [0.13, 0.12], [0, 0.18]], 10, IRON)); });
    // Sand which stayed up there.
    if (!b.far) b.clay(ellipsoid(0.55, 0.09, 1.9).at(-1.15, 0.24, 1.4 - k * 0.5).uneven(0.03, 0.4, k, 2), { color: DUST, kind: 'sand', ghost: true }, { cell: 0.09, error: 0.01, care: 0.4 });
  });
}

/** The car where everything grows: ribs instead of a roof, panes between some of them. */
function ribs(b: Builder): void {
  const y = floor + high, arc = (u: number): P3 => [(0.5 - u) * (wide + 0.2) * 2, 1.0 * Math.sin(u * Math.PI) ** 0.7, 0], n = 11, look = metal(0x74bfa8, 0.3);
  for (const s of [-1, 1]) b.at([s * (wide + 0.12), y - 0.02, 0], 0, () => b.box(0.24, 0.12, half * 2 + 0.2, wood(0xefdcae, 0.3)));
  b.at([0, y, 0], 0, () => {
    for (let i = 0; i <= n; i++) { const z = -half + (i / n) * half * 2; b.tube(Array.from({ length: 13 }, (_, k) => { const p = arc(k / 12); return [p[0], p[1], z] as P3; }), i % 5 ? 0.032 : 0.05, 6, look); }
    for (const u of [0.18, 0.5, 0.82]) { const p = arc(u); b.tube([[p[0], p[1], -half], [p[0], p[1], half]], 0.032, 6, look); }
    // The panes that are left. The others went with what grew.
    b.apart(() => { for (let i = 0; i < n; i++) for (const [q, [u0, u1]] of ([[0.01, 0.18], [0.18, 0.5], [0.5, 0.82], [0.82, 0.99]] as const).entries()) { if (b.random() < (q === 1 || q === 2 ? 0.55 : 0.18)) continue; const z = -half + ((i + 0.5) / n) * half * 2, w = (half * 2) / n; b.sheet((u, v) => { const p = arc(u0 + (u1 - u0) * u); return [p[0], p[1] + 0.012, z + (v - 0.5) * w * 0.96]; }, 5, 1, 0.012, { color: b.pick([0x6f9a94, 0x7fa9a0, 0x5d8a86]), kind: 'glass', glow: 0.35, ghost: true }); } });
    for (const s of [-1, 1]) b.sheet((u, v) => [(0.5 - u) * (wide + 0.32) * 2, 0.36 * Math.sin(u * Math.PI), s * (half + 0.95) + (v - 0.5) * 2.0], 10, 1, 0.07, { color: 0x8d8577, kind: 'metal', wear: 0.45, ghost: true }, wood(0xd9c092, 0.15));
  });
}

// ---- What each one carries

const WOOL = [0xb23a34, 0xe0a63a, 0x2f6f78, 0xefe0c0, 0xd9774a, 0x7a3f62, 0x8aa05a] as const;
/** Bands and teeth, as one knits them when one has time. `row`: across, `n`: along. */
const stitch = (row: number, n: number): number => { const band = Math.floor(row / 5), at = row % 5, one = WOOL[band % WOOL.length], two = WOOL[(band * 3 + 2) % WOOL.length]; return band % 2 ? (at === ((n >> 0) % 4 < 2 ? 1 + (n % 2) : 3 - (n % 2)) ? two : one) : at === 2 && n % 3 === 0 ? two : one; };
/** Balls of wool, a thread round each. */
function ball(b: Builder, r: number, color: number): void { b.stamp(`wool ${color}`, (s) => { s.clay(ellipsoid(0.2, 0.19, 0.2).at(0, 0.19, 0), { color, kind: 'straw', ghost: true }, { cell: 0.05, error: 0.006 }); if (!s.far) for (let k = 0; k < 7; k++) { const q = k * 0.9, tilt = k * 0.45; s.tube(Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * TAU, x = Math.cos(a) * 0.203, z = Math.sin(a) * 0.203; return [x * Math.cos(q) + z * Math.sin(tilt) * Math.sin(q), 0.19 + z * Math.cos(tilt) * 0.95, -x * Math.sin(q) + z * Math.sin(tilt) * Math.cos(q)] as P3; }), 0.011, 4, { color: tinted(s, color, 0.16), kind: 'straw', ghost: true }, false); } }); void r; }
function wool(b: Builder, at: P3, r: number, color: number): void { b.at(at, b.random() * 6, () => ball(b, r, color), 0, 0, r / 0.2); }

/** Seven: the lady of the seven has knitted it. */
function knitted(b: Builder): void {
  // Outside: a cover from one eave to the other, which hangs over the windows, longer where she had wool left.
  const y = floor + high, over = wide + 0.36, rows = b.far ? 20 : 62, cols = b.far ? 26 : 92, drop = (z: number, s: number) => 0.5 + 0.24 * Math.sin(z * 1.7 + s) + 0.13 * Math.sin(z * 4.1 + s * 2);
  const across = (v: number, z: number): P3 => { const hang = 0.17, side = v < hang ? -1 : v > 1 - hang ? 1 : 0; if (side) { const t = side < 0 ? 1 - v / hang : (v - 1 + hang) / hang; return [side * (over + 0.045 + 0.03 * Math.sin(z * 9) * t), y + 0.02 - t * drop(z, side), z]; } const u = (v - hang) / (1 - 2 * hang), x = (u * 2 - 1) * over, ridge = Math.abs(x) < 0.95 ? 0.36 * Math.min(1, (0.95 - Math.abs(x)) * 6) : 0; return [x, y + 0.055 + 0.4 * Math.sin(u * Math.PI) ** 0.8 + ridge + 0.02 * Math.sin(z * 5 + x * 3), z]; };
  b.sheet((u, v) => across(v, -4.95 + u * 9.6), cols, rows, 0.03, cloth(WOOL[0], 0.1), cloth(0x9c3530, 0.1), (u, v) => stitch(Math.floor(u * (b.far ? 40 : 92)), Math.floor(v * rows)));
  if (!b.far) for (const s of [-1, 1]) for (let n = 0; n < 24; n++) { const z = -4.8 + n * 0.4, low = y - drop(z, s) + 0.02; b.tube([[s * (over + 0.05), low, z], [s * (over + 0.05), low - 0.16, z + 0.02]], 0.016, 4, { color: WOOL[n % 7], kind: 'straw', ghost: true, fine: true }); }
  for (const s of [-1, 1]) for (const e of [-1, 1]) { wool(b, [s * (over + 0.02), y - 0.05, e * 4.85], 0.17, WOOL[(s + e + 2) % 5]); /* sleeves for the posts and the rails */ b.at([s * 1.5, floor, e * (end - 0.1)], 0, () => { for (let n = 0; n < (b.far ? 4 : 12); n++) { const high0 = b.far ? 0.6 : 0.2; b.at([0, 0.02 + n * high0, 0], 0, () => b.lathe([[0.045, 0], [0.066, 0.02], [0.066, high0 - 0.02], [0.045, high0]], 9, cloth(WOOL[(n + (s > 0 ? 2 : 0)) % 7]))); } }); }
  // It goes on behind, over the rail, down to the track: nobody told her to stop.
  b.sheet((u, v) => { const t = v * 7.2, z = -end - 0.02 - Math.max(0, t - 1.05), down = t < 1.05 ? floor + 1.02 - t * 0.98 : Math.max(-0.12, floor + 0.0 - (t - 1.05) * 0.75) + 0.03 * Math.sin(t * 5); return [(u - 0.5) * (0.92 + 0.05 * Math.sin(t * 2.4)) + 0.22 * Math.sin(t * 0.8) * Math.min(1, t / 3), t < 0.14 ? floor + 1.02 - t * 0.6 : down, z]; }, b.far ? 3 : 14, b.far ? 14 : 64, 0.03, cloth(WOOL[2]), cloth(0x26585f), (u, v) => stitch(Math.floor(v * 64), Math.floor(u * 14)));
  if (b.far) return;
  // Inside: her bench, her wool, the walls which are getting warm.
  b.at([0, floor + 0.005, 0], 0, () => b.sheet((u, v) => [(u - 0.5) * 1.5, 0.012 + 0.008 * Math.sin(v * 60), (0.5 - v) * 9.4], 18, 70, 0.02, cloth(WOOL[3]), cloth(WOOL[3]), (u, v) => stitch(Math.floor(v * 70), Math.floor(u * 18))));
  for (const s of [-1, 1]) for (const [n, z] of [-3.68, -1.84, 0, 1.84, 3.68].entries()) {
    if (s < 0 && n === 2) continue;
    b.at([s * (wide - 0.04), floor + PANES.sill - 0.02, z], (-s * Math.PI) / 2, () => { b.sheet((u, v) => [(u - 0.5) * 1.5, -v * (0.66 + 0.08 * Math.sin(u * 9 + n)), 0.075 + 0.02 * Math.sin(u * 14)], 22, 12, 0.024, cloth(WOOL[n]), cloth(WOOL[n]), (u, v) => stitch(Math.floor(v * 12) + n * 5, Math.floor(u * 22))); });
  }
  benches(b, 1, [1.0], 0x4d7f86); benches(b, -1, [-2.2, 2.4], 0x4d7f86);
  b.at([0.98, floor + 0.47, 1.0], 0, () => b.sheet((u, v) => [(0.5 - v) * 0.52, 0.02 + 0.02 * Math.sin(u * 12), (u - 0.5) * 1.6], 16, 6, 0.03, cloth(WOOL[1]), cloth(WOOL[1]), (u, v) => stitch(Math.floor(u * 16), Math.floor(v * 6))));
  b.at([0.62, floor, 2.5], 0, () => basket(b, 0.36, 0.34)); for (const [x, y0, z, r, c] of [[0.6, 0.24, 2.42, 0.17, 0], [0.75, 0.26, 2.62, 0.15, 1], [0.52, 0.27, 2.66, 0.14, 4], [0.9, 0, 3.4, 0.3, 2], [-1.0, 0, 0.6, 0.42, 0], [-0.98, 0, -0.35, 0.26, 5], [-1.05, 0.47, 2.2, 0.16, 3], [-0.95, 0.47, 2.6, 0.13, 6], [1.05, 0, -3.2, 0.34, 4], [0.7, 0, -2.75, 0.18, 1]] as const) wool(b, [x, floor + y0, z], r, WOOL[c]);
  // What she is at: it leaves by the door, toward car five.
  b.tube(curve([[0.7, floor + 0.62, 1.1], [0.36, floor + 0.05, 1.7], [0.2, floor + 0.03, 3.4], [0.32, floor + 0.03, 4.9], [0.1, floor + 0.03, end]], 28), 0.02, 5, { color: WOOL[0], kind: 'straw', ghost: true });
  for (const [z, tone] of [[-2.8, 0], [0.2, 2], [2.9, 1]] as const) b.at([-0.2, floor + high + 0.2, z], 0.3, () => { b.tube([[0, 0, 0], [0, -0.34, 0]], 0.008, 4, IRON); b.at([0, -0.6, 0], 0, () => b.lathe([[0.2, 0], [0.21, 0.05], [0.13, 0.2], [0.05, 0.28]], 12, cloth(WOOL[tone]))); b.lamp([0, -0.62, 0], 5, 0.8); });
}

/** Two seats of slats and velvet, side by side against a wall: x is their side. */
function benches(b: Builder, s: number, at: readonly number[], color: number): void {
  for (const z of at) b.at([s * (wide - 0.3), floor, z], (-s * Math.PI) / 2, () => {
    for (const x of [-0.78, 0.78]) b.at([x, 0, 0], 0, () => { b.at([0, 0, 0.02], 0, () => b.box(0.05, 0.42, 0.46, IRON)); b.tube(curve([[0, 0.4, 0.26], [0, 0.66, 0.24], [0, 0.68, -0.1], [0, 0.95, -0.22]], 10), 0.024, 6, BRASS); });
    b.at([0, 0.38, 0.03], 0, () => b.box(1.6, 0.1, 0.5, { ...cloth(color, 0.2), bevel: 0.045, soft: true }));
    b.at([0, 0.5, -0.2], 0, () => b.box(1.6, 0.46, 0.09, { ...cloth(color, 0.2), bevel: 0.04, soft: true }), -0.12);
  });
}
const frame = (b: Builder, w: number, h: number, draw: () => void): void => { b.slab([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], 0.02, { color: 0xe9d9b4, kind: 'cloth', ghost: true }); for (const [x, y, lw, lh] of [[0, -0.03, w + 0.1, 0.05], [0, h - 0.02, w + 0.1, 0.05], [-w / 2 - 0.02, 0, 0.05, h], [w / 2 + 0.02, 0, 0.05, h]]) b.at([x, y, 0], 0, () => b.box(lw, lh, 0.06, wood(0xb98a3e, 0.1))); b.at([0, 0, 0.021], 0, draw); };

/** Six: the carpet of Hector, on which one goes barefoot. */
function carpeted(b: Builder): void {
  const runner = (z0: number, z1: number, n: number) => { b.sheet((u, v) => [(u - 0.5) * 1.06, 0.014 + 0.006 * Math.sin(v * 37), z1 + (z0 - z1) * v], b.far ? 2 : 14, n, 0.022, cloth(0x9e2f2a, 0.06), cloth(0x6d211e), (u) => { const x = Math.abs(u - 0.5); return x > 0.45 ? 0xd9a441 : x > 0.4 ? 0x7d231f : x > 0.36 ? 0xd9a441 : 0xa8332c; }); };
  b.at([0, floor, 0], 0, () => runner(-end + 0.1, end - 0.1, b.far ? 1 : 24));
  // Its end comes down the steps toward who arrives by the road.
  b.sheet((u, v) => { const t = v * 2.9, x = t < 0.5 ? 0.48 + t : t < 1.2 ? 0.98 + 0.03 * Math.sin(t) : t < 1.95 ? 1.0 + (t - 1.2) : 1.76 + Math.max(0, t - 2.45) * 0.9, y = t < 0.5 ? floor : t < 1.2 ? floor - (t - 0.5) : t < 1.95 ? STEP : Math.max(-0.33, STEP - (t - 1.95)); return [x + 0.012, y + 0.02, 5.65 + (0.5 - u) * 0.58]; }, 6, b.far ? 8 : 34, 0.02, cloth(0x9e2f2a, 0.1), cloth(0x6d211e), (u) => (Math.abs(u - 0.5) > 0.38 ? 0xd9a441 : 0xa8332c));
  if (b.far) return;
  for (let n = 0; n < 9; n++) for (const [s, x] of [[1, 0.16], [-1, -0.16]]) b.at([x, floor + 0.027, -4.2 + n * 1.05], 0, () => b.slab([[-0.09, 0], [0, -0.14], [0.09, 0], [0, 0.14]], 0.004, { ...cloth(0xd9a441), fine: true }), -Math.PI / 2, 0, [s, 1, 1]);
  benches(b, 1, [-3.4, -0.95, 1.5], 0x3f6a4c); benches(b, -1, [-2.6, 0.2, 2.7], 0x3f6a4c);
  // His shoes, side by side: he only goes barefoot on it.
  b.at([-0.92, floor, 4.35], 1.2, () => boots(b, 0, 0x4a2c20)); b.at([0.98, floor, 4.3], -1.1, () => boots(b, 1, 0x7a3a28)); b.at([1.12, floor, 3.95], -1.4, () => boots(b, 0, 0x3a2a22));
  for (const [s, z, n] of [[1, 0.28, 0], [-1, 1.45, 1], [-1, -1.2, 2]] as const) b.at([s * (wide - 0.05), floor + 1.02, z + 0.64], (-s * Math.PI) / 2, () => frame(b, 0.32, 0.42, () => b.slab(n === 1 ? [[-0.12, 0.08], [0.12, 0.08], [0, 0.32]] : [[-0.1, 0.08], [0.1, 0.08], [0.1, 0.16], [0.03, 0.18], [0.03, 0.34], [-0.03, 0.34], [-0.03, 0.18], [-0.1, 0.16]], 0.004, cloth([0x8a3a2c, 0x3f8279, 0x4f6f86][n]))));
  for (const z of [-3.2, 0, 3.2]) b.at([0, floor + high + 0.24, z], 0, () => lantern(b, 0.34, 0.95, 1, 6));
  for (const [x, z] of [[1.12, 3.25], [-1.12, -4.45], [-1.12, 4.0 - 0.6]]) b.at([x, floor, z], 0, () => pot(b, 0.17, 0.3, 0xb5694a, 'agave'));
  // A thread of wool has been here.
  b.tube(curve([[0.1, floor + 0.05, -end], [0.3, floor + 0.05, -4.2], [0.42, floor + 0.05, -1], [0.3, floor + 0.05, 2], [0.36, floor + 0.05, 4.6], [0.15, floor + 0.05, end]], 30), 0.018, 5, { color: WOOL[0], kind: 'straw', ghost: true });
}

/** Five: the suitcases, all on the same side. The floor still knows where they were. */
function luggage(b: Builder): void {
  // The rings one pulls by: on the roof, on the frame. Yellow, as everything that asks for a hook.
  const eye = (r: number) => { b.tube(Array.from({ length: 21 }, (_, n) => { const a = (n / 20) * TAU; return [Math.sin(a) * r, Math.cos(a) * r - r, 0.05] as P3; }), r * 0.2, b.far ? 5 : 9, metal(HUE.hand, 0.2)); b.at([0, -0.02, -0.03], 0, () => b.slab([[-r * 1.3, -r * 0.4], [r * 1.3, -r * 0.4], [r * 1.3, r * 0.9], [-r * 1.3, r * 0.9]], 0.05, IRON)); };
  for (const s of [-1, 1]) { b.at([s * (wide + 0.17), floor + high - 0.02, 0], (s * Math.PI) / 2, () => eye(0.2)); b.at([s * (wide + 0.14), 0.94, 0], (s * Math.PI) / 2, () => eye(0.13)); }
  // On the roof, what did not fit: tied down, on the side of the road too.
  b.at([0.35, floor + high + 0.72, 0], 0, () => { for (const [x, z, w, h, d, c] of [[0.5, -3.1, 0.9, 0.36, 0.6, 0x8b5a3a], [0.62, -2.1, 0.8, 0.3, 0.55, 0x3f6f74], [0.5, -2.7, 0.7, 0.3, 0.5, 0xb98a3e], [0.55, 1.9, 0.95, 0.4, 0.6, 0x7a4f6a], [0.6, 2.85, 0.7, 0.32, 0.5, 0x9c4a38]] as const) b.at([x - 0.3, z === -2.7 ? 0.34 : -0.04, z], Math.PI / 2 + b.between(-0.15, 0.15), () => suitcase(b, w, h, d, c), 0, 0); });
  if (b.far) return;
  for (const [n, { at: [, , z], half: [x, , d] }] of [...BAGS, { at: [0, 0, -1.15], half: [0.3, 0.3, 0.44] }].entries()) b.at([-1.08, floor + 0.004, z], 0, () => { b.box(x * 2 + 0.06, 0.005, d * 2 + 0.06, wood(0xd6b27c, -0.1)); for (const [px, pz, w, l] of [[0, d + 0.05, x * 2 + 0.16, 0.04], [0, -d - 0.05, x * 2 + 0.16, 0.04], [x + 0.06, 0, 0.04, d * 2 + 0.1], [-x - 0.06, 0, 0.04, d * 2 + 0.1]]) b.at([px, 0, pz], 0, () => b.box(w, 0.008, l, { color: n % 2 ? 0xefe3c8 : 0xe9d3a0, kind: 'plain', ghost: true, bevel: 0 })); });
  // The nets, empty on the cliff side, one label left.
  for (const s of [-1, 1]) for (const z of [-2.76, 0, 2.76]) b.at([s * wide, floor + 2.02, z], (-s * Math.PI) / 2, () => { for (const x of [-1.2, 1.2]) b.tube(curve([[x, -0.2, 0.03], [x, -0.04, 0.2], [x, 0, 0.46]], 6), 0.02, 5, BRASS); b.tube([[-1.25, 0, 0.46], [1.25, 0, 0.46]], 0.02, 6, BRASS); for (let n = 0; n <= 12; n++) b.tube([[-1.2 + n * 0.2, 0, 0.46], [-1.1 + n * 0.2, -0.05, 0.24], [-1.2 + n * 0.2, -0.02, 0.03]], 0.007, 3, { color: 0xb99a66, kind: 'straw', ghost: true, fine: true }); for (const d of [0.14, 0.3]) b.tube([[-1.2, -0.04, d], [1.2, -0.04, d]], 0.007, 3, { color: 0xb99a66, kind: 'straw', ghost: true, fine: true }); });
  for (const [z, turn] of [[-4.3, 0.3], [4.2, -0.4]]) b.at([-0.95, floor, z], turn, () => sack(b, 0.46));
  for (const z of [-2.4, 2.4]) b.at([0, floor + high + 0.24, z], 0, () => lantern(b, 0.3, 0.9, 0.9, 6));
  // She has begun with this one.
  b.sheet((u, v) => [(u - 0.5) * 1.1, 0.02 + 0.01 * Math.sin(v * 30), -4.75 + v * 1.1 * (0.86 + 0.14 * Math.sin(u * 22))], 16, 12, 0.02, cloth(WOOL[4]), cloth(WOOL[4]), (u, v) => stitch(Math.floor(v * 12) + 10, Math.floor(u * 16)));
  b.at([0, floor, 0], 0, () => b.sheet((u, v) => [(0.5 - u) * 1.1, 0.02 + 0.01 * Math.sin(v * 30), -4.75 + v * 1.1 * (0.86 + 0.14 * Math.sin(u * 22))], 16, 12, 0.02, cloth(WOOL[4]), cloth(WOOL[4]), (u, v) => stitch(Math.floor(v * 12) + 10, Math.floor(u * 16))));
  for (const x of [-0.56, 0.56]) b.at([x, floor, -end + 0.1], 0, () => { for (let n = 0; n < 5; n++) b.at([0, 0.02 + n * 0.19, 0], 0, () => b.lathe([[0.04, 0], [0.062, 0.02], [0.062, 0.17], [0.04, 0.19]], 9, cloth(WOOL[n]))); });
}

/** Four: laid for lunch, eleven years ago. */
function restaurant(b: Builder): void {
  for (const s of [-1, 1]) for (let n = 0; n < PANES.count; n++) b.at([s * (wide + wall), floor + PANES.sill + PANES.h + 0.16, pane(n)], (s * Math.PI) / 2, () => awning(b, 1.5, { out: 0.62, drop: 0.4, hem: 0.14, band: 0.25, a: n % 2 ? 0xc24a36 : 0xb9402f, c: 0xf2e2ba, tired: (n * 3 + (s > 0 ? 1 : 0)) % 4 === 0 ? 0.6 : 0.1 }));
  if (b.far) return;
  for (const s of [-1, 1]) for (const [n, z] of [-3.3, -0.9, 1.5, 3.7].entries()) {
    if (s < 0 && n === 3) continue;
    b.at([s * (wide - 0.42), floor, z], 0, () => {
      b.at([0, 0.61, 0], 0, () => b.box(0.7, 0.05, 0.8, wood(HUE.wood))); b.lathe([[0.2, 0], [0.19, 0.03], [0.05, 0.08], [0.045, 0.62]], 10, IRON);
      // The cloth, its folds at the corners, its crumbs.
      b.sheet((u, v) => { const x = (0.5 - u) * 2, q = (v - 0.5) * 2, over = Math.max(0, Math.max(Math.abs(x) - 0.62, Math.abs(q) - 0.62)) / 0.38, cx = Math.sign(x) * Math.min(1, Math.abs(x) / 0.62), cz = Math.sign(q) * Math.min(1, Math.abs(q) / 0.62); return [cx * 0.385 + Math.sign(x) * over * 0.02 * Math.sin(q * 11), 0.688 - over * 0.24 - (over ? 0.015 * Math.sin(x * 9 + q * 7) : 0), cz * 0.435 + Math.sign(q) * over * 0.02 * Math.sin(x * 11)]; }, 12, 12, 0.012, cloth(0xf3e8d0, 0.05), cloth(0xd9c7a2), (u, v) => { const x = Math.abs(u - 0.5), q = Math.abs(v - 0.5); return Math.max(x, q) > 0.42 ? 0xb9402f : 0xf3e8d0; });
      for (const q of [-0.24, 0.24]) { b.at([-0.02 * s, 0.695, q], 0, () => { b.lathe([[0, 0], [0.09, 0], [0.14, 0.018], [0.142, 0.026], [0.09, 0.012], [0, 0.01]], 16, { color: 0xf1ead9, kind: 'metal', wear: 0, ghost: true }); if ((n + (q > 0 ? 1 : 0)) % 2) b.lathe([[0.1, 0.014], [0.05, 0.05], [0, 0.062]], 9, { color: DUST, kind: 'sand', ghost: true }); }); b.at([0.02, 0.695, q * 1.62], 0, () => b.box(0.02, 0.008, 0.02, { ...IRON, fine: true })); for (const e of [-1, 1]) b.at([-0.02 * s + e * 0.18, 0.697, q], 0, () => b.box(0.014, 0.008, 0.16, { ...metal(0xb9b2a4, 0.1), fine: true })); b.at([s * 0.2, 0.695, q * 0.75], 0, () => b.lathe([[0.03, 0], [0.008, 0.01], [0.008, 0.06], [0.036, 0.09], [0.034, 0.15], [0.028, 0.1], [0, 0.07]], 10, { color: 0x7fa9a0, kind: 'glass', ghost: true, fine: true })); }
      b.at([s * 0.22, 0.695, 0], 0, () => { b.lathe([[0.05, 0], [0.055, 0.015], [0.014, 0.03], [0.014, 0.12], [0.03, 0.13], [0.02, 0.24], [0, 0.27]], 9, BRASS); b.lathe([[0.055, 0.2], [0.09, 0.2], [0.05, 0.33], [0.03, 0.33]], 12, { color: 0xe8b25c, kind: 'lamp', glow: 0.8, ghost: true }); b.lamp([0, 0.3, 0], 3, 0.7); });
    });
    for (const e of [-1, 1]) b.at([s * (wide - 0.45), floor, z + e * 0.72], e > 0 ? Math.PI : 0, () => chair(b, [0x8f3a2c, 0x3f8279][n % 2]));
  }
  // The dish of the day, under its bell. Nobody has dared.
  b.at([-(wide - 0.42), floor, 3.7], 0, () => { b.box(0.7, 0.86, 1.1, wood(0x7a4c2e), 0.03); b.at([0, 0.86, 0], 0, () => b.box(0.78, 0.05, 1.2, { color: 0xe8dcc4, kind: 'stone', ghost: true })); b.at([0, 0.92, -0.2], 0, () => cloche(b, 0.22, 0.34, 0xc9b27a)); b.at([0, 0.92, 0.32], 0, () => { for (let n = 0; n < 5; n++) b.at([0, n * 0.022, 0], n, () => b.lathe([[0, 0], [0.09, 0], [0.14, 0.018], [0.1, 0.016], [0, 0.012]], 14, { color: 0xf1ead9, kind: 'metal', wear: 0, ghost: true })); }); });
  // Noon, on both walls.
  for (const e of [-1, 1]) b.at([0, floor + doorHigh + 0.22, e * (half - 0.12)], e > 0 ? Math.PI : 0, () => { b.at([0, 0, 0], 0, () => b.lathe([[0, 0], [0.19, 0], [0.2, 0.02], [0.17, 0.05], [0.16, 0.03], [0, 0.03]], 22, { color: 0xf4ead2, kind: 'metal', wear: 0, ghost: true }), Math.PI / 2); for (const [x, l] of [[-0.012, 0.13], [0.014, 0.09]]) b.at([x, 0, 0.035], 0, () => b.box(0.014, l, 0.008, IRON)); });
  for (const z of [-2.1, 0.3, 2.6]) b.at([0, floor + high + 0.24, z], 0, () => lantern(b, 0.28, 1, 1, 6));
  // The desert came in to eat.
  b.clay(fuse(0.2, ellipsoid(0.5, 0.2, 1.1).at(-1.15, 0, 2.4), ellipsoid(0.34, 0.13, 0.7).at(-0.9, 0, 1.6)).uneven(0.03, 0.3, 4, 2), { color: DUST, kind: 'sand', ghost: true }, { cell: 0.08, error: 0.01, floor: 0.0 });
  b.tube(curve([[0.15, floor + 0.03, -end], [-0.1, floor + 0.03, -3], [0.1, floor + 0.03, 0], [-0.05, floor + 0.03, 2]], 16), 0.018, 5, { color: WOOL[0], kind: 'straw', ghost: true }); wool(b, [-0.05, floor, 2.1], 0.12, WOOL[0]);
}

/** Three: nobody watered, and then everybody grew. */
function greenhouse(b: Builder): void {
  const y = floor + high;
  // The one which went through the roof: one sees it from the bridge.
  b.at([-0.72, floor, 1.35], 0.4, () => {
    b.lathe([[0.36, 0], [0.5, 0.42], [0.55, 0.44], [0.54, 0.54], [0.44, 0.52], [0, 0.5]], 16, { color: 0xb0623f, kind: 'terracotta', wear: 0.25, ghost: true });
    const rib = (a: P3, c: P3, r: number) => { const n = b.far ? 6 : 14; b.clay(capsule(a, c, r), { color: 0x6f8d52, kind: 'plain', ghost: true }, { cell: r * 0.45, error: 0.012 }); if (!b.far) for (let k = 0; k < 9; k++) { const q = (k / 9) * TAU; b.tube(Array.from({ length: n }, (_, i) => { const t = i / (n - 1), cap = Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.9) / 0.1) ** 2)); return [a[0] + (c[0] - a[0]) * t + Math.sin(q) * r * cap, a[1] + (c[1] + r - a[1]) * t, a[2] + (c[2] - a[2]) * t + Math.cos(q) * r * cap] as P3; }), 0.03, 4, { color: 0x86a463, kind: 'plain', ghost: true }); } };
    rib([0, 0.5, 0], [0.05, 4.9, 0], 0.27);
    b.clay(fuse(0.12, capsule([0, 3.3, 0], [0.62, 3.5, 0.05], 0.15), capsule([0.62, 3.5, 0.05], [0.68, 4.5, 0.05], 0.17)), { color: 0x7b9a5a, kind: 'plain', ghost: true }, { cell: 0.08, error: 0.012 });
    b.clay(fuse(0.12, capsule([0, 3.75, 0], [-0.55, 3.9, -0.1], 0.13), capsule([-0.55, 3.9, -0.1], [-0.6, 4.7, -0.1], 0.15)), { color: 0x7b9a5a, kind: 'plain', ghost: true }, { cell: 0.08, error: 0.012 });
    for (const [x, h, r] of [[0.05, 5.15, 0.2], [0.68, 4.66, 0.13], [-0.6, 4.84, 0.12]]) for (let k = 0; k < 9; k++) b.blade([x, h, 0], (k / 9) * TAU, 0.7, r * 2, r * 1.1, 0.9, 0xd8487e, 0xf59ab8);
  });
  // Out by the windows, over the edge of the roof.
  climber(b, [[wide + 0.16, floor + 0.7, -3.9], [wide + 0.2, floor + 1.9, -3.0], [wide + 0.16, y + 0.1, -1.6], [wide + 0.1, y + 0.34, 0.6], [wide + 0.1, y + 0.3, 2.6]], { r: 0.34, flower: 0.5 });
  climber(b, [[-wide - 0.16, floor + 0.5, 3.9], [-wide - 0.2, floor + 1.8, 3.3], [-wide - 0.1, y + 0.2, 1.6], [-wide - 0.1, y + 0.3, -1.4]], { r: 0.32, flower: 0.4 });
  foliage(b, [{ at: [0.8, y + 0.7, -2.4], r: 0.62 }, { at: [0.2, y + 1.02, -3.2], r: 0.56 }, { at: [-0.7, y + 0.72, -1.9], r: 0.5 }, { at: [0.55, y + 0.95, 3.2], r: 0.6 }, { at: [1.2, y + 0.3, 3.9], r: 0.5 }], { flower: 0.25, tints: [0xe5a13a, 0xf0c46a, 0xc22f92] });
  for (const s of [-1, 1]) b.at([s * (wide + wall + 0.14), floor + PANES.sill - 0.24, 0], 0, () => { b.box(0.26, 0.22, 8.8, wood(0x8c5a38, 0.35)); foliage(b, Array.from({ length: 9 }, (_, n) => ({ at: [s * 0.04, 0.24, -4 + n] as P3, r: 0.25 })), { flower: 0.6, tints: [0xd8487e, 0xe5a13a, 0xefe0c0] }); });
  if (b.far) return;
  b.at([wide - 0.42, floor, -2.4], 0, () => { earthBed(b, 0.76, 3.6, 0.46, null, 0.1); foliage(b, [-1.4, -0.7, 0, 0.7, 1.4].map((z) => ({ at: [0, 0.6, z] as P3, r: 0.32 })), { flower: 0.3 }); });
  b.at([wide - 0.42, floor, 2.3], 0, () => { earthBed(b, 0.76, 3.6, 0.46, null, 0.1); for (let n = 0; n < 26; n++) b.blade([b.between(-0.25, 0.25), 0.44, b.between(-1.6, 1.6)], b.random() * TAU, 1.25, b.between(0.5, 1.1), 0.09, 0.8, 0x4f7038, 0xa8b04a); });
  b.at([-(wide - 0.4), floor, -2.6], 0, () => { b.at([0, 0.6, 0], 0, () => b.box(0.7, 0.05, 3.4, wood(0xa06a40, 0.3))); for (const z of [-1.55, 1.55]) for (const x of [-0.28, 0.28]) timber(b, [x, 0, z], [x, 0.6, z], 0.07, 0.07, wood(0x7a4c2e)); for (const [n, z] of [-1.35, -0.75, -0.15, 0.5, 1.2].entries()) b.at([b.between(-0.1, 0.1), 0.65, z], n, () => (n % 2 ? pottedCactus(b, 0.4 + 0.1 * n, 0.09) : pot(b, 0.16, 0.24, [0xb5694a, 0x3f6f86, 0xc98a45][n % 3], n ? 'flower' : 'herb'))); b.at([0.05, 0, -0.9], 0.4, () => pot(b, 0.2, 0.3, 0x9c4a38, 'none')); });
  b.at([-0.95, floor, -0.35], 2.2, () => wateringCan(b, 0x74bfa8), 0, 1.3);
  for (const [x, z] of [[0.5, -1.2], [0.42, 1.2], [-0.55, 3.4], [-0.5, -3.7]]) b.at([x, y + 0.55, z], 0, () => { b.tube([[0, 0, 0], [0, -0.7, 0]], 0.008, 4, IRON); b.at([0, -0.95, 0], 0, () => { b.lathe([[0.06, 0], [0.18, 0.12], [0.2, 0.24], [0.17, 0.24], [0, 0.2]], 12, cloth(0xa9854a)); foliage(b, [{ at: [0, 0.24, 0], r: 0.27 }], { flower: 0.5 }); for (let k = 0; k < 9; k++) b.blade([0.12 * Math.sin(k), 0.2, 0.12 * Math.cos(k)], k, 0.2, 0.5, 0.07, 1.9, 0x4f7038, 0xa8b04a); }); });
  b.at([0, floor, -4.35], 0, () => rug(b, 0.1, 0.1, [0x7a4c2e], 0x7a4c2e, { fringe: false }));
  // Leaves on the floor, a way kept through them.
  for (let n = 0; n < 40; n++) { const s = b.pick([-1, 1]); b.at([s * b.between(0.3, 0.75), floor + 0.012, b.between(-4.6, 4.6)], b.random() * TAU, () => b.slab([[-0.02, -0.06], [0.03, -0.02], [0, 0.07], [-0.035, 0.01]], 0.006, { color: b.pick([0xa8893a, 0x7a5a2a, 0x8a9a4a]), kind: 'plain', ghost: true, fine: true }), -Math.PI / 2 + b.between(-0.2, 0.2)); }
}

export function carriage(b: Builder, k: number): void { b.reseed(40 + k); shell(b, k, DRESS[k]); [greenhouse, restaurant, luggage, carpeted, knitted][k - 2](b); void CARS; }

/** One of the suitcases one carries: its middle at the origin. */
export function bag(b: Builder, k: number): void {
  const { half: [x, y, z], color } = BAGS[k], strap = { color: 0x4e3326, kind: 'plain', bevel: 0.012, soft: true, ghost: true } as Look;
  b.at([0, -y, 0], 0, () => {
    b.at([0, 0, 0], 0, () => b.box(x * 2 - 0.02, y * 2 - 0.02, z * 2 - 0.02, { color, kind: 'cloth', wear: 0.35, bevel: 0.05, soft: true, ghost: true }, 0.05));
    for (const s of [-1, 1]) { b.at([0, -0.004, s * z * 0.52], 0, () => b.box(x * 2 + 0.012, y * 2 + 0.008, 0.07, strap)); for (const q of [-1, 1]) for (const u of [0, 1]) b.at([q * (x - 0.05), u * (y * 2 - 0.13), s * (z - 0.05)], 0, () => b.box(0.13, 0.13, 0.13, strap)); }
    b.at([0, y * 1.05, 0], 0, () => b.box(x * 2 + 0.006, 0.02, z * 2 + 0.006, metal(HUE.brass, 0.2)));
    b.tube(curve([[0, y * 2, -0.12], [0, y * 2 + 0.07, -0.09], [0, y * 2 + 0.07, 0.09], [0, y * 2, 0.12]], 8), 0.02, 7, strap);
    for (const s of [-1, 1]) b.at([s * (x - 0.004), y * 1.2, -0.1], (s * Math.PI) / 2, () => { b.at([0.02, 0, 0], 0, () => b.slab([[-0.09, -0.06], [0.09, -0.06], [0.09, 0.07], [-0.09, 0.07]], 0.012, cloth(0xefdcae)), 0, 0.1 * k); b.at([-0.16, -0.12, 0], 0, () => b.lathe([[0, 0.012], [0.07, 0.012], [0.07, 0]], 14, cloth([0x3f8279, 0xd9a441, 0xb9402f, 0x4f6f86, 0xd9774a][k])), Math.PI / 2); });
  });
}
