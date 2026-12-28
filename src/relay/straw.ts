import { curve, type Builder, type P3 } from '../architecture/mesh';
import { bucket } from '../quarter/parts-a';

/**
 * The one with the bucket: dry stems that kept the shape of somebody, and their errand. From the tap to the dead tree and back, for eleven years.
 * 1.75 m, looking along +z, no face. Its body, its legs and the arm that carries are three pieces.
 */
const TAU = Math.PI * 2;
export const HIP = 0.62, SHOULDER: P3 = [0.17, 1.28, 0.02], STRAW = [0xa3905c, 0xb5a16a, 0x8d7a4c, 0x9c8a63] as const;
const stem = (b: Builder, path: P3[], r: number, thin = 0.4): void => b.tube(curve(path, 12), (t) => r * (1 - (1 - thin) * t) * (1 + 0.1 * Math.sin(t * 19)), 6, { color: b.pick(STRAW), kind: 'wood', wear: 0.3, ghost: true });

export function body(b: Builder): void {
  // Stems that turn round each other, tight at the waist, open at the shoulders.
  for (let k = 0; k < 11; k++) { const a = (k / 11) * TAU, at = (turn: number, r: number, y: number, z = 0): P3 => [Math.sin(a + turn) * r, y, Math.cos(a + turn) * r * 0.72 + z]; stem(b, [at(0, 0.1, HIP - 0.06), at(0.5, 0.135, 0.8), at(1.1, 0.085, 0.98), at(1.6, 0.15, 1.18, 0.02), at(2.1, 0.13, 1.32, 0.05), at(2.4, 0.045, 1.45, 0.11)], 0.036, 0.5); }
  // String round the waist, and a scarf that was red: somebody tied them.
  for (const y of [0.955, 0.985, 1.01]) b.tube(curve(Array.from({ length: 13 }, (_, k): P3 => [Math.sin((k / 12) * TAU) * 0.118, y + 0.012 * Math.sin(k * 2), Math.cos((k / 12) * TAU) * 0.09]), 26), 0.011, 5, { color: 0xcdb98c, kind: 'straw', ghost: true });
  b.sheet((u, v) => { const a = u * TAU, r = 0.085 + 0.075 * v; return [Math.sin(a) * r * 1.15, 1.44 - 0.13 * v - 0.05 * Math.max(0, Math.cos(a)) * v + 0.014 * Math.sin(a * 5), Math.cos(a) * r + 0.085 - 0.02 * v]; }, 26, 6, 0.014, { color: 0xa35a48, kind: 'cloth', wear: 0.6, ghost: true });
  b.sheet((u, v) => [(0.5 - u) * (0.12 + 0.05 * v) - 0.06 - 0.05 * v, 1.33 - 0.34 * v, -0.075 - 0.05 * v - 0.02 * Math.sin(u * 7 + v * 5)], 6, 9, 0.012, { color: 0x9a5342, kind: 'cloth', wear: 0.7, ghost: true });
  // A seed head bent forward, its hood of dry leaves, two antlers of twigs.
  b.at([0, 1.5, 0.13], 0, () => {
    b.lathe([[0, -0.13], [0.062, -0.1], [0.098, -0.02], [0.1, 0.05], [0.07, 0.125], [0.03, 0.16], [0, 0.165]], 14, { color: 0x9a7f52, kind: 'wood', wear: 0.2, ghost: true });
    for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU; b.tube(curve([[Math.sin(a) * 0.055, -0.11, Math.cos(a) * 0.055], [Math.sin(a) * 0.104, 0.02, Math.cos(a) * 0.104], [Math.sin(a) * 0.05, 0.15, Math.cos(a) * 0.05]], 7), 0.007, 4, { color: 0x7c6540, kind: 'wood', ghost: true }); }
    for (let k = 0; k < 12; k++) b.blade([Math.sin(k * 2.4) * 0.05, 0.12, Math.cos(k * 2.4) * 0.05], k * 2.4, b.between(-0.5, 0.35), b.between(0.17, 0.27), 0.075, 1.1, 0x8a7443, 0xc4ae72, 4);
  }, 0.35);
  for (const s of [-1, 1]) { stem(b, [[s * 0.045, 1.6, 0.1], [s * 0.15, 1.74, 0.05], [s * 0.2, 1.9, 0.08], [s * 0.3, 2.02, 0.05]], 0.017, 0.3); stem(b, [[s * 0.15, 1.74, 0.05], [s * 0.27, 1.79, 0.11], [s * 0.34, 1.88, 0.12]], 0.011, 0.3); stem(b, [[s * 0.2, 1.9, 0.08], [s * 0.15, 2.02, 0.12], [s * 0.17, 2.1, 0.14]], 0.009, 0.3); }
  // The arm that carries nothing: the hand is three twigs.
  stem(b, [[-SHOULDER[0] + 0.04, 1.3, 0.03], [-0.25, 1.1, 0.02], [-0.27, 0.88, 0.1], [-0.24, 0.72, 0.16]], 0.031, 0.5);
  for (const z of [-0.03, 0.01, 0.05]) stem(b, [[-0.24, 0.73, 0.16], [-0.25 + z * 0.4, 0.66, 0.18 + z], [-0.23 + z, 0.6, 0.18 + z * 1.4]], 0.011, 0.4);
  // Leaves that hang from the shoulders like a coat.
  for (let k = 0; k < 30; k++) { const a = b.random() * TAU, y = b.between(0.98, 1.36); b.blade([Math.sin(a) * 0.12, y, Math.cos(a) * 0.09], a, b.between(-1.25, -0.6), b.between(0.2, 0.38), 0.055, 0.5, 0x8d7a48, b.pick([0xc7b47a, 0xb09a5e, 0xa99a6a]), 4); }
}
/** From the hip down, foot of roots. */
export function leg(b: Builder): void {
  stem(b, [[0, 0.04, 0], [0.012, -0.22, 0.03], [-0.008, -0.42, -0.01], [0, -HIP + 0.05, 0]], 0.036, 0.75); stem(b, [[0.03, 0.03, -0.01], [0.03, -0.25, 0.01], [0.012, -0.5, 0]], 0.02, 0.6);
  for (const [x, z] of [[0, 0.15], [0.06, 0.1], [-0.06, 0.1], [0.02, -0.07]] as const) stem(b, [[0, -HIP + 0.09, 0], [x * 0.5, -HIP + 0.035, z * 0.5], [x, -HIP + 0.012, z]], 0.024, 0.4);
}
/** The arm that carries, from the shoulder: the bucket is the only thing on them that is kept clean. */
export function carrying(b: Builder): void {
  stem(b, [[0, 0, 0], [0.07, -0.2, 0.0], [0.09, -0.42, 0.06], [0.08, -0.56, 0.1]], 0.032, 0.6); for (const x of [-0.025, 0, 0.025]) stem(b, [[0.08, -0.55, 0.1], [0.08 + x, -0.61, 0.125], [0.08 + x, -0.625, 0.09]], 0.011, 0.6);
  b.at([0.08, -0.93, 0.1], 0.3, () => bucket(b, 0.125, 0.23, 0x9fb0b2));
}
