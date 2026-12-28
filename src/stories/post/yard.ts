import { boulder, tinted } from '../../architecture/clay/masonry';
import { box, cylinder, fuse } from '../../architecture/clay/sdf';
import type { Builder, P3 } from '../../architecture/mesh';
import { crate, parcel } from '../../quarter/fittings';
import { envelope, handcart } from '../../quarter/parts-C';
import { write } from '../../relay/letters';
import { dune, POLE } from './plan';
import { mailbag } from './rooms';
import { IRON, TAU, YELLOW } from './shell';

/** What the wind has left standing before the house, and what it has blown out of it. */
export function yard(b: Builder): void {
  const on = (x: number, z: number, down = 0): P3 => [x, dune(x, z) - down, z];
  // The letter box of the square, up to its slot.
  b.at(on(4.9, 10.2, 0.3), -0.35, () => {
    b.clay(fuse(0.05, box(0.74, 1.35, 0.52, 0.07), cylinder(0.37, 0.52, 0.05).at(0, -0.26, 0).at(0, 1.35, 0, 0, Math.PI / 2), box(0.86, 0.12, 0.64, 0.04).at(0, 1.18, 0)).uneven(0.012, 0.4, 5, 2), { color: YELLOW, kind: 'metal', wear: 0.25 }, { cell: 0.05, error: 0.005, bump: 0.02 });
    b.at([0, 0.96, 0.27], 0, () => { b.box(0.5, 0.13, 0.03, { color: 0x274f7a, kind: 'metal', wear: 0.2, ghost: true }); b.at([0, 0.035, 0.018], 0, () => b.box(0.4, 0.05, 0.012, { color: 0x1a1412, kind: 'plain', ghost: true })); });
    b.at([0, 1.36, 0.27], 0, () => write(b, 'POSTES', 0.12, 0x274f7a, 0.16)); b.at([0.1, 1.02, 0.3], 0.1, () => envelope(b, 0.26), -0.5, 0.2);
  }, -0.12, 0.13);
  // The cart of the last round, and what it was taking.
  b.at(on(-5.3, 11.2, 0.22), 2.3, () => handcart(b, () => { b.at([0, 0, -0.2], 0.1, () => parcel(b, 0.42, 0.3, 0.36)); b.at([0.02, 0, 0.24], 1, () => mailbag(b, 0.6, 1)); }), 0.1, -0.16, 1.35);
  b.at(on(-4.2, 12.3, 0.16), 0.5, () => parcel(b, 0.5, 0.38, 0.42), 0.3, 0.2); b.at(on(-6.8, 10.1, 0.2), 1.1, () => mailbag(b, 0.85, 0), 0.4, 0.5); b.at(on(7.9, 7.4, 0.2), 0.4, () => crate(b, 0.8, 0.56, 0.46, () => { for (let k = 0; k < 6; k++) b.at([b.between(-0.24, 0.24), 0.4, b.between(-0.16, 0.16)], b.random() * 6, () => envelope(b, 0.26), -Math.PI / 2 + b.between(-0.4, 0.4)); }), 0.2, -0.3);
  // Letters, in the order of the wind: more of them close to the house.
  for (let k = 0; k < 34; k++) { const t = b.random() ** 1.4, x = 1.5 + (b.random() - 0.5) * 9 + t * 12, z = 7.2 + t * 13 + b.random() * 1.5; b.at(on(x, z, -0.03), b.random() * TAU, () => envelope(b, b.between(0.24, 0.36), b.pick([0xb8342a, 0x274f7a, 0x6f8f5a, 0xd9a441]), b.pick([0xf0e3c4, 0xe9c9a0, 0xc9dbe4, 0xefc4b4])), -Math.PI / 2 + b.between(-0.55, 0.3)); }
  for (const [x, z, r, s] of [[10.6, 9.4, 0.8, 2], [11.7, 8.7, 0.45, 5], [-12.4, 9.8, 0.7, 7], [-9.6, -11.8, 0.9, 9]] as const) b.at(on(x, z, r * 0.35), s, () => { b.reseed(s); boulder(b, r); });
}
/** One of those that brought the news. Its foot at the origin; the wires hold at ±0.95 and ±0.45 of its arm. */
export function pole(b: Builder): void {
  b.lathe([[0.17, -1.2], [0.16, 0.4], [0.12, POLE], [0.09, POLE + 0.5], [0, POLE + 0.62]], 9, { color: 0x7a5236, kind: 'wood', wear: 0.3 });
  for (const [y, w] of [[POLE, 2.2], [POLE - 0.62, 1.5]] as const) { b.at([0, y, 0.12], 0, () => b.box(w, 0.13, 0.11, { color: tinted(b, 0x6b432b, 0.1), kind: 'wood', wear: 0.3, bevel: 0.02 })); for (const s of [-1, 1]) { b.tube([[s * w * 0.3, y + 0.05, 0.14], [0, y - 0.38, 0.12]], 0.022, 5, IRON); for (const q of [0.43, 0.2]) b.at([s * w * q, y + 0.13, 0.12], 0, () => b.lathe([[0.02, 0], [0.06, 0.03], [0.05, 0.08], [0.065, 0.1], [0.04, 0.17], [0, 0.18]], 9, { color: 0xbfd9cf, kind: 'glass', glow: 0.15 })); } }
  b.at([0, 2.1, 0.15], 0, () => { b.slab([[-0.16, -0.1], [0.16, -0.1], [0.16, 0.1], [-0.16, 0.1]], 0.012, { color: 0xe3ae45, kind: 'metal', wear: 0.3, ghost: true }); b.at([0, -0.05, 0.014], 0, () => write(b, 'PTT', 0.1, 0x274f7a, 0.17)); });
}
