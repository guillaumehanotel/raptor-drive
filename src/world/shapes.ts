/**
 * WHAT A BUILDING LOOKS LIKE IN GREY. A station, a greenhouse, a market hall, a house and a works are not the same box:
 * each kind is a few plain volumes whose outline says what it is, with no texture at all. The same volumes are drawn
 * on the map (roofs seen from above) and stood up in the visit (solid for Pete and for the wheels).
 *
 * A part is given in the frame of its building: u to its right (seen from its front), v to its back, from its middle;
 * `y` up from its foot.
 */
export type PartShape = 'box' | 'vault' | 'gable' | 'shed' | 'drum' | 'cone' | 'dome' | 'cup';
export interface Part {
  shape: PartShape;
  /** Middle of the part in the frame of the building, and its foot over the building's. */
  u: number; v: number; y: number;
  /** Across, deep, tall. A vault, a gable and a shed run along their depth unless `across`. */
  w: number; d: number; h: number;
  across?: boolean;
  /** What it is made of, for a sober tint: wall, roof, glass, metal, water, stone, wood, plant, rust. */
  tint?: 'wall' | 'roof' | 'glass' | 'metal' | 'water' | 'stone' | 'wood' | 'plant' | 'rust' | 'white' | 'sap';
  /** Not solid: an awning one walks under. */
  open?: boolean;
}
export interface Shaped { kind: string; w: number; d: number; h: number; span?: number }

const FLOOR = 3.1;
const box = (u: number, v: number, y: number, w: number, d: number, h: number, tint?: Part['tint']): Part => ({ shape: 'box', u, v, y, w, d, h, tint });

/** The volumes of a building of a kind, from its footprint (w across its front, d deep), its height and a number of its own (0..1 draws). */
export function shapeOf(b: Shaped, draw: (salt: number) => number): Part[] {
  const { w, d, h } = b, r = draw, floors = Math.max(1, Math.round((h - 0.8) / FLOOR));
  switch (b.kind) {
    // Adobe of the old town: cubes set back as they go up, a parapet, a roof one walks on. No two alike.
    case 'adobe': {
      const parts: Part[] = [], base = Math.min(h, FLOOR + 0.6);
      parts.push(box(0, 0, 0, w, d, base));
      if (floors >= 2) { const sw = w * (0.55 + 0.3 * r(1)), sd = d * (0.55 + 0.3 * r(2)), su = (w - sw) / 2 * (r(3) < 0.5 ? -1 : 1), sv = (d - sd) / 2; parts.push(box(su, sv, base, sw, sd, FLOOR)); if (floors >= 3) parts.push(box(su * 0.6, sv, base + FLOOR, sw * 0.6, sd * 0.7, FLOOR - 0.4)); }
      if (r(4) < 0.35) parts.push({ shape: 'dome', u: -w * 0.2, v: d * 0.15, y: base, w: 2.4, d: 2.4, h: 1.3, tint: 'wall' });
      return parts;
    }
    // A house of the town: party walls, a roof terrace, sometimes a room on it.
    case 'house': case 'shop': {
      const parts: Part[] = [box(0, 0, 0, w, d, h)];
      if (r(1) < 0.4) parts.push(box((r(2) - 0.5) * w * 0.4, d * 0.18, h, w * 0.45, d * 0.45, 2.6));
      if (b.kind === 'shop') parts.push({ shape: 'shed', u: 0, v: -d / 2 - 1, y: 2.5, w: w * 0.86, d: 2, h: 0.6, across: true, tint: 'rust', open: true });
      return parts;
    }
    // A house on arcades: the street walks under its first floor.
    case 'arcade': {
      const parts: Part[] = [box(0, 1.4, 0, w, d - 2.8, h), box(0, -d / 2 + 1.4, 3.6, w, 2.8, h - 3.6)];
      for (const side of [-1, 1]) parts.push(box(side * (w / 2 - 0.35), -d / 2 + 0.35, 0, 0.7, 0.7, 3.6, 'stone'));
      if (w > 9) parts.push(box(0, -d / 2 + 0.35, 0, 0.7, 0.7, 3.6, 'stone'));
      return parts;
    }
    // A villa of the Petals: a body, a wing, a lookout, behind the wall of its garden.
    case 'villa': {
      const parts: Part[] = [box(0, 0, 0, w * 0.62, d * 0.7, h)], side = r(1) < 0.5 ? -1 : 1;
      parts.push(box(side * w * 0.33, d * 0.12, 0, w * 0.34, d * 0.46, Math.max(FLOOR, h - FLOOR)));
      parts.push(box(-side * w * 0.2, -d * 0.2, h, 3.6, 3.6, 3.4));
      parts.push({ shape: 'shed', u: side * w * 0.33, v: -d * 0.22, y: 2.8, w: w * 0.34, d: 3, h: 0.5, across: true, tint: 'roof', open: true });
      return parts;
    }
    case 'pavilion': return [box(0, 0, 0, w, d, h * 0.7), { shape: 'dome', u: 0, v: 0, y: h * 0.7, w: Math.min(w, d) * 0.8, d: Math.min(w, d) * 0.8, h: h * 0.3, tint: 'roof' }];
    // A market hall: naves under barrel roofs on low walls, open at both ends.
    case 'hall': {
      const naves = Math.max(1, Math.round(w / 16)), each = w / naves, parts: Part[] = [];
      for (let n = 0; n < naves; n++) { const u = -w / 2 + each * (n + 0.5); parts.push(box(u - each / 2 + 0.4, 0, 0, 0.8, d, h * 0.5, 'stone'), { shape: 'vault', u, v: 0, y: h * 0.5, w: each, d, h: h * 0.5, tint: 'roof' }); }
      parts.push(box(w / 2 - 0.4, 0, 0, 0.8, d, h * 0.5, 'stone'));
      return parts;
    }
    case 'greenhouse': return [box(0, 0, 0, w, d, 1), { shape: 'vault', u: 0, v: 0, y: 1, w, d, h: h - 1, tint: 'glass', across: w > d }];
    // A works: a shed roof in saw-teeth, a stack.
    case 'factory': {
      const parts: Part[] = [box(0, 0, 0, w, d, h * 0.6)], teeth = Math.max(2, Math.round(d / 8));
      for (let n = 0; n < teeth; n++) parts.push({ shape: 'shed', u: 0, v: -d / 2 + (d / teeth) * (n + 0.5), y: h * 0.6, w, d: d / teeth, h: h * 0.4, tint: 'roof' });
      parts.push({ shape: 'drum', u: w / 2 - 2.5, v: d / 2 - 2.5, y: 0, w: 2.6, d: 2.6, h: h * 2.4, tint: 'rust' });
      return parts;
    }
    case 'tank': return [{ shape: 'drum', u: 0, v: 0, y: 0, w, d: w, h, tint: 'rust' }, { shape: 'cone', u: 0, v: 0, y: h, w: w * 1.02, d: w * 1.02, h: h * 0.14, tint: 'rust' }];
    case 'chimney': return [{ shape: 'drum', u: 0, v: 0, y: 0, w, d: w, h, tint: 'rust' }];
    case 'warehouse': case 'depot': return [box(0, 0, 0, w, d, h * 0.68), { shape: 'gable', u: 0, v: 0, y: h * 0.68, w, d, h: h * 0.32, tint: 'roof', across: w > d }];
    // The station: one great barrel over the tracks, a front with two low wings and a clock.
    case 'station': return [{ shape: 'vault', u: 0, v: d * 0.12, y: 3, w, d: d * 0.7, h: h - 3, tint: 'glass', across: true }, box(0, d * 0.12, 0, w, d * 0.7, 3, 'stone'), box(0, -d * 0.36, 0, w * 0.5, d * 0.24, h * 0.75, 'stone'), box(-w * 0.36, -d * 0.36, 0, w * 0.22, d * 0.2, h * 0.4), box(w * 0.36, -d * 0.36, 0, w * 0.22, d * 0.2, h * 0.4), box(0, -d * 0.36, h * 0.75, 5, 5, 7, 'stone')];
    case 'mill': return [{ shape: 'drum', u: 0, v: 0, y: 0, w, d: w, h: h * 0.75, tint: 'wall' }, { shape: 'cone', u: 0, v: 0, y: h * 0.75, w: w * 1.1, d: w * 1.1, h: h * 0.25, tint: 'roof' }, box(0, -w * 0.62, h * 0.55, w * 1.9, 0.3, 0.9, 'wood'), box(0, -w * 0.62, h * 0.55 - w * 0.5, 0.9, 0.3, w * 1.9, 'wood')];
    case 'watertower': return [box(-w * 0.3, -w * 0.3, 0, 0.8, 0.8, h * 0.6, 'metal'), box(w * 0.3, -w * 0.3, 0, 0.8, 0.8, h * 0.6, 'metal'), box(-w * 0.3, w * 0.3, 0, 0.8, 0.8, h * 0.6, 'metal'), box(w * 0.3, w * 0.3, 0, 0.8, 0.8, h * 0.6, 'metal'), { shape: 'drum', u: 0, v: 0, y: h * 0.6, w, d: w, h: h * 0.3, tint: 'rust' }, { shape: 'cone', u: 0, v: 0, y: h * 0.9, w, d: w, h: h * 0.1, tint: 'rust' }];
    // Shacks of the Unders: a box, a lean-to, a tank on the roof to catch what leaks.
    case 'shack': { const parts: Part[] = [box(0, 0, 0, w, d, h)]; if (r(1) < 0.6) parts.push({ shape: 'shed', u: 0, v: -d / 2 - 0.8, y: h - 0.9, w: w * 0.9, d: 1.6, h: 0.5, across: true, tint: 'rust', open: true }); if (r(2) < 0.4) parts.push({ shape: 'drum', u: (r(3) - 0.5) * w * 0.5, v: d * 0.15, y: h, w: 1.5, d: 1.5, h: 1.4, tint: 'metal' }); if (r(4) < 0.3) parts.push(box((r(5) - 0.5) * w * 0.3, 0, h, w * 0.6, d * 0.6, 2.4, 'wood')); return parts; }
    case 'garage': return [box(0, d * 0.15, 0, w, d * 0.7, h), { shape: 'shed', u: 0, v: -d * 0.32, y: h - 1, w, d: d * 0.36, h: 1, across: true, tint: 'metal', open: true }, box(-w / 2 + 0.3, -d / 2 + 0.3, 0, 0.5, 0.5, h - 1, 'metal'), box(w / 2 - 0.3, -d / 2 + 0.3, 0, 0.5, 0.5, h - 1, 'metal')];
    case 'scrap': return [box(-w * 0.2, d * 0.1, 0, w * 0.5, d * 0.6, h * 0.5, 'rust'), box(w * 0.25, -d * 0.15, 0, w * 0.35, d * 0.5, h * 0.8, 'rust'), box(w * 0.1, d * 0.3, 0, w * 0.4, d * 0.3, h * 0.3, 'rust')];
    case 'motel': return [box(0, d * 0.3, 0, w, d * 0.4, h), box(-w * 0.38, -d * 0.2, 0, w * 0.24, d * 0.6, h), { shape: 'shed', u: w * 0.12, v: d * 0.05, y: h - 0.6, w: w * 0.74, d: 2, h: 0.4, across: true, tint: 'roof', open: true }];
    case 'farm': return [box(-w * 0.22, d * 0.1, 0, w * 0.5, d * 0.7, h), box(w * 0.28, d * 0.1, 0, w * 0.4, d * 0.55, h * 0.75), { shape: 'gable', u: w * 0.28, v: d * 0.1, y: h * 0.75, w: w * 0.4, d: d * 0.55, h: 2.2, tint: 'roof' }];
    // Baths: domes over the pools, a tall room at the front.
    case 'bath': { const parts: Part[] = [box(0, 0, 0, w, d, h * 0.6, 'stone'), box(0, -d * 0.3, h * 0.6, w * 0.5, d * 0.3, h * 0.3, 'stone')], n = Math.max(2, Math.round(w / 10)); for (let k = 0; k < n; k++) parts.push({ shape: 'dome', u: -w / 2 + (w / n) * (k + 0.5), v: d * 0.18, y: h * 0.6, w: (w / n) * 0.8, d: (w / n) * 0.8, h: (w / n) * 0.36, tint: 'white' }); return parts; }
    case 'tower': return [box(0, 0, 0, w, d, h * 0.82, 'stone'), box(0, 0, h * 0.82, w * 1.25, d * 1.25, h * 0.06, 'stone'), box(0, 0, h * 0.88, w * 0.7, d * 0.7, h * 0.08, 'stone'), { shape: 'cone', u: 0, v: 0, y: h * 0.96, w: w * 0.9, d: w * 0.9, h: h * 0.1, tint: 'roof' }];
    case 'civic': return [box(0, 0, 0, w, d, h * 0.8, 'stone'), box(0, -d / 2 - 1.5, 0, w * 0.5, 3, h * 0.55, 'stone'), box(0, d * 0.1, h * 0.8, w * 0.4, d * 0.4, h * 0.2, 'stone')];
    case 'wall': return [box(0, 0, 0, w, d, h, 'stone')];
    // Buried: what the sand left out. A roof one steps onto, a room one finds by its skylight.
    case 'buried': return [box(0, 0, 0, w, d, h), box(w * 0.2, d * 0.1, h, 1.6, 1.6, 0.5, 'wood')];
    case 'ruin': return [box(-w * 0.25, 0, 0, w * 0.5, d, h * 0.7), box(w * 0.25, d * 0.25, 0, w * 0.5, d * 0.5, h * 0.35)];
    case 'shed': case 'annex': return [box(0, 0, 0, w, d, h * 0.75), { shape: 'shed', u: 0, v: 0, y: h * 0.75, w, d, h: h * 0.25, tint: 'roof' }];
    case 'arch': return [box(0, 0, 0, w, d, h)];
    // A porch: two piers and a room over the lane that goes under it.
    case 'porch': case 'gatehouse': { const pier = Math.max(1, (w - 3.2) / 2), clear = Math.min(3.6, h - 2.4); return [box(-(w - pier) / 2, 0, 0, pier, d, clear), box((w - pier) / 2, 0, 0, pier, d, clear), box(0, 0, clear, w, d, h - clear)]; }
    // A stall of the market, a well: small things a square is furnished with.
    case 'stall': return [box(-w * 0.4, -d * 0.4, 0, 0.25, 0.25, h * 0.8, 'wood'), box(w * 0.4, -d * 0.4, 0, 0.25, 0.25, h * 0.8, 'wood'), box(-w * 0.4, d * 0.4, 0, 0.25, 0.25, h * 0.8, 'wood'), box(w * 0.4, d * 0.4, 0, 0.25, 0.25, h * 0.8, 'wood'), { shape: 'shed', u: 0, v: 0, y: h * 0.8, w: w * 1.1, d: d * 1.1, h: h * 0.2, tint: 'roof' }];
    case 'well': return [{ shape: 'drum', u: 0, v: 0, y: 0, w, d: w, h: Math.min(h, 1), tint: 'white' }, box(-w * 0.45, 0, 0, 0.3, 0.3, h, 'wood'), box(w * 0.45, 0, 0, 0.3, 0.3, h, 'wood'), box(0, 0, h - 0.3, w, 0.3, 0.3, 'wood')];
    // A basin of the Company: a rim, and the dry floor a step lower.
    case 'basin': return [{ shape: 'drum', u: 0, v: 0, y: 0, w, d, h: Math.min(h, 1.2), tint: 'white' }, { shape: 'drum', u: 0, v: 0, y: 0, w: w - 2.4, d: d - 2.4, h: Math.min(h, 1.2) + 0.02, tint: 'water' }];
    // The Great Collector: a white trunk that forks, and cups of old copper at three heights.
    case 'collector': {
      const w = b.span ?? b.w;
      const parts: Part[] = [{ shape: 'drum', u: 0, v: 0, y: 0, w: w * 0.16, d: w * 0.16, h: h * 0.62, tint: 'white' }, { shape: 'cone', u: 0, v: 0, y: 0, w: w * 0.3, d: w * 0.3, h: h * 0.2, tint: 'white' }, { shape: 'cup', u: 0, v: 0, y: h * 0.84, w: w * 0.52, d: w * 0.52, h: h * 0.16, tint: 'water' }, { shape: 'drum', u: 0, v: 0, y: h * 0.62, w: w * 0.07, d: w * 0.07, h: h * 0.24, tint: 'white' }];
      const cups: [number, number, number, number][] = [[0.9, 0.34, 0.66, 0.36], [2.5, 0.36, 0.56, 0.32], [4.0, 0.33, 0.7, 0.3], [5.4, 0.3, 0.46, 0.26], [3.3, 0.2, 0.38, 0.2]];
      for (const [a, reach, up, wide] of cups) { const cu = Math.sin(a) * w * reach, cv = Math.cos(a) * w * reach; parts.push({ shape: 'drum', u: cu * 0.5, v: cv * 0.5, y: h * 0.3, w: w * 0.05, d: w * 0.05, h: h * (up - 0.3), tint: 'white' }, { shape: 'cup', u: cu, v: cv, y: h * up, w: w * wide, d: w * wide, h: h * 0.1, tint: 'water' }, box(cu * 0.75, cv * 0.75, h * up - 1.5, Math.abs(cu) * 0.5 + 2, Math.abs(cv) * 0.5 + 2, 1.5, 'white')); }
      return parts;
    }
    // The petrified Stump: the foot of a tree that was three hundred metres tall. Hollow; the spring comes out under it.
    case 'stump': {
      const parts: Part[] = [];
      for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2 + 0.3 * r(k), rr = w * (0.3 + 0.1 * r(k + 10)); parts.push({ shape: 'drum', u: Math.sin(a) * rr, v: Math.cos(a) * rr, y: 0, w: w * (0.26 + 0.1 * r(k + 20)), d: w * 0.3, h: h * (0.55 + 0.45 * r(k + 30)), tint: 'wood' }); }
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + r(k + 40), rr = w * 0.6; parts.push({ shape: 'cone', u: Math.sin(a) * rr, v: Math.cos(a) * rr, y: 0, w: w * 0.3, d: w * 0.3, h: h * (0.2 + 0.2 * r(k + 50)), tint: 'wood' }); }
      return parts;
    }
    // The Great Graft: not built, grown. Trunks that lean on the Collector and a head of swollen bulbs, the colour of its sap.
    case 'graft': {
      const parts: Part[] = [];
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + r(k), rr = w * (0.12 + 0.22 * r(k + 10)), tall = h * (0.45 + 0.5 * r(k + 20)); parts.push({ shape: 'drum', u: Math.sin(a) * rr, v: Math.cos(a) * rr, y: 0, w: w * (0.16 + 0.12 * r(k + 30)), d: w * 0.2, h: tall, tint: 'plant' }, { shape: 'dome', u: Math.sin(a) * rr, v: Math.cos(a) * rr, y: tall, w: w * (0.3 + 0.18 * r(k + 40)), d: w * 0.34, h: w * 0.2, tint: 'sap' }); }
      for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2 + r(k + 50); parts.push({ shape: 'cone', u: Math.sin(a) * w * 0.5, v: Math.cos(a) * w * 0.5, y: 0, w: w * 0.3, d: w * 0.3, h: h * (0.08 + 0.1 * r(k + 60)), tint: 'plant' }); }
      return parts;
    }
    // A wind pump: a lattice mast, a wheel of blades, a trough at its foot.
    case 'windpump': return [box(0, 0, 0, 0.5, 0.5, h, 'metal'), box(-w * 0.3, -w * 0.3, 0, 0.3, 0.3, h * 0.5, 'metal'), box(w * 0.3, -w * 0.3, 0, 0.3, 0.3, h * 0.5, 'metal'), box(0, w * 0.3, 0, 0.3, 0.3, h * 0.5, 'metal'), { shape: 'drum', u: 0, v: -0.6, y: h - w * 0.6, w: w * 1.2, d: 0.3, h: w * 1.2, tint: 'metal', open: true }, { shape: 'drum', u: w * 0.9, v: 0, y: 0, w: 3, d: 3, h: 0.9, tint: 'water' }];
    // A chapel: a nave under its gable, a bell wall.
    case 'chapel': return [box(0, 0, 0, w, d, h * 0.6), { shape: 'gable', u: 0, v: 0, y: h * 0.6, w, d, h: h * 0.25, tint: 'roof' }, box(0, -d / 2 + 0.4, h * 0.6, w * 0.5, 0.8, h * 0.4, 'white')];
    // A pier of the aqueduct: stone, wider at the foot.
    case 'pier': return [box(0, 0, 0, w, d, h, 'stone'), box(0, 0, 0, w + 1.2, d + 1.2, Math.min(2.4, h * 0.2), 'stone')];
    default: return [box(0, 0, 0, w, d, h)];
  }
}
