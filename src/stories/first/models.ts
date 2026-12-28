import { box, capsule, carve, cylinder, ellipsoid, fuse, torus } from '../../architecture/clay/sdf';
import { curve, disc, rectangle, stroke, type Builder, type Look, type P3 } from '../../architecture/mesh';
import { baguette, crate, HUE, lantern, roundLoaf, timber } from '../../quarter/fittings';
import type { Source } from '../../quarter/models';
import { chain, lerp, stool, TAU, tyre } from '../../quarter/parts-a';
import { bench, cushion } from '../../quarter/parts-b';
import { boots as shoes, footprint, parasol } from '../../quarter/parts-e';
import { write } from '../../relay/letters';
import { CURTAIN } from './plan';

/** What tools/build-quarter.mjs sculpts for the first delivery: `node tools/build-quarter.mjs 'stories.first.*'`. */
const paint = (color: number, wear = 0.1): Look => ({ color, kind: 'plain', wear, ghost: true }), metal = (color: number, wear = 0.2): Look => ({ color, kind: 'metal', wear }), wood = (color: number, wear = 0.15): Look => ({ color, kind: 'wood', wear }), cloth = (color: number, wear = 0.1): Look => ({ color, kind: 'cloth', wear, ghost: true });
const EBONY = 0x2f2a28, CREAM = 0xf3ead2, INK = 0x3a2418;

// --- The telephone -------------------------------------------------------------------------------------------------
/** The handset, the same as on the wall of the garage (src/home/inside.ts), about the middle of its grip. */
function handset(b: Builder): void {
  b.tube(curve([[-0.035, 0.16, -0.03], [0, 0.06, 0], [0, -0.1, 0], [-0.035, -0.18, -0.03]], 10), (t) => 0.024 + 0.03 * Math.abs(t * 2 - 1) ** 4, 11, metal(EBONY, 0.05));
}

// --- Jean-Pierre ---------------------------------------------------------------------------------------------------
/** The jar of the relay (src/relay/works.ts) without its cap, buckled up on a cushion of its own. */
function jar(b: Builder): void {
  b.lathe([[0, 0], [0.135, 0], [0.158, 0.03], [0.16, 0.25], [0.115, 0.32], [0.115, 0.37], [0.1, 0.37], [0, 0.35]], 26, { color: 0xeadbb2, kind: 'plain', ghost: true, glow: 0.05 });
  // What lives in it, and how high it has climbed since Monday.
  for (const [x, y, r] of [[-0.09, 0.1, 0.02], [0.06, 0.07, 0.014], [-0.03, 0.27, 0.016], [0.1, 0.22, 0.02], [0.02, 0.05, 0.011], [-0.12, 0.2, 0.012]] as const) { const d = Math.sqrt(Math.max(0, 0.158 ** 2 - x * x)); b.at([x, y, d - 0.004], Math.asin(x / 0.158), () => b.lathe([[r, 0], [r * 0.7, 0.006], [0, 0.009]], 9, { ...paint(0xfaf1d6), fine: true }), Math.PI / 2); }
  b.at([0, 0.15, 0.158], 0, () => {
    b.slab(rectangle(0.13, 0.09, 0.01), 0.004, paint(CREAM));
    for (const x of [-0.025, 0.025]) b.at([x, 0.012, 0.005], 0, () => b.slab(disc(0.0075, 0, 0, 8), 0.002, paint(INK)));
    b.at([0, -0.012, 0.005], 0, () => b.slab(stroke([[-0.025, 0], [0, -0.012], [0.025, 0]], () => 0.004), 0.002, paint(INK)));
  });
}
function cap(b: Builder): void {
  b.sheet((u, v) => { const a = (1 - u) * TAU, r = 0.02 + v * 0.17; return [Math.sin(a) * r, v < 0.7 ? 0.035 - v * v * 0.03 : 0.02 - (v - 0.7) * 0.28 + 0.012 * Math.sin(a * 9), Math.cos(a) * r]; }, 32, 8, 0.006, { color: 0xb8392a, kind: 'cloth', ghost: true });
  b.tube(Array.from({ length: 21 }, (_, k) => [Math.sin((k / 20) * TAU) * 0.125, -0.025, Math.cos((k / 20) * TAU) * 0.125] as P3), 0.008, 5, { color: 0xc9a66a, kind: 'straw', ghost: true }, false);
}
/** What he sits on in the cab. */
function berth(b: Builder): void {
  cushion(b, 0.4, 0.38, 0.12, 0x3f6f66, 0xe2b13c);
}
/** Dough: `k` more or less proud of itself. */
const dough = (k: number) => (b: Builder): void => {
  const look: Look = { color: 0xf1e2bd, kind: 'plain', wear: 0.02, ghost: true };
  if (k === 0) b.clay(fuse(0.06, ellipsoid(0.17, 0.1, 0.17).at(0, 0.03, 0), ellipsoid(0.1, 0.09, 0.1).at(0.07, 0.09, 0.03), ellipsoid(0.08, 0.07, 0.08).at(-0.08, 0.08, 0.05), ellipsoid(0.05, 0.16, 0.045).at(0.15, -0.1, 0.05), ellipsoid(0.045, 0.12, 0.05).at(-0.06, -0.09, 0.16)), look, { cell: 0.03, bump: 0 });
  // It comes over the sill in lobes, and hangs outside.
  else {
    b.clay(fuse(0.05, ellipsoid(0.2, 0.12, 0.23), ellipsoid(0.13, 0.12, 0.12).at(-0.13, 0.05, 0.12), ellipsoid(0.12, 0.13, 0.12).at(-0.12, 0.03, -0.13), ellipsoid(0.1, 0.1, 0.1).at(-0.05, 0.12, 0.0), ellipsoid(0.075, 0.17, 0.07).at(-0.2, -0.13, 0.09), ellipsoid(0.06, 0.12, 0.065).at(-0.2, -0.08, -0.1), ellipsoid(0.05, 0.07, 0.05).at(-0.21, -0.29, 0.1)), look, { cell: 0.028, bump: 0 });
    // His face, for whoever drives behind: the same as on his label.
    b.at([-0.12, 0.06, -0.235], Math.PI, () => {
      for (const x of [-0.052, 0.052]) b.at([x, 0.028, 0], 0, () => b.lathe([[0.03, 0], [0.024, 0.014], [0, 0.021]], 12, { ...paint(INK), ghost: true }), Math.PI / 2);
      b.at([0, -0.03, 0.02], 0, () => b.slab(stroke([[-0.05, 0.012], [0, -0.016], [0.05, 0.012]], () => 0.011), 0.012, { ...paint(INK), ghost: true }));
    });
  }
};

// --- The batch -----------------------------------------------------------------------------------------------------
/** One order: two sticks and a round loaf in a cloth, tied. About its foot, 0.6 m long. */
function loaf(b: Builder): void {
  for (const [y, z, a] of [[0.075, 0.07, 0.06], [0.08, -0.06, -0.05]] as const) b.at([0, y, z], a, () => baguette(b), 0, 0, 1.12);
  b.at([0.02, 0.1, 0.01], 0.4, () => roundLoaf(b, 0.17), 0, 0, 0.95);
  b.sheet((u, v) => { const a = lerp(-0.35, Math.PI + 0.35, v), r = 0.155 + 0.012 * Math.sin(u * 17 + v * 4) + 0.02 * Math.cos(u * TAU); return [(u - 0.5) * 0.24, 0.045 + Math.sin(a) * r * 0.82, Math.cos(a) * r]; }, 12, 14, 0.008, cloth(0xf2e7cd));
  for (const x of [-0.05, 0.05]) b.sheet((u, v) => { const a = lerp(-0.3, Math.PI + 0.3, u), r = 0.17; return [x + (v - 0.5) * 0.022, 0.045 + Math.sin(a) * r * 0.84, Math.cos(a) * r]; }, 14, 1, 0.004, cloth(HUE.red));
}
/** The crate of Fernand, its cloth over the edge. The loaves are set in it one by one. */
function batch(b: Builder): void {
  crate(b, 1.02, 0.68, 0.3, () => {}, 0xb07b46);
  b.sheet((u, v) => { const x = (u - 0.5) * 0.98, k = Math.abs(v - 0.5) * 2, out = k > 0.72 ? (k - 0.72) / 0.28 : 0, z = (v - 0.5) * 2 * 0.33 * (1 + 0.16 * Math.min(1, out * 3)); return [x, out ? 0.31 - out * 0.16 + 0.012 * Math.sin(x * 15) : 0.07 + 0.22 * (k / 0.72) ** 5 + 0.008 * Math.sin(x * 22 + v * 9), z]; }, 20, 22, 0.008, cloth(0xefe2c4));
  b.at([0, 0.16, 0.352], 0, () => { b.slab(rectangle(0.36, 0.17, 0.02), 0.008, paint(CREAM)); b.at([0, -0.045, 0.0085], 0, () => write(b, '042', 0.09, 0xa8392c, 0.11)); });
}

// --- The booth on the salt -------------------------------------------------------------------------------------------
/** Four posts, a hat, three walls of panes, a telephone, and a tyre to put one's feet in. Its open side toward +z. */
function booth(b: Builder): void {
  const red = wood(0xa8432f, 0.45), sill = wood(0x7a4a30, 0.3);
  b.box(1.5, 0.16, 1.5, { color: 0xc9b08a, kind: 'stone', wear: 0.3 }, 0.05);
  for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]] as const) timber(b, [x, 0.12, z], [x * 1.01, 2.42, z * 1.01], 0.1, 0.1, red);
  const wall = (yaw: number, broken: number) => b.at([0, 0, 0], yaw, () => {
    b.at([0, 0.2, -0.6], 0, () => { for (let k = 0; k < 6; k++) b.at([-0.45 + k * 0.18, 0, 0], 0, () => b.box(0.165, 0.72, 0.035, { ...wood(k % 2 ? 0xa03e2b : 0xaf4a34, 0.45), loose: 0.004 }, 0.01)); });
    for (const y of [0.94, 1.6, 2.26]) b.at([0, y, -0.6], 0, () => b.box(1.14, 0.05, 0.06, sill));
    b.at([0, 0.94, -0.6], 0, () => b.box(0.04, 1.34, 0.05, sill));
    for (let j = 0; j < 2; j++) for (const s of [-1, 1]) if (j * 2 + (s > 0 ? 1 : 0) !== broken) b.at([s * 0.29, 1.29 + j * 0.66, -0.6], 0, () => b.slab(rectangle(0.52, 0.6), 0.012, { color: 0xb9c9b6, kind: 'glass', wear: 0.5, ghost: true }));
  });
  wall(0, -1); wall(Math.PI / 2, 2); wall(-Math.PI / 2, -1);
  // Its hat is the one of the garage, smaller: the same hand made both.
  b.at([0, 2.42, 0], 0, () => {
    b.lathe([[0.02, 0.62], [0.3, 0.55], [0.44, 0.3], [0.5, 0.14], [1.02, 0.05], [1.3, 0.12], [1.32, 0.06], [1.0, -0.03], [0.4, 0.04], [0, 0.06]], 30, { color: 0xc99a55, kind: 'straw', wear: 0.3 });
    b.at([0, 0.13, 0], 0, () => b.lathe([[0.5, 0], [0.525, 0.05], [0.49, 0.13], [0.47, 0.13]], 26, cloth(HUE.red)));
  }, 0.05, -0.04);
  b.at([0, 2.3, 0.63], 0, () => { b.slab(rectangle(1.06, 0.2, 0.03), 0.04, wood(0xefe2c4, 0.3)); b.at([0, -0.045, 0.0405], 0, () => write(b, 'ALLO', 0.1, 0x3f6f66, 0.13)); });
  // The set. Its handset is a thing apart.
  b.at([0, 1.34, -0.52], 0, () => {
    b.slab(rectangle(0.3, 0.44, 0.05), 0.15, { ...wood(0x3f6f66, 0.3), bevel: 0.03, soft: true });
    b.at([0, 0.06, 0.15], 0, () => { b.lathe([[0.095, 0], [0.095, 0.02], [0.06, 0.028], [0, 0.03]], 18, metal(0xefe0c0)); for (let k = 0; k < 9; k++) { const a = 0.6 + k * 0.6; b.at([Math.sin(a) * 0.068, 0.022, Math.cos(a) * 0.068], 0, () => b.lathe([[0.014, 0], [0.014, 0.006], [0, 0.006]], 8, { ...paint(INK), fine: true })); } }, Math.PI / 2);
    b.at([0, -0.14, 0.15], 0, () => b.slab(rectangle(0.16, 0.04, 0.01), 0.02, metal(HUE.copper)));
    for (const s of [-1, 1]) b.tube([[0.17, 0.05 * s + 0.0, 0.04], [0.21, 0.05 * s, 0.09], [0.21, 0.05 * s + 0.03, 0.13]], 0.01, 6, metal(HUE.copper));
  });
  // Where he used to sit, the feet in it. It has held no water for eleven years; the ring of salt is still at its height.
  b.at([-1.25, 0.16, 1.5], 0.3, () => { tyre(b, 0.52, 0.34); b.at([0, 0.2, 0], 0, () => b.lathe([[0.33, 0], [0.33, 0.012], [0, 0.02]], 22, { color: 0xeadfcd, kind: 'plain', wear: 0.1, ghost: true })); });
  b.at([-2.15, 0.0, 1.6], 0.5, () => stool(b, 0.44, 0.19, 0xb5452e));
  b.at([-1.02, 0.44, 1.58], 0.2, () => { b.lathe([[0.03, 0], [0.034, 0.02], [0.036, 0.09], [0.03, 0.09], [0.028, 0.02], [0, 0.015]], 12, { color: CREAM, kind: 'terracotta', ghost: true, fine: true }); });
  // The wire goes to the nearest pole by itself.
  b.tube([[-0.55, 2.45, -0.55], [-0.75, 3.0, -0.7], [-0.72, 3.5, -0.72]], 0.02, 6, metal(0x6e4430));
  if (!b.far) chain(b, [0.16, 1.16, -0.44], [0.2, 0.98, -0.42], 0.02, 0x8a8178);
}

// --- The view ----------------------------------------------------------------------------------------------------------
/** A bench for two, a parasol, a telescope that takes coins. All of it looks toward -z. */
function view(b: Builder): void {
  b.at([-1.25, 0, 0.35], Math.PI + 0.08, () => bench(b, 1.7, 0.44, 0.46));
  b.at([-1.62, 0.46, 0.33], 0.1, () => cushion(b, 0.44, 0.38, 0.09, 0xa8392c, 0xe2b13c));
  b.at([-2.2, 2.35, 0.55], 0, () => parasol(b, 1.35, 0xa8392c, 0xf0e2c2, 2.5));
  // A floor of flat stones, or a bench would never stand straight there.
  for (const [x, z, w, d, a] of [[-1.75, 0.35, 1.7, 1.5, 0.04], [-0.35, 0.1, 1.3, 1.9, -0.05], [0.8, 0.0, 1.2, 2.0, 0.06], [1.75, -0.2, 0.9, 1.3, -0.1]] as const) b.at([x, -0.3, z], a, () => b.box(w, 0.3 + b.between(-0.01, 0.015), d, { color: 0xc7a679, kind: 'stone', wear: 0.25 }, 0.05));
  // The post of the telescope, and its box for the coins.
  b.at([0.35, 0, -0.25], 0, () => {
    b.lathe([[0.34, -0.2], [0.34, 0.06], [0.24, 0.12], [0.11, 0.2], [0.09, 0.96], [0.15, 1.02], [0.15, 1.08], [0, 1.08]], 20, metal(0x3f6f66, 0.35));
    b.at([0, 0.62, 0.11], 0, () => { b.box(0.17, 0.22, 0.09, metal(HUE.red, 0.3), 0.02); b.at([0, 0.15, 0.05], 0, () => b.slab(rectangle(0.05, 0.012), 0.006, { ...paint(INK), fine: true })); });
    for (const s of [-1, 1]) b.at([s * 0.18, 1.05, 0], 0, () => b.box(0.035, 0.32, 0.08, metal(0x3f6f66, 0.3), 0.01));
    b.at([0, 1.28, 0], 0, () => {
      b.clay(carve(0.02, fuse(0.05, ellipsoid(0.17, 0.13, 0.24), cylinder(0.085, 0.3, 0.02).at(-0.075, 0, -0.2, 0, Math.PI / 2), cylinder(0.085, 0.3, 0.02).at(0.075, 0, -0.2, 0, Math.PI / 2)), cylinder(0.062, 0.2).at(-0.075, 0, -0.42, 0, Math.PI / 2), cylinder(0.062, 0.2).at(0.075, 0, -0.42, 0, Math.PI / 2)), metal(HUE.red, 0.35), { cell: 0.035, bump: 0 });
      for (const x of [-0.06, 0.06]) b.at([x, 0.01, 0.2], 0, () => b.lathe([[0.03, 0], [0.032, 0.05], [0.042, 0.07], [0.03, 0.075], [0, 0.06]], 14, metal(0xc99a55)), Math.PI / 2);
    });
  });
  b.at([1.35, 0, -0.45], -0.35, () => { timber(b, [0, -0.3, 0], [0.03, 1.5, 0], 0.09); b.at([0.02, 1.3, 0.06], 0, () => { b.slab(rectangle(1.0, 0.44, 0.04), 0.05, wood(0xefe2c4, 0.35)); b.at([0, 0.04, 0.0505], 0, () => write(b, 'LA CITE', 0.11, 0x3f6f66, 0.12)); b.at([0, -0.14, 0.0505], 0, () => write(b, 'LE SOIR', 0.075, 0xa8392c, 0.12)); }); });
  // Two cups left on the bench. One was never drunk.
  for (const [x, z] of [[-0.62, 0.32], [-0.48, 0.42]] as const) b.at([x, 0.47, z], 0, () => b.lathe([[0.028, 0], [0.036, 0.02], [0.04, 0.075], [0.034, 0.075], [0.03, 0.02], [0, 0.018]], 12, { color: CREAM, kind: 'terracotta', ghost: true, fine: true }));
}

// --- Behind the curtain ---------------------------------------------------------------------------------------------
/** The curtain of the bay, in the middle a slit; the crate in front where one puts things down. Its foot at 0, its rail at the top. */
function curtain(b: Builder): void {
  const { w, h } = CURTAIN, low = 0.42;
  timber(b, [-w / 2 - 0.2, h + 0.06, 0], [w / 2 + 0.2, h + 0.06, 0], 0.07, 0.07, wood(0x7a4a30));
  for (const s of [-1, 1]) b.sheet((u, v) => {
    const x = s * (0.02 + u * (w / 2 - 0.02)), folds = Math.sin(u * 31 + s) * (0.05 + 0.05 * v) + 0.03 * Math.sin(u * 73), y = h - v * (h - low) - (v > 0.96 ? 0.03 * Math.abs(Math.sin(u * 16)) : 0);
    return [x, y, folds + 0.05 * v];
  }, 64, 14, 0.02, { color: 0xb5542f, kind: 'cloth', wear: 0.35, ghost: true }, { color: 0x8a4a30, kind: 'cloth', wear: 0.3, ghost: true });
  for (const y of [0.72, 2.6]) for (const s of [-1, 1]) b.sheet((u, v) => { const x = s * (0.03 + u * (w / 2 - 0.04)), at = (h - y) / (h - low); return [x, y + (v - 0.5) * 0.13, Math.sin(u * 31 + s) * (0.05 + 0.05 * at) + 0.03 * Math.sin(u * 73) + 0.05 * at + 0.014]; }, 64, 1, 0.006, cloth(0xefdcae, 0.3));
  for (let k = 0; k < 15; k++) b.at([-w / 2 + 0.12 + (k * (w - 0.24)) / 14, h + 0.05, 0], 0, () => b.lathe([[0.062, -0.012], [0.07, 0], [0.062, 0.012], [0.054, 0], [0.062, -0.012]], 12, { ...metal(HUE.copper), fine: true }), 0, Math.PI / 2);
  // It must stop those who would look behind.
  b.at([0, 0.1, -0.24], 0, () => b.box(w, h, 0.02, { color: 0x2a1c14, kind: 'cloth', wear: 0 }));
}
function counter(b: Builder): void {
  crate(b, 0.7, 0.46, 0.5, () => {}, 0x9a6a42);
  b.at([0, 0.5, 0], 0, () => b.box(0.78, 0.035, 0.52, wood(0xb07b46)));
  b.at([-0.25, 0.54, 0.1], 0.4, () => b.lathe([[0.03, 0], [0.036, 0.02], [0.038, 0.08], [0.032, 0.08], [0.03, 0.02], [0, 0.02]], 12, { color: CREAM, kind: 'terracotta', ghost: true, fine: true }));
}
/** Rubber boots under the hem, one with a patch. They turn away when one looks for too long. */
function boots(b: Builder): void { shoes(b, 0, 0x5a7a4a, 0.11); if (!b.far) b.at([0.12, 0.16, 0.09], 0.2, () => b.slab(disc(0.032, 0, 0, 9), 0.008, cloth(HUE.red))); }
/** An arm of leek, white at the wrist, green further up, in a rolled sleeve. The hand open, palm up, at the origin; it comes out of the curtain along +z. */
function hand(b: Builder): void {
  const white: Look = { color: 0xeff0d4, kind: 'plain', wear: 0.03, ghost: true }, sleeve: Look = { color: 0x3f6f8a, kind: 'cloth', wear: 0.25, ghost: true };
  b.clay(fuse(0.03, capsule([0, 0, -0.08], [0, 0.02, -0.75], 0.052), ellipsoid(0.07, 0.036, 0.075).at(0, 0, 0), ...[-0.048, -0.016, 0.016, 0.048].map((x) => capsule([x, 0.004, 0.05], [x * 1.35, 0.026, 0.135 - Math.abs(x) * 0.5], 0.0155)), capsule([0.055, 0.01, -0.01], [0.105, 0.045, 0.045], 0.018)), white, { cell: 0.018, bump: 0, zones: [{ in: box(0.4, 0.4, 0.6).at(0, 0, -0.78), look: { color: 0x8fb05a, kind: 'plain', wear: 0.03, ghost: true } }] });
  b.at([0, 0.012, -0.42], 0, () => b.clay(carve(0.01, fuse(0.02, torus(0.075, 0.026).at(0, 0, 0, 0, Math.PI / 2), capsule([0, 0, -0.03], [0, 0.01, -0.5], 0.092)), capsule([0, 0, 0.1], [0, 0, -0.1], 0.062)), sleeve, { cell: 0.024, bump: 0 }));
}
const lamp = (b: Builder): void => { lantern(b, 0.3, 1.15, 1, 8); };

// --- In the garage, one morning -----------------------------------------------------------------------------------------
/** Somebody came in the night, in his socks: from the threshold to the right-hand door of the truck, then back, wider apart. In the frame of the house. */
function socks(b: Builder): void {
  const walk = (line: P3[], pace: number, tone: number) => {
    const way = curve(line, 40); let left = 0, side = 1;
    for (let k = 1; k < way.length; k++) {
      const [ax, , az] = way[k - 1], [x, y, z] = way[k], long = Math.hypot(x - ax, z - az); left -= long;
      if (left > 0) continue;
      left = pace; side = -side; const a = Math.atan2(x - ax, z - az);
      b.at([x + Math.cos(a) * 0.075 * side, y, z - Math.sin(a) * 0.075 * side], a + side * 0.12, () => footprint(b, tone), 0, 0, 1.45);
    }
  };
  walk([[1.9, 0.075, 0.5], [1.75, 0.075, -1.2], [1.5, 0.075, -2.5], [1.32, 0.075, -3.35]], 0.3, 0xe8cb9a);
  walk([[1.5, 0.077, -3.2], [2.0, 0.077, -2.0], [2.3, 0.077, -0.7], [2.45, 0.077, 0.5]], 0.46, 0xdcbb88);
}

const both = (draw: Source['draw']) => () => Promise.resolve<Source>({ draw, near: true, far: true }), one = (draw: Source['draw']) => () => Promise.resolve<Source>({ draw, near: true });
export const MODELS: Record<string, () => Promise<Source>> = {
  'stories.first.handset': one(handset), 'stories.first.jar': one(jar), 'stories.first.cap': one(cap), 'stories.first.berth': one(berth), 'stories.first.foam': one(dough(0)), 'stories.first.dough': one(dough(1)),
  'stories.first.loaf': one(loaf), 'stories.first.batch': one(batch), 'stories.first.booth': both(booth), 'stories.first.view': both(view),
  'stories.first.curtain': one(curtain), 'stories.first.counter': one(counter), 'stories.first.boots': one(boots), 'stories.first.hand': one(hand), 'stories.first.lamp': one(lamp), 'stories.first.socks': one(socks),
};
