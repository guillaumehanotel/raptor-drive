import * as THREE from 'three';
import type { Matter } from '../spray';
import { MUD } from '../spray';
import { BOARDS, PLEAS, type SetId } from './catalogue';
import type { Board, BoardStyle } from './board';
import { LAID, lookOf, type Given, type Pile, type Piece } from './pile';

type Extra = Partial<Pick<Given, 'color' | 'density' | 'sound' | 'bounce' | 'mark' | 'bare'>> & { yaw?: number; turn?: THREE.Quaternion };
type Size = number | [number, number, number];

/** Where a work stands. Everything is said in metres from its middle, as seen from the start: to the right, up, further. */
export interface Plot {
  readonly pile: Pile;
  readonly roll: () => number;
  /** Sand of the place. */
  readonly sand: THREE.Color;
  at(right: number, up: number, ahead: number): THREE.Vector3;
  /** Height of the ground there, from the ground of the work. */
  ground(right: number, ahead: number): number;
  /** Beside the road, `ahead` m from the start and `right` m from the edge: from the middle of the work. */
  beside(ahead: number, right: number): { right: number; ahead: number };
  board(lines: string[], right: number, ahead: number, width: number, height: number, style?: BoardStyle): Board;
}
/** What the work can do while the game runs. */
export interface Show extends Plot {
  readonly truck: { at: THREE.Vector3; speed: THREE.Vector3; half: THREE.Vector3 };
  /** s since it stands and the player drives, s since it was wrecked or -1. */
  readonly time: number;
  readonly wrecked: number;
  /** s since the horn. */
  readonly honked: number;
  main: Board | null;
  burst(at: THREE.Vector3, count: number, spread: number, rise: number, color: THREE.Color, matter?: Matter): void;
  sound(name: 'blast' | 'steam' | 'horn' | 'slide' | 'whirr' | 'bang' | 'crack', at: THREE.Vector3, level: number, half: number, rate?: number): void;
  /** Glass, once. */
  shatter(at: THREE.Vector3): void;
  say(lines: string[]): void;
  /** Upwards, m/s. */
  toss(speed: number): void;
}
export interface Play {
  /** How many of the counted pieces have to leave their place. Default: a tenth. */
  need?: number;
  /** s between the first blow and the words. */
  wait?: number;
  /** Counts only the pieces with this mark. */
  mark?: number;
  /** After each step of the physics. True: it is wrecked, whatever the pieces did. */
  step?(show: Show, dt: number): boolean | void;
  wreck?(show: Show): void;
}
export interface Work {
  /** m across and along, with what stands around. */
  room: [number, number];
  /** m from the start to its middle, at least. */
  far?: number;
  /** The board of the catalogue: right, ahead, width, height. None: it makes its own. */
  sign?: [number, number, number, number, BoardStyle?] | null;
  build(plot: Plot): Play | void;
}

const size = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), WOOD = [0xd8b47c, 0xcfa668, 0xe0c08e, 0xc99c5c], PLASTER = 0xefece4;
const vec = (s: Size): THREE.Vector3 => (typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));
const facing = (yaw: number) => new THREE.Quaternion().setFromAxisAngle(UP, yaw);
const pick = <T>(list: T[], roll: number): T => list[Math.min(list.length - 1, Math.floor(roll * list.length))];

/** Puts a thing down, `up` being where its foot is. */
function stand(p: Plot, look: string, right: number, up: number, ahead: number, s: Size, { yaw = 0, turn, ...extra }: Extra = {}): Piece {
  const scale = vec(s), high = size.copy(lookOf(look).size).multiply(scale).y;
  return p.pile.add({ look, scale, at: p.at(right, up + high / 2, ahead), turn: turn ?? facing(yaw), ...extra });
}

const CRATE = 1.45, crate = () => size.copy(lookOf('crate').size).multiplyScalar(CRATE).clone();
interface Stack { look?: string; wide: number; deep: number; levels: number; density?: number; scale?: number; ahead?: number; upside?: boolean }
/** Crates, each level one shorter both ways: `levels` high at most. */
function pyramid(p: Plot, { look = 'crate', wide, deep, levels, density = 45, scale = 1, ahead = 0, upside }: Stack): number {
  const { x, y, z } = crate().multiplyScalar(scale), [w, h, d] = [z + 0.05, y, x + 0.04];
  let n = 0;
  for (let k = 0; k < levels; k++) {
    const row = upside ? k + 1 : wide - k, file = upside ? k + 1 : deep - k;
    if (row < 1 || file < 1) break;
    for (let i = 0; i < row; i++) for (let j = 0; j < file; j++, n++) {
      const right = (i - (row - 1) / 2) * w, far = ahead + (j - (file - 1) / 2) * d;
      stand(p, look, right, k * h, far, CRATE * scale, { yaw: Math.PI / 2, density, sound: look === 'crate' ? 'crate' : 'metal', mark: 1 });
    }
  }
  return n;
}
function cones(p: Plot, spots: [number, number][]): void {
  for (const [right, ahead] of spots) stand(p, 'kit:cone', right, p.ground(right, ahead), ahead, 1, { density: 40, sound: 'jerrycan' });
}
const corners = (w: number, d: number): [number, number][] => [[-w, -d], [w, -d], [-w, 0], [w, 0]];

const WORKS: Record<SetId, Work> = {
  crates: {
    room: [12, 10], sign: [6.2, -5.4, 3, 1.5],
    build(p) { pyramid(p, { wide: 5, deep: 3, levels: 5 }); cones(p, corners(5.6, 3)); return { wreck: ({ main }) => main?.write(['0 JOUR', 'SANS ACCIDENT']) }; },
  },
  cards: {
    room: [12, 8], sign: [6, -4.2, 3, 1.5],
    build(p) {
      const [w, h, t, lean] = [1.55, 2.3, 0.03, 0.33], reach = Math.sin(lean) * h, rise = Math.cos(lean) * h, pair = 2 * reach + 0.04, step = rise + t * 2;
      const card = (right: number, up: number, turn: THREE.Quaternion, across: number, high: number) => p.pile.add({ look: 'card', scale: new THREE.Vector3(across, high, w), at: p.at(right, up, 0), turn, density: 55, sound: 'bush' });
      for (let k = 0; k < 5; k++) for (let i = 0; i < 5 - k; i++) {
        const right = (i - (4 - k) / 2) * pair;
        for (const side of [-1, 1]) card(right + (side * reach) / 2, k * step + rise / 2, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -side * lean), t, h);
        if (i < 4 - k) card(right + pair / 2, k * step + rise + t, new THREE.Quaternion(), pair * 0.96, t);
      }
      let blown = 0;
      return {
        step(show, dt) {
          const { pieces } = show.pile, whistled = show.honked < 0.2 && show.truck.at.distanceTo(show.at(0, 0, 0)) < 30;
          if (whistled && !blown) {
            show.pile.loosen();
            for (const { body } of pieces) body?.applyImpulse({ x: (p.roll() - 0.5) * 12, y: 6 * p.roll(), z: 12 * p.roll() }, true);
            blown = 1;
          }
          if (show.wrecked < 0 || show.wrecked > 3.2) return blown > 0;
          // They sail away: the air holds a card much better than a crate.
          for (const [k, { body, moved }] of pieces.entries()) if (body && moved && k % 3) {
            const v = body.linvel(), m = body.mass();
            body.applyImpulse({ x: Math.sin(k * 2.1 + show.wrecked * 3) * m * 9 * dt, y: m * (v.y < 4 ? 21 : 9) * dt * Math.max(0, 1 - show.wrecked / 3.2), z: Math.cos(k * 1.3 + show.wrecked * 2) * m * 9 * dt }, true);
          }
        },
      };
    },
  },
  bowling: {
    room: [11, 12], far: 34, sign: [5.4, -5.6, 3.2, 1.6],
    build(p) {
      const high = 3.4, gap = 1.95;
      for (let k = 0; k < 4; k++) for (let i = 0; i <= k; i++) stand(p, 'pin', (i - k / 2) * gap, 0, (k - 1.5) * gap * 0.87, high, { density: 9, bounce: 0.35, mark: 1 });
      return { need: 1, wait: 3.2 };
    },
  },
  castle: {
    room: [15, 15], sign: [7.4, -7.4, 3.2, 1.6, { yellow: true }],
    build(p) {
      const wet = p.sand.clone().multiplyScalar(0.78), sand = (look: string, right: number, up: number, ahead: number, s: Size) => stand(p, look, right, up, ahead, s, { color: wet.clone().multiplyScalar(0.93 + 0.14 * p.roll()), density: 55, sound: 'bush' });
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        for (let k = 0; k < 4; k++) sand('can', a * 5, k * 1.1, b * 5, [2.5 - k * 0.12, 1.1, 2.5 - k * 0.12]);
        for (let k = 0; k < 6; k++) sand('box', a * 5 + Math.sin(k * 1.047) * 0.92, 4.4, b * 5 + Math.cos(k * 1.047) * 0.92, [0.42, 0.5, 0.42]);
      }
      for (const [right, ahead, w, d, n] of [[0, 5, 1.8, 0.9, 4], [-5, 0, 0.9, 1.8, 4], [5, 0, 0.9, 1.8, 4], [-2.75, -5, 1.75, 0.9, 2], [2.75, -5, 1.75, 0.9, 2]]) for (let i = 0; i < n; i++) {
        const shift = (i - (n - 1) / 2) * 1.85, [x, z] = w > d ? [right + shift * (w / 1.8), ahead] : [right, ahead + shift];
        for (let k = 0; k < 2; k++) sand('box', x, k * 1.3, z, [w, 1.3, d]);
        if (i % 2 === 0) sand('box', x, 2.6, z, [w > d ? 0.8 : d, 0.55, w > d ? d : 0.8]);
      }
      for (let k = 0; k < 4; k++) sand('can', 0, k * 1.6, 0.6, [4.2 - k * 0.45, 1.6, 4.2 - k * 0.45]);
      sand('cone', 0, 6.4, 0.6, [3.2, 2.6, 3.2]);
      return {
        step(show) {
          for (const piece of show.pile.pieces) if (piece.moved && !piece.gone && piece.since > 0.16 + 0.5 * ((piece.home.x * 7.3) % 1 + 1) % 0.5) {
            show.burst(piece.at, 7, 3.2, 2.6, piece.color);
            show.pile.vanish(piece);
          }
        },
      };
    },
  },
  bottles: {
    room: [10, 9], sign: [5.2, -4.4, 2.6, 1.6],
    build(p) {
      const tall = 1.55, gap = 0.62;
      for (let k = 0; k < 5; k++) {
        const n = 6 - k, up = k * (tall + 0.05), glass = [0x2f7a3a, 0x7a4a1c, 0x9fc7bd, 0x2f7a3a][k % 4];
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) stand(p, 'bottle', (i - (n - 1) / 2) * gap, up, (j - (n - 1) / 2) * gap, tall, { color: glass, density: 60, sound: 'jerrycan', mark: 1 });
        if (k < 4) stand(p, 'box', 0, up + tall, 0, [(n - 0.3) * gap, 0.05, (n - 0.3) * gap], { color: WOOD[k], density: 60 });
      }
      let broken = 0;
      return { wait: 2.6, step(show) { if (show.pile.fallen(1) > broken) { broken = show.pile.fallen(1); show.shatter(show.truck.at); } } };
    },
  },
  kapla: {
    room: [9, 9], sign: [4.8, -4.2, 2.8, 1.5],
    build(p) {
      const [l, h, w] = [2.8, 0.19, 0.56];
      for (let k = 0; k < 34; k++) for (const side of [-1, 1]) stand(p, 'box', k % 2 ? 0 : side * 1.1, k * h, k % 2 ? side * 1.1 : 0, k % 2 ? [l, h, w] : [w, h, l], { color: pick(WOOD, p.roll()), density: 95 });
    },
  },
  dominoes: {
    room: [9, 8], far: 16, sign: [3.6, -3.4, 3.2, 1.5],
    build(p) {
      const gap = 1.55, count = 130, [w, h, t] = [1.35, 2.6, 0.36], falls: number[] = new Array<number>(count).fill(Infinity), spots: THREE.Vector3[] = [];
      for (let i = 0; i < count; i++) { const at = p.beside(12 + i * gap, 6 + 1.6 * Math.sin(i * 0.11)); spots.push(p.at(at.right, p.ground(at.right, at.ahead), at.ahead)); }
      const row = spots.map((at, i) => {
        const [a, b] = [spots[Math.max(0, i - 1)], spots[Math.min(count - 1, i + 1)]];
        return p.pile.add({ look: 'box', scale: new THREE.Vector3(w, h, t), at: at.clone().setY(at.y + h / 2), turn: facing(Math.atan2(b.x - a.x, b.z - a.z)), color: i ? [0xf4f0e6, 0x23262b][i % 2] : 0xc8281e, density: 24, mark: 1 });
      });
      const tilt = new THREE.Quaternion(), turn = new THREE.Quaternion(), arm = new THREE.Vector3(), at = new THREE.Vector3(), SIDE = new THREE.Vector3(1, 0, 0);
      let clock = 0, first = -1, way = 1;
      return {
        need: 1, wait: 1.2,
        step(show, dt) {
          if (first < 0) {
            first = row.findIndex(({ moved }) => moved);
            if (first < 0) return;
            way = first < count / 2 ? 1 : -1;
            row.forEach((_, i) => { falls[i] = Math.abs(i - first) * 0.105; });
          }
          clock += dt;
          const { x, z } = show.truck.at;
          let noisy = false;
          for (const [i, piece] of row.entries()) {
            const age = clock - falls[i], from = i < first ? -way : way;
            if (age < 0 || age > 1.1 || piece.moved && piece.body) continue;
            const { body } = piece, home = spots[i];
            if (body && Math.hypot(home.x - x, home.z - z) > 9) show.pile.detach(piece); // far from the truck, a picture is enough
            if (piece.body) { // the truck may still push it
              show.pile.free(piece);
              const push = arm.set(0, 0, way).applyQuaternion(piece.turn);
              piece.body.applyImpulseAtPoint({ x: push.x * piece.body.mass() * 1.6, y: 0, z: push.z * piece.body.mass() * 1.6 }, { x: piece.at.x, y: piece.at.y + h * 0.45, z: piece.at.z }, true);
              piece.moved = true;
              continue;
            }
            if (i === count - 1 || i === 0 && way < 0 || age < 0.12) noisy = true;
            const lying = i === (way > 0 ? count - 1 : 0) ? Math.PI / 2 : 1.33, angle = lying * Math.min(1, (age / 0.62) ** 2) * way * (from === way ? 1 : -1) * way;
            turn.setFromAxisAngle(UP, Math.atan2(spots[Math.min(count - 1, i + 1)].x - spots[Math.max(0, i - 1)].x, spots[Math.min(count - 1, i + 1)].z - spots[Math.max(0, i - 1)].z));
            tilt.setFromAxisAngle(SIDE, angle);
            // Around the edge it falls over.
            const edge = (Math.sign(angle) * t) / 2;
            at.copy(arm.set(0, h / 2, -edge).applyQuaternion(tilt)).add(arm.set(0, 0, edge)).applyQuaternion(turn).add(home);
            show.pile.put(piece, at, turn.multiply(tilt));
            piece.moved = true;
          }
          if (noisy && Math.floor(clock * 9.5) !== Math.floor((clock - dt) * 9.5)) {
            const now = row[THREE.MathUtils.clamp(first + way * Math.round(clock / 0.105), 0, count - 1)];
            show.sound('bang', now.at, 0.35, 30, 1.5 + 0.2 * p.roll());
          }
        },
      };
    },
  },
  wall: {
    room: [15, 7], far: 28, sign: [0, -3, 3.8, 1.7],
    build(p) {
      const [w, h, d] = [1.1, 0.5, 0.55];
      for (let k = 0; k < 9; k++) for (let i = 0; i < 12 - (k % 2); i++) stand(p, 'box', (i - (11 - (k % 2)) / 2) * (w + 0.02), k * h, 0, [w, h, d], { color: new THREE.Color(0xa8452c).multiplyScalar(0.8 + 0.4 * p.roll()), density: 75, sound: 'rock' });
    },
  },
  cartons: {
    room: [11, 9], sign: [5.4, -4.4, 3, 1.3],
    build(p) {
      const boxes: Piece[] = [], ducks: Piece[] = [], s = 1.35;
      for (let k = 0; k < 4; k++) for (let i = 0; i < 5 - k; i++) for (let j = 0; j < 3 - (k >> 1); j++) boxes.push(stand(p, 'box', (i - (4 - k) / 2) * (s + 0.05), k * s, (j - 1) * (s + 0.05), [s, s, s], { color: new THREE.Color(0xb98a55).multiplyScalar(0.9 + 0.2 * p.roll()), density: 14, mark: 1, yaw: (p.roll() - 0.5) * 0.08 }));
      for (let i = 0; i < 240; i++) ducks.push(p.pile.add({ look: 'duck', scale: vec(0.34 + 0.12 * p.roll()), at: p.at(0, -5, 0), density: 40, bounce: 0.6, sound: 'jerrycan', bare: true }));
      let open = 0;
      const at = new THREE.Vector3(), v = new THREE.Vector3();
      return {
        mark: 1,
        step(show) {
          // Every box has its share, and lets it go when it falls.
          const share = ducks.length / boxes.length;
          for (const box of boxes) if (box.moved && box.since < 90) {
            box.since = 99;
            for (let n = 0; n < share && open < ducks.length; n++, open++) {
              at.copy(box.at).add(v.set(p.roll() - 0.5, p.roll() * 0.5, p.roll() - 0.5));
              show.pile.release(ducks[open], at, v.set((p.roll() - 0.5) * 11, 4 + 7 * p.roll(), (p.roll() - 0.3) * 11));
            }
          }
        },
      };
    },
  },
  toilets: {
    room: [13, 7], sign: [6, -3.2, 2.4, 1.1],
    build(p) {
      const cabins = Array.from({ length: 6 }, (_, i) => stand(p, 'cabin', (i - 2.5) * 1.75, 0, 0, [2.6, 2.6, 2.6], { density: 28, sound: 'jerrycan', mark: 1 }));
      const blue = new THREE.Color(0.02, 0.16, 0.75), foam = new THREE.Color(0.25, 0.5, 0.95);
      return {
        need: 1,
        step(show) {
          for (const cabin of cabins) if (cabin.moved && cabin.since < 1.1) { show.burst(cabin.at, 9, 3.4, 5.5, blue, SLOPS); show.burst(cabin.at, 2, 2.5, 3.5, foam); }
        },
      };
    },
  },
  inflatable: {
    room: [14, 13], sign: [6.8, -6.6, 3.4, 1.5, { yellow: true }],
    build(p) {
      const colors = [0xe23b2e, 0xf2b61c, 0x2f7fd6, 0x36a852], parts: { piece: Piece; at: THREE.Vector3; scale: THREE.Vector3 }[] = [];
      const air = (look: string, right: number, up: number, ahead: number, s: Size, color: number) => {
        const piece = stand(p, look, right, up, ahead, s, { color, bare: true });
        parts.push({ piece, at: piece.at.clone(), scale: piece.scale.clone() });
      };
      air('box', 0, 0, 0, [10, 0.9, 9], colors[1]);
      for (const side of [-1, 1]) for (let k = 0; k < 6; k++) air('can', side * 4.7, 0.6, (k - 2.5) * 1.5, [1.5, 2.9, 1.5], colors[k % 2 ? 0 : 2]);
      for (let k = 0; k < 6; k++) air('can', (k - 2.5) * 1.5, 0.6, 4, [1.5, 3.4, 1.5], colors[k % 2 ? 0 : 2]);
      for (const side of [-1, 1]) for (const ahead of [-4.2, 4.2]) { air('can', side * 4.7, 0.2, ahead, [2.1, 5.2, 2.1], colors[3]); air('cone', side * 4.7, 5.4, ahead, [2.6, 2.4, 2.6], colors[0]); }
      air('box', 0, 3.6, -4.2, [7.6, 1.1, 1.3], colors[0]);
      const base = p.at(0, 0, 0).y, q = new THREE.Quaternion(), at = new THREE.Vector3(), scale = new THREE.Vector3(), AHEAD = new THREE.Vector3(0, 0, 1);
      let left = 1;
      return {
        wait: 0.9,
        step(show, dt) {
          const { truck } = show, d = p.at(0, 0, 0), inside = Math.abs(truck.at.x - d.x) < 5.4 + truck.half.x && Math.abs(truck.at.z - d.z) < 4.6 + truck.half.x && truck.at.y < d.y + 6;
          if (show.wrecked < 0 && !inside) return;
          if (show.wrecked < 0) { show.toss(6.5); show.sound('steam', d, 1.3, 40, 0.8); return true; }
          left += (0.045 - left) * (1 - Math.exp(-dt * 2.6));
          if (left < 0.06) return;
          const time = show.wrecked;
          for (const [k, part] of parts.entries()) {
            const sag = Math.sin(time * 9 + k) * 0.22 * left * Math.min(1, time * 3);
            at.set(part.at.x + sag, base + (part.at.y - base) * left, part.at.z + Math.cos(time * 8 + k * 2) * 0.2 * left);
            show.pile.put(part.piece, at, q.setFromAxisAngle(AHEAD, sag * 0.9), scale.set(part.scale.x * (1.12 - 0.12 * left), Math.max(0.05, part.scale.y * left), part.scale.z * (1.12 - 0.12 * left)));
          }
        },
      };
    },
  },
  eiffel: {
    room: [13, 12], sign: [6.2, -5.6, 2.8, 1.5],
    build(p) {
      const iron = 0x6b4a34, TOP = 12, half = (h: number) => 0.28 + 3.7 * Math.exp(-h / 3.5), steps = [0, 1.6, 3.2, 4.8, 6.6, 8.4, 10.2, TOP], beam = (a: THREE.Vector3, b: THREE.Vector3, t: number) => {
        const way = b.clone().sub(a), length = way.length();
        p.pile.add({ look: 'box', scale: new THREE.Vector3(t, length, t), at: a.clone().add(b).multiplyScalar(0.5), turn: new THREE.Quaternion().setFromUnitVectors(UP, way.normalize()), color: iron, density: 130, sound: 'metal' });
      };
      const corner = (k: number, h: number) => p.at([-1, 1, 1, -1][k % 4] * half(h), h, [-1, -1, 1, 1][k % 4] * half(h));
      for (let s = 0; s < steps.length - 1; s++) {
        const [a, b] = [steps[s], steps[s + 1]], t = 0.42 - 0.045 * s;
        for (let k = 0; k < 4; k++) {
          beam(corner(k, a), corner(k, b), t);
          if (s > 1) beam(corner(k, a), corner(k + 1, b), t * 0.5);
          if (s && s !== 2 && s !== 4) beam(corner(k, a), corner(k + 1, a), t * 0.6);
        }
      }
      for (const h of [steps[2], steps[4]]) stand(p, 'box', 0, h, 0, [half(h) * 2.5, 0.28, half(h) * 2.5], { color: iron, density: 90, sound: 'metal' });
      stand(p, 'box', 0, TOP, 0, [0.9, 0.5, 0.9], { color: iron, density: 100, sound: 'metal' });
      stand(p, 'can', 0, TOP + 0.5, 0, [0.14, 2, 0.14], { color: iron, density: 100, sound: 'metal' });
    },
  },
  tires: {
    room: [11, 9], sign: [5.2, -4.6, 3, 1.5],
    build(p) {
      const s = 1.35, { size: tire } = lookOf('tire'), [w, h] = [tire.x * s + 0.05, tire.z * s];
      for (let k = 0; k < 12; k++) for (let i = 0; i < 6 - (k >> 2); i++) for (let j = 0; j < 3 - (k >> 2); j++) {
        p.pile.add({ look: 'tire', scale: vec(s), at: p.at((i - (5 - (k >> 2)) / 2) * w, (k + 0.5) * h, (j - (2 - (k >> 2)) / 2) * w), turn: LAID, density: 90, sound: 'tire', bounce: 0.85, mark: 1 });
      }
      return {
        step(show) {
          for (const { body, moved, since } of show.pile.pieces) if (body && moved && since < 1.4 && p.roll() < 0.035) { const m = body.mass(); body.applyImpulse({ x: (p.roll() - 0.5) * 7 * m, y: 5.5 * p.roll() * m, z: (p.roll() - 0.4) * 7 * m }, true); }
        },
      };
    },
  },
  wedding: {
    room: [15, 11], sign: [6.8, -5.4, 3, 1.5],
    build(p) {
      const cake: Piece[] = [];
      for (const [right, ahead] of [[-5, -1.5], [5, -1.5], [-3, 3], [3, 3]]) {
        stand(p, 'table', right, 0, ahead, [2.2, 1, 1.5], { density: 26 });
        for (const [a, b, yaw] of [[-0.6, -1.15, Math.PI], [0.6, -1.15, Math.PI], [-0.6, 1.15, 0], [0.6, 1.15, 0]]) stand(p, 'chair', right + a, 0, ahead + b, 1.1, { color: 0xf6f2e8, yaw, density: 22 });
        for (const a of [-0.7, 0, 0.7]) stand(p, 'bottle', right + a, 1, ahead, 0.42, { color: 0x24572e, density: 80, sound: 'jerrycan' });
      }
      stand(p, 'table', 0, 0, -1.5, [3.2, 1, 3.2], { density: 26 });
      for (let k = 0, up = 1; k < 5; k++) {
        const wide = 2.7 - k * 0.47, high = 0.72;
        cake.push(stand(p, 'can', 0, up, -1.5, [wide, high, wide], { color: k % 2 ? 0xf3b9c4 : 0xfbf6ea, density: 18, sound: 'bush', mark: 1 }));
        up += high;
        if (k === 4) for (const side of [-1, 1]) { stand(p, 'can', side * 0.17, up, -1.5, [0.22, 0.5, 0.22], { color: side < 0 ? 0x15171b : 0xffffff, density: 40 }); stand(p, 'ball', side * 0.17, up + 0.5, -1.5, 0.2, { color: 0xd9a37e, density: 40 }); }
      }
      const cream = [new THREE.Color(0xfff8ea), new THREE.Color(0xf6b8c6)];
      return {
        mark: 1, need: 1,
        step(show) {
          for (const [k, tier] of cake.entries()) if (tier.moved && tier.since < 0.5) show.burst(tier.at, 8, 6, 6, cream[k % 2], SLOPS);
        },
        wreck(show) {
          for (const { body } of cake) body?.applyImpulse({ x: (p.roll() - 0.5) * 9 * body.mass(), y: 8 * body.mass(), z: p.roll() * 8 * body.mass() }, true);
          show.sound('blast', cake[0].at, 0.5, 40, 1.9);
        },
      };
    },
  },
  vases: {
    room: [14, 10], sign: [6.6, -4.8, 3, 1.5],
    build(p) {
      const vases: { vase: Piece; shards: Piece[] }[] = [];
      for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
        const [right, ahead] = [(i - 2) * 2.3, (j - 1) * 2.6], color = pick([0xffffff, 0x3c6fb5, 0xb8452f, 0x2e8b7a, 0xe3c26a], p.roll()), high = 1.1 + 0.5 * p.roll();
        stand(p, 'box', right, 0, ahead, [0.75, 0.95, 0.75], { color: PLASTER, density: 70, sound: 'rock' });
        const vase = stand(p, 'vase', right, 0.95, ahead, high, { color, density: 45, sound: 'jerrycan', mark: 1 });
        vases.push({ vase, shards: Array.from({ length: 6 }, () => p.pile.add({ look: 'box', scale: new THREE.Vector3(0.12 + 0.2 * p.roll(), 0.03, 0.12 + 0.18 * p.roll()), at: p.at(right, -5, ahead), color, density: 90, bare: true })) });
      }
      const v = new THREE.Vector3(), at = new THREE.Vector3();
      return {
        need: 1, wait: 2.4,
        step(show) {
          for (const { vase, shards } of vases) if (vase.moved && !vase.gone && (vase.since > 0.12 || vase.at.y < vase.home.y - 0.5)) {
            const { x, y, z } = vase.body?.linvel() ?? { x: 0, y: 0, z: 0 };
            show.pile.vanish(vase);
            for (const shard of shards) show.pile.release(shard, at.copy(vase.at).add(v.set((p.roll() - 0.5) * 0.5, (p.roll() - 0.5) * 0.7, (p.roll() - 0.5) * 0.5)), v.set(x * 0.7 + (p.roll() - 0.5) * 6, y + 2.5 * p.roll(), z * 0.7 + (p.roll() - 0.5) * 6));
            show.shatter(vase.at);
          }
        },
      };
    },
  },
  roadworks: {
    room: [14, 11], sign: [5.8, -4.8, 4.2, 2.1, { yellow: true }],
    build(p) {
      for (let i = 0; i < 4; i++) stand(p, 'barrier', (i - 1.5) * 2.1 - 1, 0, -3, 1.05, { density: 40, sound: 'metal' });
      for (const side of [-1, 1]) stand(p, 'barrier', side * 5 - 0.5, 0, -1, 1.05, { yaw: Math.PI / 2, density: 40, sound: 'metal' });
      cones(p, [[-6, -4.2], [-3.6, -4.4], [-1.2, -4.2], [1.2, -4.4], [-6.2, -1.8], [-6.2, 0.8], [-5.8, 3.2], [5.4, 0.8], [5.4, 3.2], [2.4, 4.4]]);
      stand(p, 'mixer', -2.6, 0, 1.2, 1.25, { density: 60, sound: 'metal' });
      for (const right of [0.6, 3]) {
        stand(p, 'kit:pallet', right, 0, 1.4, 1, { density: 130 });
        const { y } = lookOf('kit:pallet').size;
        for (let k = 0; k < 4; k++) for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) stand(p, 'box', right + (i - 0.5) * 0.56, y + k * 0.26, 1.4 + (j - 1) * 0.32, [0.54, 0.25, 0.29], { color: new THREE.Color(0x9b9a95).multiplyScalar(0.9 + 0.2 * p.roll()), density: 260, sound: 'rock' });
      }
      stand(p, 'can', -0.9, 0, 3.4, [2.6, 0.35, 2.6], { color: p.sand, density: 60, sound: 'bush' }); stand(p, 'cone', -0.9, 0.35, 3.4, [2.4, 0.9, 2.4], { color: p.sand, density: 60, sound: 'bush' });
      return { need: 1 };
    },
  },
  record: {
    room: [20, 17], far: 34, sign: null,
    build(p) {
      const count = pyramid(p, { wide: 7, deep: 7, levels: 7, density: 20 }), main = p.board(BOARDS.record, -1.5, -7.6, 7, 2.1, { lift: 0.7 });
      stand(p, 'box', 7.2, 0, -5.4, [3.4, 0.5, 2.2], { color: 0x8f2f2a, density: 70 });
      for (const [right, ahead, yaw] of [[-7.6, -6, 0.6], [7.8, -7.4, -0.5]]) stand(p, 'lamp', right, 0, ahead, 3.4, { yaw, density: 30, sound: 'metal' });
      let shown = -1;
      return {
        need: Math.ceil(count * 0.06), mark: 1,
        step(show) {
          if (show.wrecked >= 0 || shown > 15) return;
          const left = Math.max(0, 15 - Math.floor(show.time));
          if (left === shown) return;
          shown = left || 99;
          main.write(left ? [BOARDS.record[0], BOARDS.record[1], `Homologation dans 00:00:${String(left).padStart(2, '0')}`] : ['RECORD HOMOLOGUÉ', BOARDS.record[1], `${count} caisses`]);
          if (!left) { show.say(['Record homologué.']); show.sound('horn', p.at(0, 3, 0), 0.8, 60, 1.6); }
        },
      };
    },
  },
  speeding: {
    room: [12, 6], far: 46, sign: null,
    build(p) {
      const main = p.board(BOARDS.speeding, 0, 0, 9.5, 3.8, { lift: 2.2, light: true, weight: 170 });
      let shown = 0, wait = 0;
      return {
        step(show, dt) {
          if (main.down) return true;
          const speed = Math.round(show.truck.speed.length() * 3.6);
          if ((wait -= dt) > 0 || speed === shown) return;
          [shown, wait] = [speed, 0.12];
          main.write([BOARDS.speeding[0], `Votre vitesse : ${speed} km/h`]);
        },
      };
    },
  },
  museum: {
    room: [17, 10], sign: [0, -5, 3.2, 1.5],
    build(p) {
      const cards: Board[] = [], plinth = (right: number, title: string, price: string) => { stand(p, 'box', right, 0, 1, [2, 0.9, 2], { color: PLASTER, density: 60, sound: 'rock' }); cards.push(p.board(['Sans titre, 2026', title, price], right, -1.2, 2.1, 0.85, { lift: 0.55 })); };
      const top = 0.9, block = (right: number, up: number, ahead: number, yaw: number) => stand(p, 'box', right, up, ahead, [1, 0.45, 0.45], { color: 0x9b9a95, density: 200, sound: 'rock', yaw });
      plinth(-6, 'Trois parpaings et une chaise de jardin', '480 000 €');
      block(-6, top, 1, 0.1); block(-6, top + 0.45, 1, 1.4); block(-6, top + 0.9, 1, 0.5); stand(p, 'chair', -6, top + 1.35, 1, 1.25, { color: 0xf4f4f0, yaw: 0.6, density: 30 });
      plinth(-2, 'Pneu contemplant un cône', '1 150 000 €');
      stand(p, 'kit:cone', -2.4, top, 1, 1.3, { density: 40, sound: 'jerrycan' }); stand(p, 'tire', -1.55, top, 1, 1.35, { yaw: 1.2, density: 60, sound: 'tire' });
      plinth(2, 'Bidon, mais debout', '725 000 €');
      stand(p, 'barrel', 2, top, 1, 1.05, { density: 45, sound: 'barrel' }); stand(p, 'jerrycan', 2, top + 0.98, 1, 1.5, { density: 80, sound: 'jerrycan', yaw: 0.8 }); stand(p, 'duck', 2, top + 1.73, 1, 0.45, { density: 40 });
      plinth(6, 'Toilettes occupées', '2 300 000 €');
      stand(p, 'cabin', 6, top, 1, 2.4, { density: 28, sound: 'jerrycan' });
      return { need: 2, wait: 2.6, wreck: () => cards.forEach((card) => card.write(['Sans titre, 2026', 'Installation contemporaine', '1 200 000 €'])) };
    },
  },
  inspection: {
    room: [13, 16], far: 24, sign: null,
    build(p) {
      const [w, d, h, t] = [6.4, 9, 3.4, 0.12], shed = { color: 0xd9dcd8, density: 90, sound: 'metal' as const }, trim = { color: 0x2c5aa0, density: 90, sound: 'metal' as const };
      for (const side of [-1, 1]) for (let k = 0; k < 4; k++) stand(p, 'box', side * (w / 2), 0, (k - 1.5) * (d / 4), [t, h, d / 4 - 0.03], k % 2 ? shed : trim);
      for (let k = 0; k < 4; k++) stand(p, 'box', 0, h, (k - 1.5) * (d / 4), [w + 0.5, 0.14, d / 4 - 0.03], shed);
      for (const side of [-1, 1]) { stand(p, 'box', side * 2.3, 0, 0.6, [0.35, 2.7, 0.45], { color: 0xe0a21a, density: 200, sound: 'metal' }); stand(p, 'box', side * 1.9, 0.02, 0.6, [0.9, 0.12, 3], { color: 0xe0a21a, density: 200, sound: 'metal' }); }
      for (let k = 0; k < 4; k++) p.pile.add({ look: 'tire', scale: vec(1.35), at: p.at(-2.5, (k + 0.5) * lookOf('tire').size.z * 1.35, -2.9), turn: LAID, density: 60, sound: 'tire', bounce: 0.6 });
      stand(p, 'box', 2.6, 0, -2.6, [0.7, 1.1, 1.5], { color: 0xb3261e, density: 120, sound: 'metal' });
      stand(p, 'jerrycan', 2.6, 1.1, -2.9, 1.2, { density: 80, sound: 'jerrycan' }); stand(p, 'barrel', 2.5, 0, 3.4, 1.05, { density: 45, sound: 'barrel' });
      p.board(BOARDS.inspection, 0, -d / 2 - 0.35, 5.6, 1.3, { lift: h + 0.16 });
      cones(p, [[-4, -6.4], [4, -6.4], [-4, 6], [4, 6]]);
      return { need: 4 };
    },
  },
  pleading: {
    room: [16, 14], far: 176, sign: null,
    build(p) {
      PLEAS.forEach((lines, k) => { const at = p.beside(14 + k * 30, 4.4); p.board(lines, at.right, at.ahead, 3, 1.4); });
      const count = pyramid(p, { wide: 8, deep: 6, levels: 6, density: 20 });
      return { mark: 1, need: Math.ceil(count * 0.06) };
    },
  },
  'five-hundred': {
    room: [24, 15], far: 38, sign: [9.4, -6.6, 3.4, 1.6],
    build(p) {
      pyramid(p, { wide: 11, deep: 11, levels: 11, density: 11 }); // nineteen tonnes would stop anybody
      return { need: 25 };
    },
  },
  gold: {
    room: [12, 10], sign: [6.2, -5.4, 3, 1.5],
    build(p) { pyramid(p, { look: 'goldcrate', wide: 5, deep: 3, levels: 5, density: 70 }); cones(p, corners(5.6, 3)); },
  },
  tiny: {
    room: [20, 20], far: 28, sign: [6, -9.4, 3.6, 1.7, { yellow: true }],
    build(p) {
      const one = stand(p, 'crate', 0, 0, 0, 0.32, { density: 45, mark: 1 }), ring: [number, number][] = [];
      for (let k = 0; k < 32; k++) { const a = (k / 32) * Math.PI * 2; ring.push([Math.sin(a) * 9, Math.cos(a) * 9]); }
      cones(p, ring);
      for (let k = 0; k < 14; k++) { const a = ((k + 0.5) / 14) * Math.PI * 2, [right, ahead] = [Math.sin(a) * 6, Math.cos(a) * 6]; stand(p, 'barrier', right, p.ground(right, ahead), ahead, 1.05, { yaw: -a, density: 40, sound: 'metal' }); }
      // Small enough to go under the vehicle.
      return { mark: 1, need: 1, step: ({ truck }) => one.moved || Math.hypot(truck.at.x - one.at.x, truck.at.z - one.at.z) < 1.5 };
    },
  },
  runaway: {
    room: [12, 10], far: 34, sign: [6, -5.4, 3, 1.5],
    build(p) {
      const crates: Piece[] = [];
      for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) crates.push(stand(p, 'crate', (i - 1.5) * 2.3, 0, (j - 1) * 1.7, CRATE, { yaw: Math.PI / 2, density: 45 }));
      const hops = crates.map(() => p.roll());
      let scared = false;
      return {
        wait: 0.8,
        step(show, dt) {
          const { truck } = show;
          let caught = false;
          for (const [k, one] of crates.entries()) {
            const { body } = one;
            if (!body) continue;
            const dx = one.at.x - truck.at.x, dz = one.at.z - truck.at.z, d = Math.hypot(dx, dz);
            if (d < truck.half.z + 1.4 && truck.speed.length() > 2) caught = true;
            if (d > 26 && !scared || show.time < 0.5) continue;
            if (d < 26) scared = true;
            show.pile.free(one);
            // They hop, each at its own pace, a little faster than a cautious driver.
            hops[k] -= dt;
            if (hops[k] > 0 || d > 60 || show.wrecked > 6) continue;
            hops[k] = 0.42 + 0.3 * p.roll();
            const m = body.mass(), aside = (p.roll() - 0.5) * 1.1, [x, z] = [dx / d, dz / d], pace = Math.min(15, 5 + 150 / (d + 6));
            body.setLinvel({ x: (x + z * aside) * pace, y: 3.4 + 1.2 * p.roll(), z: (z - x * aside) * pace }, true);
            body.applyTorqueImpulse({ x: z * m * 0.4, y: aside * m * 0.3, z: -x * m * 0.4 }, true);
          }
          return caught;
        },
      };
    },
  },
  inverted: {
    room: [14, 9], sign: [5.6, -4, 3, 1.5],
    build(p) { pyramid(p, { wide: 1, deep: 1, levels: 5, upside: true }); return { need: 6 }; },
  },
  early: {
    room: [12, 10], far: 40, sign: [6.2, -5.4, 3, 1.5],
    build(p) {
      pyramid(p, { wide: 5, deep: 3, levels: 5 });
      let gone = false;
      return {
        wait: 1.6,
        step(show) {
          const middle = p.at(0, 1.4, 0), way = middle.clone().sub(show.truck.at), d = way.length() - 3 - show.truck.half.z, closing = way.normalize().dot(show.truck.speed);
          if (gone || closing < 4 || d / closing > 1) return;
          gone = true;
          show.pile.loosen();
          for (const { body, at, mark } of show.pile.pieces) if (body && mark) {
            const out = at.clone().sub(middle).setY(0).normalize(), m = body.mass();
            body.applyImpulse({ x: out.x * m * (6 + 9 * p.roll()), y: m * (9 + 9 * p.roll()), z: out.z * m * (6 + 9 * p.roll()) }, true);
            body.applyTorqueImpulse({ x: (p.roll() - 0.5) * m * 3, y: (p.roll() - 0.5) * m * 3, z: (p.roll() - 0.5) * m * 3 }, true);
          }
          show.sound('blast', middle, 1.3, 120);
          show.burst(middle, 90, 9, 7, p.sand);
          return true;
        },
      };
    },
  },
  giant: {
    room: [14, 12], sign: [6.6, -5, 2.6, 1.3],
    build(p) {
      const box = lookOf('crate').size, large = 4.4 / box.y, big = stand(p, 'crate', 0, 0, 0, large, { yaw: Math.PI / 2, density: 3, mark: 1 }), small: Piece[] = [];
      for (let k = 0; k < 100; k++) small.push(p.pile.add({ look: 'crate', scale: vec(0.75), at: p.at(0, -5, 0), density: 45, bare: true }));
      const at = new THREE.Vector3(), v = new THREE.Vector3();
      return {
        need: 1, wait: 1.8,
        step(show) {
          if (!big.moved || big.gone) return;
          const { x, y, z } = big.body?.linvel() ?? { x: 0, y: 0, z: 0 };
          show.pile.vanish(big);
          for (const [k, one] of small.entries()) show.pile.release(one, at.copy(big.at).add(v.set((k % 10 - 4.5) * 0.95, (Math.floor(k / 20) - 2) * 0.75, (Math.floor(k / 10) % 2 - 0.5) * 1.6)), v.set(x * 0.5 + (p.roll() - 0.5) * 9, y + 6 * p.roll(), z * 0.5 + (p.roll() - 0.5) * 9));
          show.sound('crack', big.at, 1, 40);
        },
      };
    },
  },
  sick: { room: [6, 5], sign: [0, 0, 3.4, 1.6, { hand: true }], build: () => ({ step: (show) => show.main?.down }) },
};
/** Heavy and wet: cake, or worse. */
const SLOPS: Matter = { ...MUD, size: [0.16, 0.5], life: [0.6, 1.5], grow: 1.6, opacity: 0.9 };

/** The same pyramid once Gilbert has had enough: straps, then concrete. */
export function reinforced(p: Plot, concrete: boolean): Play {
  const { x, y, z } = crate();
  if (concrete) {
    for (let k = 0; k < 4; k++) for (let i = 0; i < 5 - k; i++) for (let j = 0; j < 3 - (k >> 1); j++) stand(p, 'box', (i - (4 - k) / 2) * (z + 0.05), k * y, (j - (2 - (k >> 1)) / 2) * (x + 0.04), [z, y, x], { color: new THREE.Color(0xa3a29c).multiplyScalar(0.92 + 0.16 * p.roll()), density: 300, sound: 'rock', mark: 1 });
  } else {
    pyramid(p, { wide: 5, deep: 3, levels: 5, density: 130 });
    for (const side of [-1, 1]) for (let k = 0; k < 6; k++) stand(p, 'box', side * 5.1, k * 0.42, 0, [0.9, 0.42, 2.8], { color: p.sand.clone().lerp(new THREE.Color(0x8d8468), 0.5).multiplyScalar(0.9 + 0.2 * p.roll()), density: 210, sound: 'bush' });
    for (let k = 0; k < 3; k++) stand(p, 'box', (k - 1) * 2.5, 0, -2.1, [2.3, 0.9, 0.7], { color: 0xb3b1aa, density: 260, sound: 'rock' });
  }
  return {};
}

export const work = (id: SetId): Work => WORKS[id];
