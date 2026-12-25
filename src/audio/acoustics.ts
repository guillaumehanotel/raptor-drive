import type { Maker } from './engine';
import { clamp, Filter, lerp } from './math';

/** Where the ears are, seen from the vehicle. */
export interface Place {
  front: number; // 0 = behind it, 1 = in front
  distance: number; // m
  pan: number; // -1 = on the left of the ears, 1 = on their right
  cabin: number; // 0 = in the open, 1 = metal and glass all around
  hidden: number; // 0..1, behind a dune or a wall
}

/** Share of each track behind and in front of the vehicle: exhaust and its low notes, then what breathes and turns under the bonnet. */
const PIPES = [1, 0.55], BAY = [1, 2.3], BODY = [1, 2.4];
const SHADOW = [14000, 1700]; // Hz: from the front, the body of the vehicle keeps the sharp notes of the exhaust
/** Inside, everything goes through the bulkhead, and the box of the cabin booms at a note of its own. */
const INSIDE = { pipes: 0.75, bay: 1.7, body: 1.3, wall: 620, bulkhead: 1450, boom: 95, booming: 0.8 };
const GROUND = { share: 0.3, delay: 2 / 340, nearest: 3, dull: 4500 }; // the echo of the ground, for ears 2 m high and an engine at 50 cm
const AIR = { near: 14000, half: 14, least: 1500 }; // Hz left after the air, m
const SCREEN = { hz: 480, share: 0.5 }; // what goes round an obstacle
const LINE = 1 << 10; // samples, the longest echo

/** Turns the tracks of an engine into what two ears hear from their place. */
export class Acoustics {
  left = 0;
  right = 0;
  private readonly tail: Filter[];
  private readonly wall: Filter[];
  private readonly bulkhead: Filter[];
  private readonly boom: Filter[];
  private readonly air: Filter[];
  private readonly echo = [new Float32Array(LINE), new Float32Array(LINE)];
  private readonly dull = new Float64Array(2);
  private readonly dulled: number;
  private at = 0;
  private late = 0; // samples
  private whole = 1; // share of the sound that no obstacle stops

  constructor(private readonly rate: number) {
    const pair = (hz: number, q: number) => [new Filter(rate, hz, q), new Filter(rate, hz, q)];
    this.tail = pair(SHADOW[0], 0.6);
    this.wall = pair(INSIDE.wall, 0.6);
    this.bulkhead = pair(INSIDE.bulkhead, 0.6);
    this.boom = pair(INSIDE.boom, 0.9);
    this.air = pair(AIR.near, 0.6);
    this.dulled = 1 - Math.exp((-2 * Math.PI * GROUND.dull) / rate);
  }

  /** Now and then: what moves slowly. */
  aim({ front, distance, hidden }: Place): void {
    const far = clamp(AIR.near / (1 + distance / AIR.half), AIR.least, AIR.near);
    for (const f of this.tail) f.set(SHADOW[0] * (SHADOW[1] / SHADOW[0]) ** front, 0.6);
    for (const f of this.air) f.set(far * (SCREEN.hz / far) ** hidden, 0.6);
    this.late = Math.min(LINE - 2, (GROUND.delay / Math.max(GROUND.nearest, distance)) * this.rate);
    this.whole = lerp(1, SCREEN.share, hidden);
  }

  /** Sample `i` of these tracks, as loud as `gain`, into `left` and `right`. */
  hear(maker: Maker, i: number, gain: number, { front, distance, pan, cabin }: Place): void {
    const { tail, air, echo, dull, whole } = this, { pipes, bay, body } = maker;
    const pipe = lerp(PIPES[0], PIPES[1], front), under = lerp(BAY[0], BAY[1], front), metal = lerp(BODY[0], BODY[1], front);
    tail[0].run(pipes[0][i] * gain);
    tail[1].run(pipes[1][i] * gain);
    const l = tail[0].low * pipe + (bay[0][i] * under + body[0][i] * metal) * gain, r = tail[1].low * pipe + (bay[1][i] * under + body[1][i] * metal) * gain;
    // Left and right swap from the front, melt into one from the side, and with the distance.
    const middle = (l + r) / 2, side = ((l - r) / 2) * (1 - 2 * front) / (1 + Math.max(0, distance - 7) / 10);
    const sound = this.at = (this.at + 1) & (LINE - 1), back = sound - this.late, whole0 = Math.floor(back), part = back - whole0;
    for (let c = 0; c < 2; c++) {
      let y = (c ? middle - side : middle + side) * (1 + (c ? pan : -pan));
      const line = echo[c];
      line[sound] = y;
      dull[c] += this.dulled * (line[whole0 & (LINE - 1)] * (1 - part) + line[(whole0 + 1) & (LINE - 1)] * part - dull[c]);
      y += GROUND.share * dull[c];
      if (cabin > 0.001) y = lerp(y, this.inside(c, pipes[c][i] * gain, bay[c][i] * gain, body[c][i] * gain), cabin);
      air[c].run(y * whole);
    }
    this.left = air[0].low;
    this.right = air[1].low;
  }

  private inside(c: number, pipes: number, bay: number, body: number): number {
    const wall = this.wall[c], bulkhead = this.bulkhead[c], boom = this.boom[c];
    wall.run(pipes * INSIDE.pipes);
    bulkhead.run(bay * INSIDE.bay + body * INSIDE.body);
    const y = wall.low + bulkhead.low;
    boom.run(y);
    return y + INSIDE.booming * boom.band;
  }
}
