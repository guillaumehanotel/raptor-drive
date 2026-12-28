import { tinted } from '../architecture/clay/masonry';
import { archway, box, capsule, carve, ellipsoid, fuse, leaf as leafFlat, less, outline, prism, rect } from '../architecture/clay/sdf';
import { bent, curve, disc, rectangle, type Builder, type Look, type P2, type P3 } from '../architecture/mesh';
import { boards, crate, door, HUE, lantern, sash, shelf, sill, timber } from '../quarter/fittings';
import { cup, drum, kettle, lerp, rim, slack, stool, TAU, tool, tyre, type TOOL } from '../quarter/parts-a';
import { walls } from '../quarter/parts-b';
import { write } from './letters';
import { ROOF } from './site';

/** The station of Les Trois-Gouttes: one great leaf of copper over two pumps, and the low house behind it. In the frame of the relay. */
export const LIME = 0xe4d6bd, BAND = 0xa83a2c, RUST = 0x8a4a2e;
export const iron = (color: number, wear = 0.25): Look => ({ color, kind: 'metal', wear, ghost: true });
export const paint = (color: number, wear = 0.1): Look => ({ color, kind: 'plain', wear, ghost: true });
export const oak = (color = 0x7a5238, wear = 0.2): Look => ({ color, kind: 'wood', wear, ghost: true });

// --- The leaf ----------------------------------------------------------------------------------------------------

/** From its stem on the left to its tip on the right. */
const L = { x0: -14.2, long: 22.4 } as const;
const half = (u: number): number => 5.5 * Math.sin(Math.PI * Math.min(1, 0.05 + 0.95 * u) ** 0.72) ** 0.8 * (1 - 0.12 * u);
/** A point of its skin: `u` along it, `s` across, -1 behind, 1 toward the road. It is turned like a real one: its foot shows its back, its tip its belly. */
export function skinAt(u: number, s: number): P3 {
  const w = half(u), across = s * w, turn = lerp(-0.3, 0.17, Math.min(1, u * 1.15) ** 0.8), z = 0.75 + across + 0.5 * Math.sin(u * 2.6);
  return [L.x0 + L.long * u + 0.45 * (1 - u) * s * s, 5.1 + 1.25 * Math.sin(Math.PI * Math.min(1, u * 0.86)) + 1.9 * u ** 1.7 + across * turn + 0.55 * Math.abs(s) ** 1.6 * (w / 5) - 0.35 * Math.max(0, Math.abs(s) - 0.8), z];
}
export function canopy(b: Builder): void {
  const veins = 9;
  // Plates of copper between the veins, two on each side, each one beaten by hand: green where it rains, brown where it is dry.
  for (let k = 0; k < veins; k++) for (const s of [-1, 1]) for (const row of [0, 1]) {
    if (k === 6 && s < 0 && row === 1) continue; // gone with the wind of the third year
    const patched = k === 3 && s > 0 && row === 1, u0 = k / veins, u1 = (k + 1) / veins, lift = 0.012 * ((k + row) % 2), tone = b.random();
    const color = patched ? 0xa39a86 : tone < 0.3 ? 0x7cc0ab : tone < 0.65 ? 0x93d1bb : tone < 0.85 ? 0xaedcc6 : 0x74b09d;
    b.sheet((p, q) => {
      const off = s > 0 ? (row + 1 - q) / 2 : -(row + q) / 2, sweep = 0.05 * Math.abs(off), at = skinAt(Math.min(1, Math.max(0, lerp(u0, u1, p) + sweep * (1 - u0))), off), dent = 0.05 * Math.sin(p * Math.PI) * Math.sin(q * Math.PI);
      return [at[0], at[1] + lift - dent, at[2]];
    }, 7, 6, 0.045, { color, kind: patched ? 'metal' : 'copper', wear: patched ? 0.5 : 0.34 }, { color: tinted(b, 0xb0683c, 0.12), kind: 'metal', wear: 0.22 }, (p, q) => { const run = Math.sin(p * 17 + k * 3) * Math.sin(q * 5 + row) + Math.sin(p * 31 + k) * 0.5; return patched ? color : run > 0.95 ? 0xa5633c : run > 0.6 ? 0x8a9a76 : color; });
  }
  // The rib down its middle, thick as a trunk where it leaves the pillar; the veins; the rim, rolled.
  const spine = Array.from({ length: 25 }, (_, k) => { const [x, y, z] = skinAt(k / 24, 0); return [x, y - 0.16 - 0.1 * (1 - k / 24), z] as P3; });
  b.tube(spine, (t) => 0.3 * (1 - t) ** 0.8 + 0.05, 12, { color: 0x7c4227, kind: 'metal', wear: 0.35 });
  for (let k = 1; k < veins; k++) for (const s of [-1, 1]) b.tube(Array.from({ length: 11 }, (_, i) => { const t = i / 10, [x, y, z] = skinAt(Math.min(1, k / veins + 0.05 * t * (1 - k / veins)), t * s * 0.99); return [x, y - 0.1 + 0.05 * t, z] as P3; }), (t) => 0.1 - 0.06 * t, 7, { color: 0x80452a, kind: 'metal', wear: 0.35, ghost: true });
  for (const s of [-1, 1]) b.tube(Array.from({ length: 41 }, (_, k) => skinAt(k / 40, s)), 0.065, 8, { color: 0x86bfa9, kind: 'copper', wear: 0.35, ghost: true }, false);
  // The plates come down over the edge, in a lip: from the road, which only sees its belly, the leaf is still green.
  for (const s of [-1, 1]) for (let k = 0; k < veins; k++) {
    const color = tinted(b, k % 3 ? 0x93d1bb : 0x7cc0ab, 0.06), gone = s > 0 && k === 4 ? 0.5 : 1;
    b.sheet((p, q) => { const t = s > 0 ? 1 - p : p, [x, y, z] = skinAt(Math.min(1, lerp(k + 0.012, k + 0.988, t) / veins), s), fall = q * (0.34 + 0.12 * Math.sin(p * Math.PI)) * gone; return [x, y + 0.05 - fall, z + s * (0.07 + 0.1 * Math.sin(q * 1.9))]; }, 6, 3, 0.03, { color, kind: 'copper', wear: 0.3 }, { color: 0x8a5233, kind: 'metal', wear: 0.3 });
  }
  // The pillar: a trunk that opens in two to hold it, an eye between.
  const post = outline(curve([[-13.35, 0.1, 0], [-13.2, 1.3, 0], [-13.3, 2.4, 0], [-13.85, 3.6, 0], [-14.35, 4.6, 0], [-14.1, 5.25, 0], [-12.9, 5.75, 0], [-10.7, 6.2, 0], [-9.1, 6.35, 0], [-9.3, 6.0, 0], [-10.7, 5.2, 0], [-11.5, 4.1, 0], [-11.9, 2.8, 0], [-11.95, 1.5, 0], [-11.65, 0.1, 0]], 60).map(([x, y]) => [x, y] as P2));
  const eye = outline(Array.from({ length: 26 }, (_, k) => { const a = (k / 26) * TAU; return [-12.95 + Math.cos(a) * 0.52 + Math.sin(a) * 0.12, 4.35 + Math.sin(a) * 0.78] as P2; }));
  b.clay(fuse(0.12, prism(less(post, eye), -0.42, 0.42, 0.2).at(0, 0, 0.95), capsule([-12.6, 0.2, 0.95], [-12.55, 1.9, 0.95], 0.62, 0.45)).wobble(0.03, 1.4, 4).uneven(0.012, 0.35, 7, 2), (x, y, z) => {
    const line = 2.15 + 0.14 * Math.sin(x * 5 + z * 3) + 0.08 * Math.sin(z * 11);
    return y < line ? { color: LIME, kind: 'plaster', wear: 0.35 } : { color: Math.sin(x * 4 + y * 2.3) > 0.72 ? 0x6f9a86 : Math.sin(y * 5 + x) > 0.4 ? 0x7c4227 : 0x8f5030, kind: 'metal', wear: 0.4 };
  }, { cell: 0.09, error: 0.008 });
  b.clay(fuse(0.02, box(2.5, 0.55, 1.75, 0.1).at(-12.5, -0.12, 0.95), box(2.0, 0.24, 1.35, 0.07).at(-12.5, 0.42, 0.95)).uneven(0.018, 0.4, 3, 2), { color: 0xcdb48d, kind: 'stone', wear: 0.25 }, { cell: 0.08, floor: -0.2 });
  // A slender second foot, as an afterthought of the insurance.
  b.tube(bent([[1.2, 0, -2.2], [1.25, 4.2, -2.1], [0.3, 7.0, -0.6]], 1.2), (t) => 0.15 - 0.05 * t, 10, { color: 0x7c4227, kind: 'metal', wear: 0.4 });
  b.at([1.2, 0, -2.2], 0, () => b.lathe([[0.36, -0.1], [0.34, 0.14], [0.16, 0.24], [0.14, 0.3]], 14, { color: 0xcdb48d, kind: 'stone' }));
}

/** What one sees of the place from half a kilometre away: three drops of enamel over the road, and its name for whoever comes nearer. Both ways. */
export function sign(b: Builder): void {
  const stem: P3[] = [[0, 0, 0], [0.05, 5, 0], [0, 9.2, 0.1], [0, 11.6, 0.9], [0, 12.3, 2.3], [0, 11.75, 3.5]], drop = outline(curve([[0, 1.25, 0], [0.26, 0.62, 0], [0.55, 0, 0], [0.42, -0.5, 0], [0, -0.7, 0], [-0.42, -0.5, 0], [-0.55, 0, 0], [-0.26, 0.62, 0], [0, 1.25, 0]], 30).slice(1).map(([x, y]) => [x, y] as P2));
  b.tube(bent(stem, 1.4), (t) => 0.24 - 0.15 * t, 10, { color: 0x86bfa9, kind: 'copper', wear: 0.35 });
  b.lathe([[0.75, -0.3], [0.72, 0.3], [0.4, 0.5], [0.3, 0.75]], 14, { color: 0xcdb48d, kind: 'stone', wear: 0.25 });
  for (const [y, z, s] of [[10.15, 3.5, 1.15], [9.55, 1.95, 0.95], [8.35, 3.05, 0.8]] as const) {
    b.at([0, y, z], Math.PI / 2, () => { b.clay(prism(drop, -0.09, 0.09, 0.05), { color: 0xefe3c6, kind: 'plain', wear: 0.2 }, { cell: 0.07, error: 0.006 }); b.clay(prism(drop, -0.13, 0.13, 0.05).at(0, 0, 0), { color: 0x2f9fae, kind: 'plain', wear: 0.12 }, { cell: 0.07, error: 0.006 }); }, 0, 0, s);
    b.tube([[0, y + 1.2 * s, z], [0, 12.05 - 0.12 * Math.abs(z - 2.3), z]], 0.03, 5, { color: 0x4b3a30, kind: 'metal', ghost: true });
  }
  b.at([0, 5.4, 1.95], Math.PI / 2, () => {
    b.box(4.7, 1.6, 0.1, { color: BAND, kind: 'plain', wear: 0.3, bevel: 0.03 }); b.at([0, 0.1, 0], 0, () => b.box(4.46, 1.4, 0.15, { color: 0xf0e2c2, kind: 'plain', wear: 0.2, bevel: 0.03 }));
    for (const turn of [0, Math.PI]) b.at([0, 0, 0], turn, () => { b.at([0, 0.52, 0.085], 0, () => write(b, 'TROIS GOUTTES', 0.46, 0x9c2f24, 0.17)); });
  }, 0, 0.03);
  for (const y of [5.6, 6.7]) timber(b, [0, y, 0], [0, y + 0.02, 4.1], 0.09, 0.09, { color: 0x7c4227, kind: 'metal', wear: 0.35 });
}

// --- The house of the station ------------------------------------------------------------------------------------

const FRONT = -2.25;
/** Openings, x of their middle. */
export const BAY = { x: -7.55, w: 4.1, h: 2.95 } as const, WINDOW = { x: -11.95, y: 1.12, w: 3.1, h: 1.75 } as const, SHOP = { x: -4.25, w: 1.15, h: 2.3 } as const;
/** Red from the floor to the hand; the lime above, dirty; both have been redone where a truck leaned. */
export function garage(b: Builder): void {
  b.at([0, 0, FRONT], 0, () => {
    walls(b, {
      look: { color: LIME, wear: 0.2 }, foot: { h: 1.02, look: { color: BAND, wear: 0.3 }, out: 0.04 }, reveal: { color: 0xc9b48f, wear: 0.25 }, soft: 0.05, chips: 8, cell: 0.08,
      bodies: [{ w: 13.1, h: ROOF + 0.44, d: 7.7, at: [-9.5, 0, -3.85], parapet: [0.44, 0.34], worn: 0, batter: 0.08, round: 1.7 }, { w: 4.2, h: 2.75, d: 3.2, at: [-16.4, 0, -5.6], batter: 0.1, round: 0.4 }],
      holes: [
        { flat: rect(BAY.w, BAY.h, 0, BAY.h / 2, 0.05), at: [BAY.x, 0.01, 0], deep: 1.2, flare: 0.02 },
        { flat: rect(WINDOW.w, WINDOW.h, 0, WINDOW.h / 2, 0.06), at: [WINDOW.x, WINDOW.y, 0], deep: 0.34, frame: [0.1, 0.05] },
        { flat: archway(SHOP.w, SHOP.h, 0, 0, 0.34), at: [SHOP.x, 0.02, 0], deep: 0.32, frame: [0.1, 0.05] },
      ],
      cut: [box(11.9, 3.3, 6.4, 0.2).at(-9.5, 0.04, -3.75)],
      // A brow over the front, where the leaf throws its shade.
      more: [box(12.0, 0.17, 0.5, 0.07).at(-9.5, 3.32, 0.12), box(1.3, 0.5, 0.42, 0.09).at(-15.2, 0, 0.18)],
      scars: [{ at: [-15.0, 2.75, 0.1], size: 0.9, tall: 0.6 }, { at: [-9.9, 0.7, 0.05], size: 0.9, tall: 0.9 }, { at: [-5.25, 2.95, 0], size: 0.7, tall: 0.5 }, { at: [-3.1, 1.3, -0.6], size: 1.1, tall: 0.8 }],
    }, [{ in: box(11.98, 3.4, 6.46, 0.2).at(-9.5, 0, -3.75), look: (_, y) => ({ color: y < 1.3 ? 0x7d8f84 : 0xc9b592, wear: 0.4 }) }]);
    // The copper leaf of the company, painted on the wall by somebody who had time.
    b.at([-14.55, 1.85, 0.03], 0, () => { for (const [x, y, a, s] of [[0, 0, 0.75, 1], [-0.28, -0.12, 1.35, 0.8], [0.2, -0.34, 0.25, 0.85]] as const) b.at([x, y, 0], 0, () => b.clay(prism(leafFlat([0, 0], [0.82 * s, 0], 0.27 * s), 0, 0.02, 0.006), { color: 0x5f7f5e, kind: 'plain', wear: 0.35, ghost: true }, { cell: 0.035, error: 0.004 }), 0, a); b.tube(curve([[-0.5, -0.75, 0.01], [-0.2, -0.3, 0.012], [0.05, 0.05, 0.012]], 10), 0.014, 5, paint(0x5f7f5e, 0.3)); });
    panes(b, WINDOW.x, WINDOW.y, WINDOW.w, WINDOW.h, 6, 3, [7, 13]);
    b.at([WINDOW.x, WINDOW.y - 0.01, 0], 0, () => sill(b, WINDOW.w, 0.44, { color: 0xc9a67a, kind: 'stone' }));
    b.at([SHOP.x, 0.02, -0.3], 0, () => door(b, SHOP.w - 0.08, SHOP.h - 0.04, 0x3f6f72, { arch: 0.32, pane: true }));
    b.at([SHOP.x, 0, 0.32], 0, () => b.box(1.5, 0.14, 0.62, { color: 0xc9a67a, kind: 'stone', bevel: 0.03 }, 0.06));
    // The iron rolled up over the workshop; the track of its wheels.
    b.at([BAY.x, 2.88, -0.35], 0, () => { b.at([-BAY.w / 2, 0, 0], 0, () => b.lathe([[0, 0], [0.24, 0], [0.24, BAY.w], [0, BAY.w]], 18, iron(0x8d7a68, 0.5)), 0, -Math.PI / 2); for (let k = 0; k < 4; k++) b.at([0, -0.26 - k * 0.1, 0.12], 0, () => b.slab(rectangle(BAY.w - 0.1, 0.095), 0.03, iron(0x9a8672, 0.5))); });
    for (const s of [-1, 1]) timber(b, [BAY.x + s * (BAY.w / 2 - 0.05), 0, -0.3], [BAY.x + s * (BAY.w / 2 - 0.05), BAY.h, -0.3], 0.1, 0.12, { ...oak(0x6b4a34), ghost: false });
    b.at([BAY.x, 0, 0.32], 0, () => b.box(BAY.w + 0.3, 0.09, 0.85, { color: 0xb9a07a, kind: 'stone', bevel: 0.03 }));
    // Keys on the wall, each on its nail, from the smallest to the one nobody has ever needed.
    b.at([-2.95 - 0.0, 1.95, -0.28], 0.62, () => { b.slab(rectangle(1.1, 0.07), 0.04, oak(0x7a5238)); (['wrench', 'wrench', 'hammer', 'wrench'] as (keyof typeof TOOL)[]).forEach((which, k) => b.at([-0.4 + k * 0.27, -0.12, 0.06], 0, () => tool(b, which, 0.34 + k * 0.08), 0, Math.PI)); });
    b.at([-2.93, 0, -4.1], Math.PI / 2, () => {
      const worn = (color: number): Look => ({ color, kind: 'plain', wear: 0.62, ghost: true, bevel: 0, front: true });
      b.at([0, 2.45, 0.02], 0, () => { b.slab(Array.from({ length: 30 }, (_, k) => [Math.sin((k / 30) * TAU) * 1.0, Math.cos((k / 30) * TAU) * 1.0] as P2), 0.004, worn(0xd9a14c)); for (const [x, y, r] of [[-0.55, -0.2, 0.3], [0, 0.12, 0.38], [0.55, -0.2, 0.3]] as const) b.at([x, y, 0.005], 0, () => { b.slab(tear(r * 1.12), 0.003, worn(0xefe0c0)); b.at([0, 0, 0.004], 0, () => b.slab(tear(r), 0.003, worn(0x3f8a90))); }); });
      b.at([0, 1.16, 0.024], 0, () => write(b, 'LES TROIS-GOUTTES', 0.27, 0x7d3324, 0.12));
      // A bench under it, polished by those who waited for their tank to fill.
      b.at([0.2, 0, 0.42], 0, () => { b.at([0, 0.42, 0], 0, () => b.box(2.4, 0.08, 0.42, oak(0x8a5f3f, 0.35))); for (const x of [-0.95, 0.95]) b.at([x, 0, 0], 0, () => b.box(0.22, 0.42, 0.36, { color: 0xc9a67a, kind: 'stone', bevel: 0.03 })); });
      b.at([-2.35, 0, 0.32], 0.3, () => drum(b, 0x4f7f80)); b.tube(bent([[2.75, 0, 0.1], [2.75, 3.9, 0.1], [2.75, 4.05, -0.4]], 0.15), 0.06, 9, iron(0x7c4a34, 0.4));
    });
    roof(b);
  });
}
/** What stands up there: a hatch, a trough for the pipe, bricks under a tarpaulin, a chair. Somebody liked it. */
function roof(b: Builder): void {
  b.at([-6.2, ROOF, -3.4], 0.2, () => { b.box(1.2, 0.5, 1.0, { color: 0xcdb48d, wear: 0.3, bevel: 0.05 }); b.at([0, 0.5, 0], 0, () => b.box(1.32, 0.06, 1.12, { color: 0x7d9a90, kind: 'metal', wear: 0.45 })); });
  b.at([-4.4, ROOF, -5.6], 0, () => { b.lathe([[0.3, 0], [0.28, 0.9], [0.4, 1.0], [0.42, 1.15], [0.3, 1.2]], 14, { color: 0xa5583c, kind: 'terracotta', wear: 0.2 }); });
  b.at([-10.4, ROOF, -2.0], 0.7, () => { b.at([0, 0.02, 0], 0, () => stool(b, 0.42, 0.18, 0xa83a2c)); b.at([0.5, 0, 0.1], 0, () => crate(b, 0.5, 0.36, 0.26)); b.at([0.5, 0.27, 0.1], 0, () => cup(b, 0.045, 0xefe0c0)); });
}
/** A window of many panes in iron, some of them gone in their corner. */
export function panes(b: Builder, x: number, y: number, w: number, h: number, nx: number, ny: number, broken: readonly number[], z = -0.3, glow = 0.35): void {
  b.at([x, y, z], 0, () => {
    const pw = w / nx, ph = h / ny;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const cx = (i + 0.5) * pw - w / 2, cy = (j + 0.5) * ph, gone = broken.includes(j * nx + i), look: Look = { color: gone ? 0x4a5a58 : b.pick([0x6f8f8c, 0x7f9a90, 0x63827f]), kind: 'glass', glow, front: true, ghost: true, bevel: 0 };
      if (gone) for (const ring of [[[-0.5, -0.5], [0.1, -0.5], [-0.12, -0.1], [-0.5, 0.2]], [[0.5, 0.5], [0.05, 0.5], [0.2, 0.12], [0.5, 0]]] as P2[][]) b.at([cx, cy, 0], 0, () => b.slab(ring.map(([p, q]) => [p * pw, q * ph] as P2), 0.008, look));
      else b.at([cx, cy, 0], 0, () => b.slab(rectangle(pw, ph), 0.008, look));
    }
    const bar = iron(0x4c4038, 0.3);
    for (let i = 0; i <= nx; i++) b.at([i * pw - w / 2, h / 2, 0], 0, () => b.slab(rectangle(i % 3 ? 0.03 : 0.055, h), 0.05, bar));
    for (let j = 0; j <= ny; j++) b.at([0, j * ph, 0], 0, () => b.slab(rectangle(w, j % ny ? 0.03 : 0.055), 0.046, bar));
  });
}
/** Inside: where trucks were mended, and the counter where a coffee came out when one sounded the horn three times. */
export function workshop(b: Builder): void {
  b.at([0, 0.04, FRONT], 0, () => {
    b.at([-9.5, 0, -3.75], 0, () => b.at([0, -0.02, 0], 0, () => b.box(11.8, 0.05, 6.3, { color: 0x9a8468, kind: 'paving', wear: 0.3 })));
    // Against the back: shelves up to the ceiling, tins, boxes with their screws.
    b.at([-7.4, 0, -6.6], 0, () => {
      for (const x of [-1.9, -0.65, 0.65, 1.9]) timber(b, [x, 0, 0.1], [x, 2.7, 0.1], 0.08, 0.3, oak(0x6b4a34));
      for (const y of [0.42, 1.02, 1.62, 2.2]) { b.at([0, y, 0.1], 0, () => b.box(3.9, 0.05, 0.42, oak(0x8a6545))); for (let k = 0; k < 11; k++) { const x = -1.72 + k * 0.345, dice = b.random(); b.at([x, y + 0.05, 0.12], b.between(-0.2, 0.2), () => { if (dice < 0.36) b.lathe([[0.1, 0], [0.1, 0.24], [0.08, 0.26], [0, 0.26]], 11, iron(b.pick([0xa83a2c, 0x7d9a90, 0xd2ac6a, 0x8f8a80]), 0.4)); else if (dice < 0.75) b.box(b.between(0.18, 0.28), b.between(0.14, 0.32), 0.26, { ...oak(b.pick([0xa5733f, 0x8a5f3f, 0xb98f5e])), bevel: 0.015 }); else if (dice < 0.86) kettle(b, 0.1); }); } }
    });
    // The bench, its vice, the drawer that never closes.
    b.at([-12.3, 0, -5.9], 0, () => { b.at([0, 0.78, 0], 0, () => b.box(3.2, 0.1, 0.85, oak(0x8a6545, 0.4))); for (const s of [-1, 1]) for (const z of [-0.32, 0.32]) timber(b, [s * 1.45, 0, z], [s * 1.45, 0.78, z], 0.11, 0.11, oak(0x6b4a34)); b.at([-0.9, 0.88, 0.2], 0.2, () => { b.box(0.18, 0.2, 0.3, { ...iron(0x55606a), bevel: 0.03 }); b.at([0, 0.2, 0.02], 0, () => b.box(0.3, 0.09, 0.12, { ...iron(0x55606a), bevel: 0.02 })); }); b.at([0.7, 0.55, 0.5], 0, () => crate(b, 0.6, 0.4, 0.18)); b.at([0.9, 0.88, -0.05], 0.4, () => drum(b, 0xb0432e, { r: 0.14, h: 0.26 })); });
    // Tyres, one pile upright, one that has given up.
    for (const [x, z, n] of [[-9.75, -4.4, 5], [-10.6, -4.0, 3]] as const) b.at([x, 0, z], 0, () => { for (let k = 0; k < n; k++) b.at([b.between(-0.05, 0.05), k * 0.235, b.between(-0.05, 0.05)], k, () => tyre(b, 0.38, 0.235)); });
    b.at([-9.6, 0.36, -2.6], 0.4, () => { b.at([0, 0, 0], 0, () => { tyre(b, 0.37, 0.23); rim(b, 0.2, 0.23, 0xd9b878); }, 1.24); });
    // The trolley, and the engine of a customer who said: Monday.
    b.at([-5.95, 0, -3.1], -0.25, () => { b.box(0.8, 0.62, 0.5, { ...iron(BAND, 0.35), bevel: 0.03 }); for (let k = 0; k < 3; k++) b.at([0, 0.1 + k * 0.19, 0.255], 0, () => { b.slab(rectangle(0.7, 0.15), 0.02, iron(0xb5503e, 0.3)); b.at([0, 0, 0.03], 0, () => b.tube([[-0.1, 0, 0], [0.1, 0, 0]], 0.014, 6, iron(0xcbb890))); }); b.at([0.05, 0.62, 0], 0.3, () => tool(b, 'pliers', 0.36), -Math.PI / 2); });
    // The counter, behind the door; the machine, a cup under it. Three lines on the slate, no price.
    b.at([-4.7, 0, -4.9], 0.0, () => {
      b.at([0, 0, 0], 0, () => b.box(2.1, 0.95, 0.6, { color: 0x3f6f72, kind: 'wood', wear: 0.35, bevel: 0.03 })); b.at([0, 0.95, 0], 0, () => b.box(2.25, 0.07, 0.72, oak(0x9a6a42)));
      b.at([0.45, 1.02, 0], 0, () => { b.clay(fuse(0.02, box(0.62, 0.42, 0.36, 0.08).at(0, 0.06, 0), ellipsoid(0.26, 0.2, 0.17).at(0, 0.56, 0)), { color: 0xc08a52, kind: 'copper', wear: 0.12, ghost: true }, { cell: 0.035 }); b.tube([[0, 0.24, 0.18], [0, 0.24, 0.3], [0, 0.17, 0.3]], 0.022, 7, iron(HUE.brass, 0.05)); b.at([0, 0, 0.29], 0, () => cup(b, 0.045, 0xefe0c0)); });
      for (const x of [-0.6, 0.1]) b.at([x, 0, 0.75], 0, () => stool(b, 0.62, 0.17, 0xa83a2c));
    });
    b.at([-6.1, 2.75, -2.2], 0, () => { b.slab([[-0.8, 0], [0.8, 0], [0.7, 0.12], [-0.7, 0.12]], 0.16, iron(0xb9ae9a, 0.3)); b.at([0, -0.03, 0.08], 0, () => b.tube([[-0.7, 0, 0], [0.7, 0, 0]], 0.035, 8, { color: HUE.light, kind: 'lamp', glow: 0.85, ghost: true })); for (const s of [-0.6, 0.6]) b.tube([[s, 0.1, 0.08], [s, 0.55, 0.08]], 0.01, 4, iron(0x4c4038)); b.lamp([0, -0.2, 0.1], 5.5, 1.3); });
    b.at([-11.8, 2.9, -2.6], 0, () => lantern(b, 0.25, 1.0, 1, 5));
    b.at([-4.4, 2.8, -2.6], 0, () => lantern(b, 0.2, 0.9, 1, 4));
  });
}

// --- The pumps ---------------------------------------------------------------------------------------------------

export const PUMPS: readonly P2[] = [[-2.4, 2.4], [3.6, 2.4]];
/** Red cabinets, their glass a lotus still closed: it was a light, on the days when somebody came at night. */
export function pumps(b: Builder): void {
  PUMPS.forEach(([x, z], n) => b.at([x, 0, z], n ? 0.05 : -0.06, () => {
    b.clay(fuse(0.02, box(2.9, 0.42, 1.55, 0.2).at(0, -0.22, 0), box(1.25, 0.14, 0.95, 0.06).at(0, 0.18, 0)).uneven(0.016, 0.5, n + 3, 2), { color: 0xd1b88f, kind: 'stone', wear: 0.25 }, { cell: 0.075, floor: -0.2 });
    b.at([0, 0.3, 0], 0, () => {
      const cabinet = fuse(0.03, box(0.98, 1.9, 0.64, 0.15), ellipsoid(0.46, 0.22, 0.29).at(0, 1.86, 0), box(1.06, 0.18, 0.72, 0.06), box(1.05, 0.09, 0.7, 0.04).at(0, 1.2, 0));
      b.clay(carve(0.015, cabinet, prism(rect(0.62, 0.62, 0, 1.58, 0.08), 0.255, 0.6), prism(rect(0.7, 0.72, 0, 0.66, 0.05), 0.3, 0.6), prism(rect(0.62, 0.5, 0, 1.6, 0.08), -0.6, -0.255)).uneven(0.009, 0.3, 7 + n), (px, y, pz) => { const chip = Math.sin(px * 9 + y * 3 + n) * Math.sin(y * 7 - pz * 5) + 0.5 * Math.sin(px * 21 + y * 17); return { color: chip > 0.92 ? 0xb58a5c : y < 0.17 ? 0x6b3b2a : chip < -1.02 ? 0xc65a42 : 0xad3a29, kind: 'metal', wear: 0.3 }; }, { cell: 0.042, error: 0.004 });
      for (const [s, turn] of [[1, 0], [-1, Math.PI]] as const) b.at([0, 1.58, s * 0.262], turn, () => {
        b.slab(rectangle(0.6, 0.6, 0.07), 0.012, { color: 0xf0e0bb, kind: 'glass', glow: 0.45, bevel: 0, ghost: true });
        // Three drums: litres, price, and what was given back for nothing.
        for (const y of [0.15, -0.02, -0.19]) { b.at([0, y, 0.012], 0, () => { b.slab(rectangle(0.46, 0.125, 0.02), 0.008, iron(0x2f2622)); b.at([0, -0.04, 0.012], 0, () => write(b, y > 0 ? 'OOO' : 'OO', 0.08, 0xefe2c6, 0.13)); }); }
      });
      b.at([0, 0.32, 0.305], 0, () => b.slab(leafRing(0.24), 0.02, iron(0xd9b46a, 0.2)));
      b.at([0, 2.02, 0], 0, () => lotus(b, 0.36));
      // The hose, from the shoulder to the ground and back to its hook.
      const s = n ? -1 : -1;
      b.tube(curve([[s * 0.5, 1.45, 0.05], [s * 0.72, 1.5, 0.12], [s * 0.92, 0.9, 0.24], [s * 0.86, 0.12, 0.3], [s * 0.66, -0.02, 0.28], [s * 0.6, 0.35, 0.16], [s * 0.57, 0.85, 0.08]], 26), 0.038, 9, { color: 0x2f2a28, kind: 'plain', wear: 0.25, ghost: true });
      b.at([s * 0.56, 0.86, 0.08], 0, () => { b.tube([[0, 0, 0], [0, 0.18, 0.01], [0, 0.27, 0.15]], (t) => 0.045 - 0.022 * t, 8, iron(HUE.brass, 0.2)); b.tube([[0, 0.03, 0.07], [0, 0.14, 0.12]], 0.014, 5, iron(HUE.hand)); b.box(0.14, 0.05, 0.16, iron(0x6b3b2a)); });
    });
  }));
}
const tear = (r: number): P2[] => Array.from({ length: 22 }, (_, k) => { const a = (k / 22) * TAU, up = Math.max(0, Math.cos(a)); return [Math.sin(a) * r * (1 - 0.62 * up ** 2), Math.cos(a) * r + up ** 3 * r * 0.75] as P2; });
const leafRing = (r: number): P2[] => Array.from({ length: 24 }, (_, k) => { const a = (k / 24) * TAU, w = r * (0.62 + 0.38 * Math.abs(Math.cos(a)) ** 0.6); return [Math.sin(a) * w * 0.62, Math.cos(a) * w] as P2; });
/** A bud of gold: two rows of petals round a globe of glass. */
export function lotus(b: Builder, r: number): void {
  b.lathe([[r * 0.55, 0], [r * 0.6, r * 0.08], [r * 0.24, r * 0.2], [r * 0.24, r * 0.3]], 16, iron(0x7a4a34));
  b.lathe([[r * 0.25, r * 0.28], [r * 0.66, r * 0.62], [r * 0.74, r * 1.05], [r * 0.5, r * 1.6], [0, r * 1.95]], 18, { color: 0xf3d29a, kind: 'lamp', glow: 0.72, ghost: true });
  for (const [count, wide, tall, open, off] of [[6, 0.62, 1.75, 0.98, 0], [6, 0.7, 1.2, 1.24, 0.5]] as const) for (let k = 0; k < count; k++) b.at([0, r * 0.25, 0], ((k + off) / count) * TAU, () => b.sheet((u, v) => {
    const p = (0.5 - u) * 2, w = r * wide * Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * v) ** 0.85), out = r * open * (0.28 + 0.62 * Math.sin(Math.min(1, v * 0.92) * Math.PI * 0.72) - 0.18 * v * v);
    return [p * w * 0.62, r * tall * v, out - 0.32 * w * p * p];
  }, 6, 8, 0.018, { color: tinted(b, off ? 0xc8923e : 0xdba94e, 0.06), kind: 'metal', wear: 0.22, ghost: true }, { color: 0xa87432, kind: 'metal', wear: 0.2 }));
}
/** The cord of bulbs under the leaf, and where each of them hangs. */
export function garlandLine(from: P3, to: P3, sag: number, each = 0.85): P3[] { return slack(from, to, sag, Math.max(4, Math.round(Math.hypot(to[0] - from[0], to[2] - from[2]) / each))); }
export { boards, disc, sash, shelf };
