import { course, tinted, vigas } from '../../architecture/clay/masonry';
import { archway, box, carve, cylinder, ellipsoid, lathe, prism, rect } from '../../architecture/clay/sdf';
import { curve, type Builder, type Look, type P2, type P3 } from '../../architecture/mesh';
import { basket, bracket, crate, HUE, jug, lantern, parcel, plaque, pot, timber, valve } from '../../quarter/fittings';
import { archStones, bundle, footBath, PAPER, rope, trickle } from '../../quarter/parts-C';
import { drift } from '../../quarter/parts-d';
import { patched } from '../../quarter/parts-e';
import { bag, beam, coat, floorboards, guard, hip, horn, ladder, letterBox, lerp, mast, painted, pigeonholes, pipe, planks, puff, seedling, side, slats, TAU, toward, trough, trunk, windsock } from '../civic';
import type { Own, Typology } from '../design';
import { Front, vine } from '../front';

/** A sealed letter: a plate, the line of its flap cut in it. */
const LETTER = [{ box: [-0.5, -0.33, 0.5, 0.33] as [number, number, number, number], d: (x: number, y: number) => { const plate = Math.max(Math.abs(x) - 0.5, Math.abs(y) - 0.33), fold = Math.abs(y - (0.33 - 0.42 * (1 - Math.abs(x) / 0.5))) - 0.025; return Math.max(plate, -fold); } }];
const WATER_PIPE: Look = { color: HUE.water, kind: 'metal', wear: 0.2 };
const sign = (b: Builder, own: Own, out = 1.2): void => bracket(b, out, () => plaque(b, 0.88, 0.62, own.dress.bright, LETTER));

/** One clock of the field: bent 5 to 15 degrees down the wind (`way`), never twice the same size, and at its own age. */
function clock(b: Builder, own: Own, k: number, tall: number, r: number, way: number): void {
  const h = tall * b.between(0.72, 1.2), size = r * b.between(0.78, 1.22), lean: P2 = [way * h * Math.tan(b.between(0.09, 0.26)), b.between(-0.03, 0.05)], age = own.alive ? [0, 0.5, 0, -1, 0, 0, 1][k % 7] : k % 4 === 1 ? 0.5 : 1;
  puff(b, h, age < 0 ? size * 0.8 : size, age, own.alive ? lean : [lean[0] * 1.5, lean[1]], !own.alive);
}
/** A letter under its parachute, on a thread pulled tight: the wind has it, the post has not let go. */
function flown(b: Builder, from: P3 | null, at: P3, r: number, letter: number, seal: number, way: number, tilt = 0.24): void {
  const roll = -way * tilt; seedling(b, at, 0, r, letter, seal, 0, roll); if (!from) return;
  const q = 0.74 * r, knot: P3 = [at[0] + q * Math.sin(roll), at[1] - q * Math.cos(roll), at[2]]; rope(b, from, knot, 0.025, 0.009, 0xd9c79c);
  for (const p of [knot, from]) b.at(p, 0, () => { b.lathe([[0, -0.03], [0.026, -0.012], [0.026, 0.012], [0, 0.03]], 7, { color: 0xd9c79c, kind: 'straw', ghost: true }); b.tube([[0, 0, 0], [way * 0.05, -0.05, 0.02]], 0.008, 4, { color: 0xd9c79c, kind: 'straw', ghost: true }); });
}
/** A root of the graft, thick, with its groove of sap: it goes in where the letters did, and comes out where they came. */
function invader(b: Builder, line: P3[], thick: number): void {
  const path = curve(line, line.length * 6), swell = (t: number) => thick * (1.15 - 0.95 * t ** 1.6) * (1 + 0.16 * Math.sin(t * 29) + 0.08 * Math.sin(t * 67)) + 0.008; b.tube(path, swell, 9, { color: 0x4e3230, kind: 'wood', wear: 0.12, ghost: true });
  for (let k = 3; k < path.length * 0.85; k += 11) { const part = path.slice(k, k + 7).map(([x, y, z], i): P3 => { const q = swell((k + i) / path.length) * 0.97, a = 0.6 * Math.sin((k + i) * 0.4); return [x + Math.sin(a) * q, y, z + Math.cos(a) * q]; }); if (part.length > 3) b.tube(part, (t) => 0.004 + 0.013 * Math.sin(Math.PI * t), 5, { color: 0xd873e6, kind: 'lamp', glow: 0.5, ghost: true }); }
}
/** Letters that nobody came for, half under the sand. `w`: how wide they lie. */
function spilled(b: Builder, w: number, count: number): void {
  for (let k = 0; k < count; k++) b.at([b.between(-0.5, 0.5) * w, b.between(0.01, 0.09), b.between(-0.16, 0.2)], b.random() * 6, () => b.box(0.24, 0.016, 0.16, { color: tinted(b, k % 3 ? PAPER : 0xdcc08c, 0.08), kind: 'cloth', bevel: 0, ghost: true }), b.between(-0.5, 0.5), b.between(-0.5, 0.5));
}

/** What waits behind a counter: the wall of boxes, a table that never empties, sacks. The floor at y = 0, the counter at z = 0. */
function office(b: Builder, own: Own, w: number, deep: number, h: number): void {
  b.at([0, 0.35, -deep + 0.06], 0, () => pigeonholes(b, w - 0.1, h - 0.6, own.alive ? 0.85 : 0.6, 0.4, { gone: own.alive ? 0 : 0.36, held: own.design.corruption }));
  if (own.alive) { b.lamp([-w * 0.22, h - 0.25, -deep * 0.5], 5, 1.4); b.lamp([w * 0.25, h - 0.3, -deep * 0.55], 4.5, 1); }
  b.at([w * 0.1, 0, -deep * 0.52], 0, () => { b.at([0, 0.72, 0], 0, () => b.box(w * 0.6, 0.07, 0.6, { ...own.wood, bevel: 0.02, soft: true, ghost: true })); for (const s of [-1, 1]) b.at([s * w * 0.25, 0, 0], 0, () => b.box(0.1, 0.72, 0.5, { ...own.wood, ghost: true })); for (let k = 0, n = own.some(7, 2); k < n; k++) b.at([(k / Math.max(1, n - 1) - 0.5) * w * 0.52, 0.79, b.between(-0.14, 0.14)], b.between(-0.5, 0.5), () => bundle(b, b.between(0.2, 0.26), 3 + Math.floor(b.random() * 6))); });
  b.at([-w * 0.36, 0, -deep * 0.62], 0.4, () => bag(b, 0.75, 0xb99a6c, PAPER));
}
/** Six boxes for six lengths of arm. The lowest is full: it is the one of the children. */
function boxes(b: Builder, own: Own, count: number, way: number): void {
  for (let k = 0; k < count; k++) b.at([way * (k - (count - 1) / 2) * 0.42, 0.32 + k * 0.28 + b.between(-0.03, 0.03), 0], b.between(-0.03, 0.03), () => letterBox(b, b.between(0.3, 0.37), painted(own, tinted(b, own.dress.bright, 0.14)), k ? (k === 3 ? 1 : 0) : 4), 0, b.between(-0.04, 0.04));
}
const lampAt = (b: Builder, own: Own, at: P3, out = 0.36): void => b.at(at, 0, () => { timber(b, [0, 0, 0], [0, 0.03, out + 0.05], 0.055, 0.065, { color: HUE.iron, kind: 'metal' }); b.at([0, 0, out], 0, () => lantern(b, 0.12, 0.95, own.alive ? 1 : 0, 5)); });

/** The low hall and the tower: what weighs less than a seed is grown on the roof, taken up the tower and let go. */
function tower(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, s = side(b), front = new Front(b, own), tw = Math.min(3.1, w * 0.32), th = 1.5 + floors * 1.95, hw = w - tw + 0.3, xt = -s * (w / 2 - tw / 2), xh = s * (w / 2 - hw / 2), hf = -0.35, hh = 3.15, dh = 5.2;
  const deskW = Math.min(3.1, hw * 0.46), deskX = xh - s * hw * 0.12, doorX = xh + s * (hw / 2 - 0.95);
  front.hole({ flat: rect(deskW, 1.45, 0, 0.72, 0.14), at: [deskX, 0.92, hf], deep: 0.7, flare: 0.05 }).door({ at: [doorX, 0, hf], frame: true, w: 0.9, ajar: own.alive ? 0.35 : 0.1 });
  front.window({ at: [xt + s * 0.2, th - 1.5, 0], w: 0.62, h: 0.86, top: 'arch', leaves: true, pot: 0.2 });
  front.window({ at: [xh, 1.1, hf - dh], yaw: Math.PI, w: 0.7, h: 0.8, pot: 1 }).window({ at: [xt, 1.6, -3.1], yaw: Math.PI, w: 0.4, h: 0.6, top: 'arch', pot: 2 });
  if (floors > 2) front.window({ at: [xt - s * 0.6, th - 3.4, 0], w: 0.34, h: 0.56, top: 'arch', sill: false });
  front.window({ at: [xt - s * tw / 2, th - 2.6, -1.5], yaw: -s * Math.PI / 2, w: 0.5, h: 0.7, pot: 2 }).window({ at: [xh + s * hw / 2, 1.1, hf - 2.6], yaw: s * Math.PI / 2, w: 0.6, h: 0.8, pot: 2 });
  // A sack goes up by a pulley to a niche of its own: the wind does not take what is heavy, and the stairs were never built.
  const xn = xt - s * tw * 0.1, yn = 2.38; front.hole({ flat: archway(0.78, 0.98), at: [xn, yn, 0.06], deep: 0.5, flare: 0.05, frame: [0.1, 0.05] });
  front.raise([
    { w: tw, h: th, d: 3.1, at: [xt, 0, -1.55], round: 0.3, batter: 0.26 },
    { w: hw, h: hh + 0.35, d: dh, at: [xh, 0, hf - dh / 2], round: 0.4, batter: 0.2, parapet: [0.42, 0.36], worn: 0 },
  ], { more: [box(deskW + 0.7, 0.86, 0.46, 0.1).at(deskX, 0, hf + 0.02)], cut: [box(deskW + 1.3, 2.3, 2.6, 0.2).at(deskX, 0.3, hf - 1.9)], cell: 0.125,
    look: coat(own, toward(own.wall.color, HUE.chalk, 0.62), (x, y) => (x - xt) * s < tw / 2 + 0.05 && y > th - 2.35), chips: 0, scars: own.design.wear > 0.1 ? [{ at: [xt - s * tw * 0.47, 0.92, 0], size: 0.62, tall: 1.1 }] : [] });
  b.at([xn, yn, 0], 0, () => hoist(b, own, s));

  // --- The hall.
  b.at([deskX, 0.3, hf - 0.6], 0, () => office(b, own, deskW + 1.2, 2.55, 2.3));
  timber(b, [deskX - deskW / 2 - 0.4, 2.5, hf + 0.02], [deskX + deskW / 2 + 0.4, 2.53, hf + 0.04], 0.32, 0.24, own.wood);
  b.at([deskX, 0.97, hf + 0.05], 0, () => {
    b.clay(carve(0.05, box(deskW + 0.6, 0.1, 0.74, 0.04).at(0, -0.09, 0), box(0.9, 0.05, 0.3, 0.02).at(-0.4, 0, 0.3)).uneven(0.007, 0.3, 3), own.wood, { cell: 0.05, error: 0.006 });
    own.lived(b, () => { b.at([deskW * 0.3, 0.02, 0], -0.2, () => { parcel(b, 0.4, 0.26, 0.3); b.at([0.02, 0.27, 0], 0.5, () => parcel(b, 0.26, 0.16, 0.2)); }); b.at([-0.05, 0.02, 0.1], 0.3, () => bundle(b, 0.25, 7)); own.extra(b, 0.3, () => b.at([-deskW * 0.36, 0.02, 0], 0, () => jug(b, 0.22, 0x56697f))); },
      () => { b.at([-0.3, 0.0, 0.05], 0, () => { drift(b, deskW * 0.8, 0.15, 0.42); spilled(b, deskW * 0.75, 9); }); b.at([deskW * 0.32, 0.02, 0], 0.3, () => parcel(b, 0.36, 0.24, 0.3)); });
  });
  vigasOver(b, own, [xh, hh - 0.02, hf], hw * 0.8, Math.round(hw / 1.25));
  lampAt(b, own, [doorX - s * 0.72, 2.12, hf + 0.02]);
  b.at([doorX - 0.6, 0, hf + 0.34], 0, () => course(b, 1.2, 0.13, 0.42, { color: HUE.pale, kind: 'stone', wear: 0.15 }, { each: 0.7 }));

  // --- Its roof is a field: the lightest letters are sown there in spring.
  const fx = xh + s * 0.05, fw = hw - 0.95, fd = 2.4;
  b.at([fx, hh, hf - 0.45 - fd / 2], 0, () => {
    b.box(fw, 0.1, fd, { color: own.alive ? 0x6b4430 : 0xa98258, kind: 'sand', ghost: true });
    const n = own.some(8, 4);
    for (let k = 0; k < n; k++) b.apart(() => {
      const x = ((k + 0.5) / n - 0.5) * (fw - 0.2), z = fd / 2 - 0.2 - ((k * 0.618) % 1) * 1.2;
      b.at([x, 0.08, z], 0, () => { clock(b, own, k, own.alive ? 1.0 : 0.7, 0.33, s); if (own.alive) for (let q = 0; q < 6; q++) b.blade([0, 0, 0], q * 1.05 + k, 0.75, 0.36, 0.11, 1.1, 0x4f7038, 0x8aa045, 3); });
    });
  });

  // --- The tower: shutters at its top, whatever the wind.
  b.at([xt, th, -1.55], 0, () => loft(b, own, tw + 0.55, s));
  b.at([xt - s * 0.02, 0, 0.02], 0, () => boxes(b, own, Math.min(6, Math.round((tw - 0.3) / 0.42)), s));
  b.at([xt - s * tw * 0.36, th - 0.75, 0.02], 0, () => sign(b, own));

  lampAt(b, own, [xt + s * tw * 0.36, 2.85, 0.0]);

  // --- What is heavy goes by the tube, and falls on a mattress that has seen others.
  const y0 = Math.min(th - 0.5, 5.2), xe = xh + s * (hw / 2 - 0.28), z0 = -0.75;
  b.at([0, 0, 0], 0, () => pipe(b, [[xt + s * (tw / 2 - 0.3), y0, z0], [xe, y0 - 0.25, z0], [xe, y0 - 0.25, 0.2], [xe, own.alive ? 1.75 : 2.35, 0.2]], 0.21, painted(own), { every: 3.2, mended: own.design.seed % 5 }));
  for (const t of [0.42, 0.8]) { const x = lerp(xt + s * tw / 2, xe, t), y = y0 - 0.25 * t; timber(b, [x, hh + 0.1, z0], [x, y - 0.18, z0], 0.13, 0.15, own.wood); for (const q of [-1, 1]) timber(b, [x, y - 0.4, z0], [x + q * 0.24, y - 0.04, z0], 0.08, 0.1, own.wood); }
  const held = own.design.corruption > 0.15; if (held) {
    // It came over the roof, went in by a joint of the tube, and pushed the bell off at the other end.
    const xj = lerp(xt + s * tw / 2, xe, 0.62), yj = y0 - 0.16; invader(b, [[xj + s * 0.5, hh - 0.3, hf - dh * 0.8], [xj + s * 0.35, hh + 0.75, hf - dh * 0.6], [xj + s * 0.6, hh + 0.55, z0 - 0.9], [xj + s * 0.1, yj - 0.5, z0 - 0.42], [xj - s * 0.3, yj + 0.1, z0 - 0.34], [xj - s * 0.2, yj + 0.36, z0], [xj + s * 0.12, yj + 0.1, z0 + 0.22], [xj + s * 0.3, yj, z0]], 0.17);
    const yb = own.alive ? 1.75 : 2.35; for (const [dx, dz, y1, t] of [[0.05, 0.75, 0.06, 0.12], [-0.7, 0.55, 0.05, 0.085], [0.42, 0.42, 0.3, 0.07]] as const) invader(b, [[xe, yb + 0.5, 0.2], [xe + s * dx * 0.1, yb - 0.1, 0.22], [xe + s * dx * 0.55, yb - 0.55, 0.3 + dz * 0.7], [xe + s * dx * 0.8, 0.62, 0.3 + dz], [xe + s * dx * 1.4, y1, 0.35 + dz * 1.25]], t);
  }
  own.lived(b, () => held ? b.at([xe - s * 0.95, 0.25, 0.95], 0.6, () => horn(b, 0.21, 0.42), 1.75, 0.2) : b.at([xe, 1.78, 0.2], 0, () => horn(b, 0.21, 0.42), Math.PI), () => b.at([xe - s * 0.95, 0.3, 0.8], 0.7, () => horn(b, 0.21, 0.42), 1.9));
  b.at([xe, 0, 0.35], 0.05, () => { crate(b, 0.95, 0.8, 0.34, () => {}, 0x8a5c38); b.clay(ellipsoid(0.5, 0.26, 0.44).at(0, 0.36, 0).uneven(0.05, 0.3, 4), { color: own.dress.cloth[1], kind: 'cloth', wear: 0.2, ghost: true }, { cell: 0.06, error: 0.008, floor: 0.2 }); own.lived(b, () => b.at([0.02, 0.56, 0], 0.4, () => parcel(b, 0.34, 0.22, 0.28), 0.18)); });

  // --- One waits with one's feet in the water.
  const bx = deskX - s * deskW * 0.5;
  pipe(b, [[bx - s * 0.62, hh - 0.35, hf - 0.1], [bx - s * 0.62, hh - 0.35, hf + 0.22], [bx - s * 0.62, 0.62, hf + 0.22], [bx - s * 0.62, 0.62, 0.42]], 0.09, WATER_PIPE);
  b.at([bx - s * 0.62, 1.35, hf + 0.3], 0, () => valve(b, 0.24, 0.22));
  if (own.alive) trickle(b, [bx - s * 0.62, 0.56, 0.44], 0.34, 0.026);
  b.at([deskX - s * 0.1, 0, hf + 0.44], 0, () => { footBath(b, deskW + 0.9, 0.52, 0.32); });
  if (!own.alive) b.at([deskX, 0.2, 0.36], 0, () => drift(b, deskW + 0.7, 0.16, 0.46));

  // --- Eleven years of late mail.
  own.extra(b, 0.2, () => { b.at([doorX - s * 1.0, 0, 0.18], 0.4, () => bag(b, 0.7, 0xc7ae80, PAPER)); b.at([doorX - s * 1.0, 0.62, 0.18], 0.5, () => bundle(b, 0.24, 4)); });
  own.extra(b, 0.45, () => b.at([doorX - s * 1.4, 0, 0.5], 1.9, () => bag(b, 0.5, 0xb99a6c, PAPER)));
  own.extra(b, 0.35, () => b.at([xt - s * (tw / 2 - 0.3), 0, 0.46], 0, () => pot(b, 0.24, 0.42, own.dress.roof, own.alive ? 'agave' : 'none')));
  // One that did not go far.
  own.extra(b, 0.3, () => seedling(b, [deskX - s * 0.6, hh - 0.18, hf + 0.4], 1, 0.22, 0.2, own.dress.door, 0.9, 0.3));
  vine(b, own, [[bx - s * 0.75, 0.2, hf + 0.2], [bx - s * 0.85, 1.4, hf + 0.15], [bx - s * 0.7, 2.6, hf + 0.15], [bx - s * 0.2, 3.1, hf + 0.18], [bx + s * 0.8, 3.3, hf + 0.15]], 0.35, 0.15);
}
/** A beam, a wheel, a rope, and the sack that has not finished arriving. The sill of the niche at the origin. */
function hoist(b: Builder, own: Own, s: number): void {
  const y = 1.42, out = 0.52, cord: Look = { color: 0xc7ad7d, kind: 'straw', ghost: true };
  b.at([0, -0.09, 0.12], 0, () => b.box(1.02, 0.09, 0.44, { ...own.wood, bevel: 0.02, soft: true })); for (const e of [-0.36, 0.36]) beam(b, [e, -0.42, 0.02], [e, -0.1, 0.28], 0.07, 0.08, own.wood);
  timber(b, [0, y, -0.2], [0, y + 0.03, out + 0.18], 0.12, 0.14, own.wood); beam(b, [0, y - 0.32, 0], [0, y - 0.05, 0.36], 0.07, 0.08, own.wood);
  b.at([0, y - 0.13, out], Math.PI / 2, () => b.at([0, 0, 0], 0, () => b.lathe([[0.03, -0.035], [0.12, -0.035], [0.095, 0], [0.12, 0.035], [0.03, 0.035]], 14, { color: HUE.iron, kind: 'metal', wear: 0.3 }), Math.PI / 2)); b.tube([[0, y + 0.02, out], [0, y - 0.13, out]], 0.014, 5, { color: HUE.iron, kind: 'metal', ghost: true });
  if (own.alive) { b.tube([[0, y - 0.13, out + 0.1], [0.01, 0.72, out + 0.06], [0, 0.52, 0.16]], 0.013, 5, cord); b.at([0, 0.0, 0.1], 0.3, () => bag(b, 0.56, 0xc7ae80, PAPER)); }
  else { b.tube([[0, y - 0.13, out + 0.1], [0.02, 0.4, out + 0.11], [-0.01, -0.4, out + 0.1]], 0.013, 5, cord); b.at([0, 0, 0.08], 0, () => { drift(b, 0.55, 0.14, 0.26); spilled(b, 0.4, 3); }); }
  // The other end is tied to a cleat, low enough for a small arm.
  b.tube(curve([[0, y - 0.13, out - 0.1], [s * 0.42, 0.45, 0.28], [s * 0.74, -0.28, 0.1]], 10), 0.013, 5, cord); b.at([s * 0.74, -0.31, 0.06], 0, () => { b.box(0.05, 0.06, 0.12, { color: HUE.iron, kind: 'metal', ghost: true }); b.tube([[-0.1, 0.03, 0.05], [0.1, 0.03, 0.05]], 0.018, 6, { color: HUE.iron, kind: 'metal', ghost: true }); });
}
const vigasOver = (b: Builder, own: Own, at: P3, w: number, count: number): void => b.at(at, 0, () => vigas(b, w, count, 0.34, 0.08, own.wood));

/** Four shutters hung by their tops, trays of seed outside where the wind comes by, a roof of tiles, and a sock on a pole. `size`: m, its floor. */
function loft(b: Builder, own: Own, size: number, s: number): void {
  const half = size / 2 - 0.14, high = 1.6, wood = own.wood, { alive } = own;
  for (let turn = 0; turn < 4; turn++) b.at([0, 0, 0], (turn * Math.PI) / 2, () => { for (const x of [-half * 0.8, half * 0.8]) beam(b, [x, -0.66, size / 2 - 0.34], [x, -0.12, size / 2 + 0.02], 0.15, 0.17, wood); });
  b.at([0, -0.06, 0], 0, () => b.box(size + 0.1, 0.13, size + 0.1, { ...wood, bevel: 0.03, soft: true }));
  for (const x of [-half, half]) for (const z of [-half, half]) beam(b, [x, 0.05, z], [x, high, z], 0.17, 0.17, wood);
  for (const q of [-1, 1]) { beam(b, [-half - 0.15, high, q * half], [half + 0.15, high, q * half], 0.15, 0.17, wood); beam(b, [q * half, high + 0.02, -half - 0.15], [q * half, high + 0.02, half + 0.15], 0.15, 0.17, wood); }
  for (let turn = 0; turn < 4; turn++) b.at([0, 0, 0], (turn * Math.PI) / 2, () => b.apart(() => {
    beam(b, [-half, 0.42, half], [half, 0.44, half], 0.07, 0.1, wood);
    for (const q of [-1, 1]) {
      // One hangs by a single hinge when nobody is there to hold it open.
      const open = alive ? b.between(1.0, 1.4) : b.random() < 0.5 ? 0.06 : 0.35, off = !alive && turn === 0 && q > 0; if (!alive && ((turn === 0 && q < 0) || (turn === 1 && q > 0))) continue;
      b.at([q * half * 0.5, high - 0.06, half + 0.1], 0, () => slats(b, half * 0.94, 1.06, { color: own.dress.door, kind: 'wood', wear: 0.25 }), -open, off ? 0.3 : 0);
      if (alive) beam(b, [q * half * 0.5 + 0.26, 0.48, half + 0.02], [q * half * 0.5 + 0.26, high - 0.06 - Math.cos(open) * 0.94, half + 0.1 + Math.sin(open) * 0.94], 0.035, 0.035, wood);
    }
    if (turn === 2) return;
    b.at([0, 0.1, half + 0.27], 0, () => { trough(b, half * 1.8, 0.3, 0.24, wood); for (let k = 0, n = turn % 2 ? own.some(2, 1) : own.some(4, 2); k < n; k++) b.at([((k + 0.5) / n - 0.5) * half * 1.55, 0.14, 0], 0, () => clock(b, own, k + turn * 3, 0.6, 0.3, turn === 0 ? s : turn === 1 ? 0.2 : 0.2)); });
  }));
  if (alive) b.lamp([0, 0.9, 0], 5, 1.1);
  b.at([0, high + 0.12, 0], 0, () => hip(b, size + 0.65, size + 0.65, size * 0.46, own.dress.roof === HUE.copper ? HUE.tile : own.dress.roof, { tile: 0.4, step: 0.52 }));
  b.at([0, high + size * 0.42, 0], 0, () => { mast(b, 2.2, 0.055, wood); b.at([0.05, 1.86, 0], s > 0 ? 0.1 : Math.PI - 0.1, () => windsock(b, 1.5, 0.27, own.dress.cloth, alive ? 1 : 0.05)); });
  // The boom of departures: they pull on their threads.
  own.lived(b, () => own.extra(b, 0.25, () => {
    const tip: P3 = [s * (half + 1.1), 0.95, half + 0.7];
    beam(b, [s * half * 0.6, 0.55, half * 0.6], tip, 0.08, 0.09, wood);
([[0.55, 0.75, 1.15, 0.1, 0.4], [1, 1.2, 0.3, 0.3, 0.46], [1, 1.75, 1.5, 0.0, 0.36]] as const).forEach(([t, dx, dy, dz, r], k) => { const from: P3 = [lerp(s * half * 0.6, tip[0], t), lerp(0.55, tip[1], t) + 0.05, lerp(half * 0.6, tip[2], t)]; flown(b, from, [from[0] + s * dx, from[1] + dy, from[2] + dz], r, 0.32, k % 2 ? own.dress.door : own.dress.bright, s); });
  }));
}

/** A cabin of boards on one leg of clay. The clerk went up for a week; his roots have found the ground since. */
function perch(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, { alive, dress, wood } = own, s = side(b), high = 2.1 + floors * 1.35, xp = -s * w * 0.2, zp = -1.75, cw = 3.1, cd = 2.7, ch = 2.05, front = new Front(b, own);
  const neck = high * 0.66, r = (y: number) => 0.62 + 0.62 * Math.exp(-y / 0.8) + 0.5 * Math.max(0, (y - neck) / (high - neck)) ** 1.6;
  const lean = (y: number): number => 0.16 * s * Math.sin((y / high) * 2.4);
  // The leg, and the wall of the yard behind it: a curved arm which gives its back to the wind.
  const leg = lathe({ box: [-1.4, -0.3, 1.4, high], d: (x, y) => Math.max((x - r(Math.max(0, y))) * 0.82, y - high, -0.3 - y) });
  front.hole({ flat: archway(0.95, 1.35), at: [s * w * 0.32, 0.75, -3.35], deep: 0.5, flare: 0.06, frame: [0.12, 0.05] });
  front.raise([
    { w: w - 0.5, h: 1.75, d: 0.62, at: [0, 0, -4.1], round: 0.3, batter: 0.12 },
    { w: w * 0.36, h: 2.55, d: 1.7, at: [s * w * 0.3, 0, -4.2], round: 0.42, batter: 0.16 },
  ], { more: [leg.at(xp + lean(high * 0.5), 0, zp), box(w * 0.4, 0.5, 0.62, 0.12).at(s * w * 0.28, 0, -3.1), cylinder(1.42, 0.42, 0.12).at(xp, 0, zp)], soft: 0.16 });
  b.at([s * w * 0.32, 0.75, -3.75], 0, () => pigeonholes(b, 1.1, 1.3, alive ? 0.9 : 0.6, 0.3, { gone: alive ? 0 : 0.4, held: own.design.corruption }));

  b.at([xp + lean(high * 0.5), high, zp], 0, () => {
    // Its floor, on arms that come out of the leg.
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + 0.39, x = Math.sin(a), z = Math.cos(a); timber(b, [x * 0.62, -1.25 - 0.12 * (k % 2), z * 0.62], [x * 1.75, -0.2, z * 1.5], 0.13, 0.17, wood); }
    for (const z of [-1.2, 0, 1.2]) timber(b, [-cw / 2 - 0.5, -0.16, z], [cw / 2 + 0.5, -0.16, z], 0.15, 0.19, wood);
    b.at([0, 0.03, 0.05], 0, () => floorboards(b, cw + 0.9, cd + 1.0, wood));
    cabin(b, own, cw, cd, ch, s);
    const x1 = cw / 2 + 0.36, z1 = cd / 2 + 0.44;
    guard(b, s > 0 ? [[x1, 0, 0.55], [x1, 0, z1], [-x1, 0, z1], [-x1, 0, -z1]] : [[-x1, 0, 0.55], [-x1, 0, z1], [x1, 0, z1], [x1, 0, -z1]], 0.72, wood);
  });
  const xc = xp + lean(high * 0.5);

  // --- The jetty: where the wind takes the mail.
  const x0 = xc + s * (cw / 2 + 0.4), long = w / 2 - Math.abs(x0) * Math.sign(x0 * s) - 0.1 + 0.5, x2 = x0 + s * long, zj = zp - 0.1;
  b.at([(x0 + x2) / 2, high + 0.04, zj], 0, () => { for (const z of [-0.42, 0.42]) timber(b, [-s * (long / 2 + 0.3), -0.14, z], [s * (long / 2 + 0.12), -0.12, z], 0.12, 0.17, wood); floorboards(b, long, 1.15, wood); guard(b, [[-long / 2, 0, -0.52], [long / 2, 0, -0.52]], 0.72, wood); });
  trunk(b, [x2 - s * 0.55, -0.1, zj - 0.2], [x2 - s * 0.5, high - 0.12, zj], 0.17, wood, 0.42);
  // Frames of seed, side by side over the edge; the first is ready to go.
  own.lived(b, () => {
    for (let k = 0, n = own.some(4, 2); k < n; k++) b.apart(() => { const x = lerp(x0 + s * 0.35, x2 - s * 0.35, n === 1 ? 0.5 : k / (n - 1)); b.at([x, high + 0.05, zj + 0.36], b.between(-0.08, 0.08), () => { trough(b, 0.6, 0.3, 0.26, wood); [-0.16, 0.15].forEach((q, j) => b.at([q, 0.16, 0], 0, () => clock(b, own, k * 2 + j, 0.75, 0.33, s))); }); });
    own.extra(b, 0.2, () => { const post: P3 = [x2 - s * 0.05, high + 0.8, zj - 0.52]; ([[0.85, 0.8, 0.15, 0.4], [1.35, 1.75, 0.0, 0.48], [2.15, 1.05, 0.5, 0.36]] as const).forEach(([dx, dy, dz, size], k) => flown(b, [post[0], post[1] + k * 0.035 - 0.05, post[2]], [post[0] + s * dx, post[1] + dy, post[2] + dz], size, 0.32, k % 2 ? dress.door : dress.bright, s)); flown(b, null, [post[0] + s * 2.7, post[1] + 2.5, post[2]], 0.34, 0.32, dress.door, s, 0.34); });
  }, () => b.at([x2 - s * 0.6, high + 0.05, zj + 0.36], 0.1, () => { trough(b, 0.6, 0.3, 0.26, wood); b.at([0.1, 0.16, 0], 0, () => clock(b, own, 2, 0.7, 0.3, s)); }));

  // --- What comes down: a tube to speak in, a basket on its rope, and him.
  const paint = painted(own), tube: P3[] = curve([[xc + s * 0.95, high - 0.05, zp + 1.0], [xc + s * 1.0, high - 1.0, zp + 1.05], [xc + s * 0.55, high * 0.55, zp + 1.05], [xc + s * 1.05, 2.0, zp + 0.95], [xc + s * 1.35, 1.5, zp + 1.05], [xc + s * 1.62, 1.38, zp + 1.35]], 26);
  b.tube(tube, 0.13, 12, paint);
  for (const k of [3, 11, 19]) b.at(tube[k], 0, () => { b.lathe([[0.12, -0.05], [0.175, -0.05], [0.175, 0.05], [0.12, 0.05]], 14, paint); timber(b, [0, 0, 0], [(xc - tube[k][0]) * 0.6, -0.05, (zp - tube[k][2]) * 0.6], 0.06, 0.07, wood); });
  if (own.design.corruption > 0.15) {
    invader(b, [[xc + s * 2.1, -0.1, zp - 0.8], [xc + s * 1.5, 1.2, zp + 0.1], [xc + s * 1.25, high * 0.5, zp + 0.7], [xc + s * 0.75, high * 0.7, zp + 1.3], [xc + s * 0.7, high * 0.8, zp + 0.95], tube[6]], 0.14);
    const [tx, ty, tz] = tube[25]; for (const [dx, dz, t] of [[0.2, 0.5, 0.1], [-0.35, 0.75, 0.07], [0.6, 0.2, 0.06]] as const) invader(b, [tube[23], [tx, ty, tz + 0.1], [tx + s * dx * 0.7, ty - 0.35, tz + dz * 0.7], [tx + s * dx * 1.2, 0.3, tz + dz], [tx + s * dx * 1.9, 0.02, tz + dz * 1.4]], t);
    b.at([tx + s * 0.75, 0.16, tz + 0.75], 0.5, () => horn(b, 0.13, 0.36), 1.75);
  } else b.at(tube[25], 0, () => horn(b, 0.13, 0.36), Math.PI / 2 - 0.25);
  const xb = lerp(x0, x2, 0.45);
  timber(b, [xb, high - 0.02, zj + 0.4], [xb, high + 0.0, zj + 1.15], 0.1, 0.12, wood);
  const hang = alive ? 1.35 : 0.36; b.tube([[xb, high - 0.02, zj + 1.05], [xb + 0.02, hang + 0.62, zj + 1.05]], 0.016, 5, { color: 0xc7ad7d, kind: 'straw', ghost: true });
  b.at([xb + 0.02, hang, zj + 1.05], 0.3, () => { basket(b, 0.32, 0.3, () => { parcel(b, 0.24, 0.16, 0.2); b.at([0.1, 0.02, 0.14], 0.8, () => bundle(b, 0.2, 5)); }); for (const q of [0, 2.1, 4.2]) b.tube([[Math.sin(q) * 0.32, 0.3, Math.cos(q) * 0.32], [0, 0.64, 0]], 0.01, 4, { color: 0xc7ad7d, kind: 'straw', ghost: true }); });
  // Five roots, thick as an arm, out of the floor, round the ladder nobody uses.
  const root: Look = { color: alive ? 0xd9b98a : 0xa58c6c, kind: 'wood', wear: 0.05 }, y1 = high - 0.25;
  ladder(b, [xc - s * 1.15, 0.0, zp + 1.75], [xc - s * 0.95, high - 0.05, zp + 1.3], 0.5, wood);
  const skin = (y: number, a: number, out: number): P3 => { const q = r(Math.max(0, y)) + out; return [xc + lerp(0, 0, y) + Math.sin(a) * q, y, zp + Math.cos(a) * q]; };
  [-0.75, -0.3, 0.12, -1.25].forEach((a0, k) => {
    const turn = (y: number) => s * (a0 + 0.32 * Math.sin(y * 1.3 + k * 1.9) + 0.13 * Math.sin(y * 3.1 + k)), line = Array.from({ length: 12 }, (_, i) => { const y = lerp(high + 0.05, 0.62, i / 11); return skin(y, turn(y), 0.05); }), thick = 0.085 + 0.025 * ((k + 1) % 2), foot = turn(0.6);
    b.tube(line, (t) => thick * (1 - 0.2 * t) * (1 + 0.16 * Math.sin(t * 31 + k)), 8, root);
    for (const [q, n] of [[-0.24, 0], [0.05, 1], [0.3, 2]]) if (n < 2 || k % 2 === 0) { const a = foot + q, end = 1.75 + 0.2 * ((k + n) % 3), at = (far: number, y: number, da = 0): P3 => [xc + Math.sin(a + da) * far, y, zp + Math.cos(a + da) * far]; b.tube(curve([skin(0.75, foot, 0.05), at(1.24, 0.5), at(1.48, 0.36, q * 0.2), at(end, -0.06, q * 0.5)], 11), (t) => thick * (0.72 - 0.42 * t), 7, root); }
  });

  // --- At the foot: boxes, a seat, what has not left.
  b.at([xc, 0.42, zp], 0, () => { for (let k = 0; k < 3; k++) b.at([s * Math.sin(0.62 + k * 0.4) * 1.12, 0.03 + k * 0.17, Math.cos(0.62 + k * 0.4) * 1.12], s * (0.62 + k * 0.4), () => letterBox(b, 0.34, painted(own, tinted(b, dress.bright, 0.14)), k === 1 ? 3 : 0)); });
  b.at([s * w * 0.28, 0.5, -2.95], 0.1, () => { b.at([s * 0.4, 0, 0], 0.2, () => bag(b, 0.62, 0xc7ae80, PAPER)); own.extra(b, 0.3, () => b.at([-s * 0.25, 0, 0.02], 0.3, () => parcel(b, 0.44, 0.28, 0.32))); });
  b.at([s * (w / 2 - 0.55), 0, -1.9], 0, () => bag(b, 0.85, 0xb99a6c, PAPER)); own.extra(b, 0.4, () => b.at([s * (w / 2 - 1.15), 0, -1.7], 0, () => bag(b, 0.66, 0xc7ae80, PAPER)));
  own.extra(b, 0.35, () => b.at([-s * (w / 2 - 0.45), 0, -3.2], 0, () => pot(b, 0.26, 0.46, dress.roof, alive ? 'agave' : 'none')));
  if (!alive) b.at([s * w * 0.25, 0, -2.3], 0, () => drift(b, w * 0.5, 0.35, 1.2));
  // A cloth between the post, the leg and the wall: one waits a long time under a clerk who does not come down.
  own.lived(b, () => own.extra(b, 0.3, () => patched(b, [[xc + s * 0.95, 2.95, zp - 0.75], [x2 - s * 0.6, 3.15, zj - 0.35], [x2 - s * 0.5, 2.55, zj + 1.7], [xc + s * 1.0, 2.75, zp + 0.85]], [dress.cloth[0], dress.cloth[1], dress.cloth[0]], 0.32, { patches: 2, ropes: 0.2 })));
  b.at([s * w * 0.13, 1.95, -3.32], 0, () => lampAt(b, own, [0, 0, 0], 0.3));
  b.at([s * (w / 2 - 0.62), 0, zj + 1.62], 0, () => b.tube([[0, 0, 0], [s * 0.03, 1.3, 0], [s * 0.1, 2.66, 0.05]], 0.05, 7, wood));
  vine(b, own, [[s * w * 0.12, 0.2, -3.7], [s * w * 0.13, 1.2, -3.6], [s * w * 0.18, 2.1, -3.4], [s * w * 0.3, 2.6, -3.3], [s * w * 0.42, 2.5, -3.3]], 0.35, 0.25);
}
/** Four walls of boards painted red, a counter over the void, a roof that has slipped over one eye. */
function cabin(b: Builder, own: Own, w: number, d: number, h: number, s: number): void {
  const { alive, dress, wood } = own, paint: Look = { color: dress.bright, kind: 'wood', wear: (alive ? 0.02 : 0.45) + own.design.wear * 0.2 }, zf = d / 2;
  for (const x of [-1, 1]) for (const z of [-1, 1]) beam(b, [x * (w / 2 - 0.02), 0, z * (d / 2 - 0.02)], [x * (w / 2 - 0.02), h, z * (d / 2 - 0.02)], 0.17, 0.17, wood);
  b.at([0, 0, zf], 0, () => planks(b, w - 0.12, h, paint, [{ x: -s * 0.25, y: 0.85, w: 1.75, h: 0.95 }]));
  b.at([0, 0, -zf], Math.PI, () => planks(b, w - 0.12, h, paint));
  b.at([s * w / 2, 0, 0], s * Math.PI / 2, () => planks(b, d - 0.12, h, paint, [{ x: s * 0.1, y: -0.1, w: 0.9, h: 2.0 }]));
  b.at([-s * w / 2, 0, 0], -s * Math.PI / 2, () => planks(b, d - 0.12, h, paint, [{ x: 0, y: 0.9, w: 0.75, h: 0.75 }]));
  for (const y of [0.42, h - 0.1]) { beam(b, [-w / 2, y, zf + 0.05], [w / 2, y + 0.01, zf + 0.05], 0.06, 0.12, wood); beam(b, [-s * (w / 2 + 0.05), y, -zf], [-s * (w / 2 + 0.05), y, zf], 0.06, 0.12, wood); }
  b.at([-s * 0.25, 0.86, zf], 0, () => {
    b.at([0, 0, 0.12], 0, () => b.box(2.0, 0.07, 0.5, { ...wood, bevel: 0.02, soft: true }));
    for (const q of [-1, 1]) beam(b, [q * 0.8, -0.36, 0.05], [q * 0.8, -0.02, 0.3], 0.07, 0.08, wood);
    // The leaf of the counter, held up by a stick, makes its shade.
    own.lived(b, () => { b.at([0, 1.0, 0.05], 0, () => planksHung(b, 1.8, 0.85, paint), -1.15); beam(b, [0.72, 0.07, 0.3], [0.72, 0.68, 0.72], 0.04, 0.04, wood); b.at([-0.5, 0.075, 0.12], 0.2, () => bundle(b, 0.24, 9)); b.at([0.45, 0.075, 0.14], -0.3, () => jug(b, 0.2, 0x56697f)); }, () => { b.at([-0.62, 1.0, 0.08], 0, () => planksHung(b, 0.62, 0.85, paint), -0.05, 0.16); b.at([0.1, 0.07, 0.1], 0, () => { drift(b, 1.4, 0.12, 0.36); spilled(b, 1.2, 8); }); });
  });
  b.at([-s * 0.25, 0.7, -zf + 0.12], 0, () => pigeonholes(b, w - 0.5, 1.2, alive ? 0.9 : 0.6, 0.3, { gone: alive ? 0 : 0.4, held: own.design.corruption }));
  if (alive) b.lamp([0, h - 0.35, 0.1], 5, 1.5);
  b.at([0, h, 0], 0.03 * s, () => {
    for (const z of [-1, 1]) beam(b, [-w / 2 - 0.3, 0.05, z * d * 0.5], [w / 2 + 0.3, 0.05, z * d * 0.5], 0.13, 0.15, wood);
    b.at([0, 0.14, 0], 0, () => hip(b, w + 0.95, d + 0.95, 1.35, dress.roof === HUE.copper ? HUE.tile : dress.roof));
    // A stove, since the nights are cold up there.
    b.tube([[s * 0.75, 0.6, -0.4], [s * 0.77, 1.75, -0.42], [s * 0.72, 2.0, -0.4]], 0.09, 10, { color: HUE.iron, kind: 'metal', wear: 0.3 }); b.at([s * 0.72, 2.08, -0.4], 0.2, () => b.lathe([[0.2, -0.02], [0.05, 0.12], [0, 0.13]], 10, { color: HUE.iron, kind: 'metal' }), 0.1);
    b.at([-s * 0.32, 1.38, 0], 0, () => { mast(b, 1.9, 0.05, wood); b.at([0.03, 1.62, 0], s > 0 ? 0.1 : Math.PI - 0.1, () => windsock(b, 1.35, 0.24, dress.cloth, alive ? 1 : 0.05)); });
  });
  b.at([-s * (w / 2 - 0.35), 1.7, zf + 0.04], 0, () => sign(b, own, 0.95));
  b.at([s * (w / 2 - 0.25), 1.65, zf], 0, () => lampAt(b, own, [0, 0, 0]));
}
const planksHung = (b: Builder, w: number, h: number, look: Look): void => b.at([0, -h, 0], 0, () => { planks(b, w, h, look, [], { each: 0.3, thick: 0.04 }); for (const y of [0.15, h - 0.15]) b.at([0, y, 0.03], 0, () => b.box(w - 0.1, 0.07, 0.04, { ...look, bevel: 0.006 })); });

/** A long low vault and its organ of tubes: one for each quarter, blown by hand. */
function organ(b: Builder, own: Own): void {
  const { width: w, floors } = own.design, { alive, dress, wood } = own, s = side(b), front = new Front(b, own), hw = w - 1.5, xh = -s * 0.75, d = 4.4, spring = 1.75, zc = -d / 2 - 0.25, rise = 1.35, held = own.design.corruption > 0.15;
  // The hall was made longer twice, each time with less clay: its back goes down in two steps, from the great tube to the small ones.
  const cuts: [number, number, number][] = [[0.5, 0.14, 1.65], [0.14, -0.2, 1.35], [-0.2, -0.5, 1.05]], ridge = (x: number): number => { const t = ((x - xh) * s) / hw; return t > 0.14 ? 1.65 : t > -0.2 ? 1.35 : 1.05; };
  const vaults = cuts.map(([t0, t1, up]) => { const mid = ((t0 + t1) / 2) * hw * s, half = ((t0 - t1) / 2) * hw; return prism({ box: [-d / 2, 0, d / 2, spring + up], d: (x, y) => (y < spring ? Math.max(Math.abs(x) - d / 2 - 0.1 * (1 - y / spring), -y) : (Math.hypot(x / (d / 2), (y - spring) / up) - 1) * up * 0.9) }, -half, half, 0.12).at(xh + mid, 0, zc, Math.PI / 2); });
  const cx = xh - s * hw * 0.2, cw = Math.min(2.6, hw * 0.32), dx = xh + s * hw * 0.34, zf = zc + d / 2;
  front.hole({ flat: archway(cw, 1.5, 0, 0, 0.75), at: [cx, 0.85, zf - 0.1], deep: 1.1, frame: [0.2, 0.08] }).door({ at: [dx, 0, zf - 0.02], w: 0.9, frame: true, ajar: alive ? 0.3 : 0.1, deep: 0.5 });
  front.window({ at: [xh - s * hw * 0.42, 1.0, zf - 0.04], w: 0.5, h: 0.75, top: 'arch', deep: 0.45 }).window({ at: [xh - s * hw / 2, 1.0, zc], yaw: -s * Math.PI / 2, w: 0.6, h: 0.8, top: 'arch' });
  front.window({ at: [xh + s * hw * 0.3, 0.95, zc - d / 2 + 0.02], yaw: Math.PI, w: 0.7, h: 0.8, top: 'arch', pot: 1, deep: 0.45 }).window({ at: [xh - s * hw * 0.28, 1.1, zc - d / 2 + 0.02], yaw: Math.PI, w: 0.42, h: 0.6, top: 'arch', deep: 0.45 });
  b.at([xh - s * hw * 0.02, 0, zc - d / 2 - 0.5], 0.3, () => { bag(b, 0.8, 0xb99a6c, PAPER); b.at([-0.7, 0, 0.15], 0, () => bag(b, 0.6, 0xc7ae80, PAPER)); });
  front.raise([{ w: hw - 0.3, h: spring, d: d - 0.1, at: [xh, 0, zc], round: 0.3, batter: 0.14 }], {
    // A skirt of clay where each tube comes out.
    more: [...vaults, ...pipes(own, xh, hw, zc, s).map(({ x, z, r, foot }) => cylinder(r + 0.16, 0.7, 0.12).at(x, foot - 0.35, z))],
    look: coat(own, toward(dress.roof, own.wall.color, 0.25), (_, y) => y > spring + 0.62), chips: 2,
    cut: [box(cw + 1.0, 1.9, 2.4, 0.2).at(cx, 0.35, zf - 1.85)], soft: 0.1,
  });
  b.at([cx, 0.35, zf - 0.75], 0, () => office(b, own, cw + 0.9, 2.2, 2.0));
  b.at([cx, 0.88, zf], 0, () => { b.clay(box(cw + 0.5, 0.1, 0.72, 0.04).at(0, -0.09, 0).uneven(0.007, 0.3, 3), wood, { cell: 0.06, error: 0.008 }); own.lived(b, () => { b.at([cw * 0.28, 0.02, 0], -0.2, () => parcel(b, 0.38, 0.25, 0.28)); b.at([-0.2, 0.02, 0.1], 0.3, () => bundle(b, 0.25, 6)); }, () => { drift(b, cw * 0.85, 0.15, 0.42); spilled(b, cw * 0.8, 9); }); });
  b.at([dx, 0, zf + 0.12], 0, () => perronOf(b));
  // Arches of terracotta carry it: one at each end, one where the first lengthening began.
  for (const [t, up] of [[-0.47, 1.05], [0.17, 1.65], [0.47, 1.65]]) b.at([xh + s * hw * t, spring - 0.32, zc], Math.PI / 2, () => archStones(b, d + 0.06, up + 0.36, up + 0.3, { tall: 0.17, deep: 0.17, out: 0.17, each: 0.62, look: { color: own.foot.color, kind: 'terracotta', wear: 0.1 } }));
  b.at([dx - s * 0.98, 2.3, zf - 0.12], 0, () => sign(b, own, 1.0)); b.at([dx + s * 0.75, 2.05, zf], 0, () => lampAt(b, own, [0, 0, -0.06]));

  // --- The tubes. Each has its own mouth, and its own quarter.
  const list = pipes(own, xh, hw, zc, s), red = painted(own);
  const yr = spring + 2.55, zr = zc - 0.42, rail: Look = { color: HUE.iron, kind: 'metal', wear: 0.25 };
  for (const [k, { x, z, r, foot, top, yaw, out, tilt }] of list.entries()) b.apart(() => {
    const look: Look = k === 2 ? painted(own, dress.door) : { ...red, color: tinted(b, dress.bright, 0.14) }, ax = Math.sin(yaw), az = Math.cos(yaw), wob = b.between(-0.06, 0.06), bend = Math.max(0.42, r * 2.3), up = top - bend;
    const axis = (y: number): number => { const t = (y - foot) / (up - foot); return x + tilt * (y - foot) + wob * 4 * t * (1 - t); }, xm = axis(up);
    b.tube(curve([[x, foot, z], [axis(lerp(foot, up, 0.33)), lerp(foot, up, 0.33), z], [axis(lerp(foot, up, 0.67)), lerp(foot, up, 0.67), z], [xm, up, z], ...[0.35, 0.7, 1].map((t) => [xm + ax * bend * (1 - Math.cos(t * Math.PI / 2)), up + bend * Math.sin(t * Math.PI / 2), z + az * bend * (1 - Math.cos(t * Math.PI / 2))] as P3), [xm + ax * (bend + out), top + 0.02, z + az * (bend + out)]], 26), r, 14, look);
    for (let y = foot + 0.42; y < up; y += b.between(1.0, 1.35)) if (Math.abs(y - yr) > 0.3) b.at([axis(y), y, z], 0, () => b.lathe([[r - 0.02, -0.05], [r + 0.055, -0.05], [r + 0.055, 0.05], [r - 0.02, 0.05]], 14, look), 0, -tilt);
    // Its collar on the rail: a band of iron, two ears, two bolts.
    if (up > yr) { const xc = axis(yr); b.at([xc, yr, z], 0, () => b.lathe([[r - 0.02, -0.09], [r + 0.035, -0.09], [r + 0.045, 0], [r + 0.035, 0.09], [r - 0.02, 0.09]], 16, rail)); for (const e of [-1, 1]) { b.tube([[xc + e * (r + 0.02), yr, z], [xc + e * (r + 0.05), yr, zr + 0.06]], 0.03, 6, rail); b.at([xc + e * (r + 0.05), yr, z + 0.02], 0, () => b.box(0.08, 0.13, 0.1, rail)); } }
    // A sleeve of cloth where it leaked.
    if (k === 1) { const y = lerp(foot, up, 0.36); b.at([axis(y), y, z], 0, () => b.lathe([[r, -0.26], [r + 0.045, -0.22], [r + 0.03, -0.08], [r + 0.05, 0.03], [r + 0.03, 0.14], [r + 0.045, 0.24], [r, 0.28]], 14, { color: HUE.mended, kind: 'cloth', wear: 0.2 })); }
    const mouth: P3 = [xm + ax * (bend + out), top + 0.02, z + az * (bend + out)], fallen = k === 0 && (!alive || held), rises = 0.16, long = r * 2.1;
    if (!fallen) b.at(mouth, yaw, () => horn(b, r, long, k % 3 === 1 ? look : undefined), Math.PI / 2 - rises);
    const front3 = (q: number, y = 0): P3 => [mouth[0] + ax * q, mouth[1] + y, mouth[2] + az * q];
    if (k === 0 && held) for (const [q, d2, t] of [[1.5, 0.25, r * 0.62], [1.1, -0.5, r * 0.4], [0.9, 0.7, r * 0.34]]) invader(b, [front3(-0.35), front3(0.15, 0.05), [mouth[0] + ax * q * 0.6 + az * d2 * 0.5, mouth[1] + 0.1, mouth[2] + az * q * 0.6 - ax * d2 * 0.5], [mouth[0] + ax * q + az * d2, mouth[1] - 0.5, mouth[2] + az * q - ax * d2], [mouth[0] + ax * q * 0.85 + az * d2 * 1.3, mouth[1] - 1.3, mouth[2] + az * q * 0.85 - ax * d2 * 1.3]], t);
    if (k === 0 && held) invader(b, [[x - s * 0.4, foot - 0.2, zc - d * 0.42], [x - s * 0.5, foot + 0.35, zc - 1.0], [x - s * 0.55, foot + 0.6, z - 0.2], [x - s * 0.1, foot + 0.85, z + r + 0.1], [x + s * 0.4, foot + 1.0, z], [axis(foot + 1.2), foot + 1.25, z - r]], 0.15);
    if (k === 2) b.at(front3(r * 1.75, -r * 1.25), 0, () => nest(b, r * 1.35)); // Somebody has answered, at last.
    if (k === 3) own.extra(b, 0.2, () => b.at(front3(r * 1.3), yaw, () => b.clay(ellipsoid(r * 1.35, r * 1.35, r * 0.8).uneven(0.05, 0.25, 4), { color: dress.cloth[1], kind: 'cloth', wear: 0.2 }, { cell: 0.08, error: 0.012 })));
    // The first is still in the mouth; the wind has the others, further apart each time, along one curve.
    if (k === 0 && !fallen) own.extra(b, 0.2, () => ([[0.0, 0.3], [0.8, 0.34], [1.6, 0.38], [2.8, 0.34]] as const).forEach(([q, size], n) => { const at = front3(long * 0.92 + q, 0.12 + 0.12 * q + 0.16 * q * q); at[0] += s * 0.05 * q * q; if (n) flown(b, null, at, size, 0.3, n % 2 ? dress.door : dress.bright, s, 0.5 - 0.1 * n); else b.at(at, yaw, () => seedling(b, [0, -0.02, -0.02], 0, size * 0.8, 0.26, dress.bright), Math.PI / 2 - rises); }));
  });
  if (!alive || held) b.at([alive ? dx + s * 0.95 : cx - s * 0.2, 0.36, zf + 1.35], 1.1, () => horn(b, 0.27, 0.56), 1.95);
  // The rail that holds them, on three legs planted in the vault.
  const ends = [xh - s * hw * 0.44, xh + s * hw * 0.44]; timber(b, [ends[0], yr, zr], [ends[1], yr + 0.02, zr], 0.13, 0.17, wood);
  for (const t of [-0.41, 0.03, 0.41]) { const x = xh + s * hw * t; timber(b, [x, spring + ridge(x) - 0.2, zr - 0.12], [x, yr + 0.26, zr - 0.12], 0.14, 0.15, wood); }
  // Which way it blows today: everything that leaves depends on it.
  b.at([xh + s * (hw / 2 - 0.42), spring + 1.45, zc - 0.7], 0, () => { mast(b, 2.35, 0.055, wood); b.at([s * 0.05, 2.02, 0], s > 0 ? 0.1 : Math.PI - 0.1, () => windsock(b, 1.45, 0.26, dress.cloth, alive ? 1 : 0.05)); });

  // --- The breath: a bellows of leather and its long arm.
  b.at([xh + s * (hw / 2 + 0.78), 0, -1.5], 0, () => bellows(b, own, s));

  b.at([(cx - -s * (cw / 2) + dx) / 2 - s * 0.12, 0, zf + 0.02], 0, () => boxes(b, own, Math.min(4, Math.max(2, Math.floor((Math.abs(dx - cx) - cw / 2 - 0.9) / 0.4))), -s));
  own.extra(b, 0.2, () => { b.at([dx + s * 0.85, 0, zf + 0.42], 0, () => bag(b, 0.78, 0xc7ae80, PAPER)); b.at([dx + s * 1.3, 0, zf + 0.62], 0, () => bag(b, 0.56, 0xb99a6c, PAPER)); });
  b.at([cx - s * 0.1, 0, zf + 0.42], 0, () => footBath(b, cw + 0.3, 0.5, 0.32));
  own.lived(b, () => { const x = cx - s * (cw / 2 + 0.36); pipe(b, [[x, spring + 0.5, zf - 0.7], [x, spring + 0.5, zf + 0.24], [x, 0.62, zf + 0.24], [x + s * 0.34, 0.6, zf + 0.6]], 0.075, WATER_PIPE); b.at([x, 1.35, zf + 0.3], 0, () => valve(b, 0.2, 0.18)); trickle(b, [x + s * 0.36, 0.55, zf + 0.62], 0.3, 0.024); });
  vine(b, own, [[xh - s * hw * 0.36, 0.2, zf + 0.16], [xh - s * hw * 0.37, 1.4, zf + 0.12], [xh - s * hw * 0.3, 2.2, zf - 0.05], [xh - s * hw * 0.15, 2.65, zf - 0.6], [xh + s * hw * 0.05, 2.75, zf - 0.7]], 0.35, 0.3);
}
const perronOf = (b: Builder): void => b.at([-0.6, 0, 0.16], 0, () => course(b, 1.2, 0.13, 0.42, { color: HUE.pale, kind: 'stone', wear: 0.15 }, { each: 0.7 }));
interface Pipe { x: number; z: number; r: number; foot: number; top: number; yaw: number; out: number; tilt: number }
/** Never in order of size: they were added when a quarter was born. */
function pipes(own: Own, xh: number, hw: number, zc: number, s: number): Pipe[] {
  // The great one alone at the high end, leaning; a gap; then the others, close together, on the low side.
  const { floors } = own.design, count = hw > 8.8 ? 5 : 4, tall = [1.0, 0.46, 0.72, 0.3, 0.56], ways = [0.95, -0.5, 0.1, -0.85, 0.45], at = count > 4 ? [0.27, -0.03, -0.165, -0.295, -0.43] : [0.27, -0.06, -0.21, -0.35];
  return Array.from({ length: count }, (_, k) => { const t = at[k], up = t > 0.14 ? 1.65 : t > -0.2 ? 1.35 : 1.05, foot = 1.75 + up - 0.16 - (k % 2 ? 0.05 : 0); return { x: xh + s * t * hw, z: zc + (k % 2 ? 0.42 : 0.0), r: [0.29, 0.17, 0.23, 0.2, 0.16][k], foot, top: 4.2 + (0.6 + floors * 1.35) * tall[k], yaw: ways[k] * s, out: [0.35, 0.2, 0.3, 0.15, 0.2][k], tilt: k ? 0 : -s * 0.105 }; });
}
function nest(b: Builder, r: number): void { for (let k = 0; k < 16; k++) { const a = k * 2.4, y = 0.05 + (k % 4) * 0.035; b.tube([[Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(a + 1) * r * 0.95, y + 0.05, Math.sin(a + 1) * r * 0.95], [Math.cos(a + 1.9) * r * 1.1, y + b.between(-0.02, 0.08), Math.sin(a + 1.9) * r * 1.1]], 0.02, 4, { color: tinted(b, 0x8a6a42, 0.2), kind: 'wood', ghost: true }); } for (const [x, z] of [[0.3, 0], [-0.2, 0.25], [-0.05, -0.3]]) b.at([x * r, 0.12, z * r], x, () => b.lathe([[0, 0], [r * 0.24, r * 0.2], [r * 0.2, r * 0.42], [0, r * 0.55]], 9, { color: 0xe9dcc0, kind: 'plain', ghost: true })); }
/** Two boards, leather in folds between them, and an arm long enough for three. */
function bellows(b: Builder, own: Own, s: number): void {
  const { alive, wood } = own, open = alive ? 1.0 : 0.42, leather: Look = { color: alive ? 0x9a4f32 : 0x7f6552, kind: 'cloth', wear: 0.25 }, r = 0.58, low = 0.72;
  for (const x of [-0.45, 0.45]) for (const z of [-0.45, 0.45]) timber(b, [x, 0, z], [x * 0.92, low, z * 0.92], 0.14, 0.14, wood);
  b.at([0, low, 0], 0, () => b.box(1.2, 0.1, 1.2, { ...wood, bevel: 0.03, soft: true }, 0.2));
  const folds = 5; b.at([0, low + 0.09, 0], 0, () => b.lathe(Array.from({ length: folds * 2 + 1 }, (_, k) => [r * (k % 2 ? 1.0 : 0.76), (k / (folds * 2)) * open] as P2), 16, leather));
  b.at([0, low + 0.08 + open, 0], 0, () => { b.box(1.15, 0.1, 1.15, { ...wood, bevel: 0.03, soft: true }, 0.2); b.at([0, 0.1, 0], 0, () => b.box(0.3, 0.14, 0.3, { ...wood, bevel: 0.02 })); }, 0, alive ? 0 : 0.05);
  // The arm: a trunk over a fork, a rope at its end, a stone for the way back.
  const y = low + open + 0.3, xf = -s * 0.95, tip: P3 = [s * 1.35, y + 0.55, 0.35];
  b.tube(curve([[-s * 1.3, y - 0.4, -0.3], [0, y + 0.06, 0], tip], 9), (t) => 0.1 - 0.035 * t, 9, wood); void xf;
  b.tube([tip, [tip[0], 1.15, tip[2] + 0.02]], 0.018, 5, { color: 0xc7ad7d, kind: 'straw', ghost: true }); b.at([tip[0], 1.08, tip[2]], 0, () => b.tube([[-0.17, 0, 0], [0.17, 0.01, 0]], 0.03, 7, wood));
  // Where the breath goes in: under the wall.
  b.tube(curve([[-s * 0.3, low + 0.02, 0], [-s * 0.35, low - 0.3, 0], [-s * 0.75, low - 0.36, 0], [-s * 1.4, low - 0.36, 0]], 12), 0.12, 12, painted(own));
}

/** Letters go by the wind, from a field of dandelions; what is heavy goes by a red tube. */
export const TYPE: Typology = {
  name: 'Bureau de poste', floors: [2, 4], width: [8, 12], deep: 6, matters: ['adobe', 'lime', 'stone', 'brick'], dresses: ['petals', 'pistil', 'belt', 'gardens', 'edge'],
  plans: ['La tour aux aigrettes', 'Le perchoir', 'Les trompes'],
  draw(b, own) { [tower, perch, organ][own.plan](b, own); },
};
