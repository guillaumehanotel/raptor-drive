import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Act } from '../folk/acts';
import type { Gait, Life, Person, Stop } from '../folk/crowd';
import type { Thing, Who } from '../folk/species';
import { floorMaterial } from '../architecture/ground';
import { SKY } from '../sky';
import { FAR_LIGHT } from '../skyline';
import type { Mood } from '../architecture/material';
import { Builder, type Look, type P3 } from '../architecture/mesh';
import { paced, rows as inTurn } from '../architecture/pace';
import { Model } from '../architecture/model';
import { BLOCKS, GROVES, PLANT } from './blocks';
import { RING, SPRAYS, THREADS } from './collector';
import { crops, crowded, within, type Plot } from './crops';
import { Ensemble, fetchAll, fetchModel } from './ensemble';
import { HOUSES } from './houses';
import { approach, APPROACHES, CANAL, COURT, field, FIELDS, floorLevel, HILL, HOLDS, lane, LANES, SEATS, SHARP, streetLevel, tall, townLand, watered, WAY } from './plan';
import { layFloor } from './sculptor';
import { halos } from './halos';
import { shafts } from './shafts';
import { canalBed, STREET, streetWater } from './street';
import { threads } from './threads';

/** The horizon of the first hours, and the sky of noon. */
const PEACH = new THREE.Color(0xffc8a2), PALE = new THREE.Color(0xe9eff2);
/** The street of the Clock, with what one sees from it: the collector, the ring, the hill and the plain. */
export class Quarter extends Ensemble {
  /** Who lives in each house, in the order of its file: `seat` in src/lore/people.ts. */
  readonly seated = new Map<string, Person[]>();
  static async open(mood: Mood, world: RAPIER.World): Promise<Quarter> {
    const self = new Quarter(mood, world, townLand), town = new THREE.Group();
    const floor = new THREE.Mesh(await layFloor('street'), floorMaterial(mood, { paving: 'flags', stone: 0xb98a72, earth: 0xc99664, trodden: true }));
    floor.receiveShadow = true;
    self.group.add(floor, town);
    const { attributes, index } = floor.geometry;
    await self.pave(attributes.position.array, index!.array);
    const bed = await paced(canalBed);
    self.stop(RAPIER.ColliderDesc.trimesh(bed.position, bed.index).setFriction(0.9));
    const water = new Builder(false, 0);
    await paced(() => streetWater(water));
    self.group.add(new Model(water, mood, self.materials).group);

    const away = Object.keys(STREET), ids = Object.keys(HOUSES).filter((id) => SEATS.has(id));
    const seated = async (id: string) => {
      const seat = SEATS.get(id)!, house = await HOUSES[id]();
      await self.part(id, new THREE.Vector3(seat.x, seat.y, seat.z), seat.yaw, { reach: seat.w * 0.5 });
      self.seated.set(id, self.settle(house.folk ?? [], seat, seat.yaw));
    };
    const zero = new THREE.Vector3();
    await Promise.all([
      ...ids.map((id) => seated(id).catch((error) => console.warn(id, error))),
      ...away.map((id) => self.part(`street.${id}`, zero, 0, { sharp: SHARP.includes(id), ...(id === 'roadside' && { lit: false, cell: 130 }) }).catch((error) => console.warn(id, error))),
      self.passers(), self.wake(),
      self.monument(town), self.ring(town), self.hill(),
    ]);
    return self;
  }

  /** Those who go up and down the street on their business, and the scenes one reads from the wheel: each has its small story. */
  private passers(): void {
    type Place = readonly [s: number, off: number];
    /** m over the floor of the street, then what they do there. */
    type Halt = [s: number, off: number, act?: Act, time?: number, holds?: Thing, up?: number, gait?: Gait];
    const at = ([s, off]: Place, up = 0): [number, number, number] => { const [x, z] = WAY.beside(s, off); return [x, z, floorLevel(s, off) + up]; }, point = (to: Place): [number, number] => { const [x, z] = WAY.beside(...to); return [x, z]; };
    const live = (life: Life): Person => { const one = this.crowd.add(life); this.folk.push(one); return one; };
    // The street turns and climbs: a halt every 2.5 m on the way, so that they do both.
    const go = (who: Who, halts: Halt[], pace = 0.85, more: Partial<Life> = {}): Person => {
      const stops: Stop[] = [];
      halts.forEach(([s, off, act, time = 0, holds, up = 0, gait], k) => {
        const [s0, off0, , , , up0 = 0] = halts[(k + halts.length - 1) % halts.length], n = k || halts.length > 2 ? Math.max(1, Math.ceil(Math.hypot(s - s0, off - off0) / 2.5)) : 1, way: Stop[] = [];
        for (let i = 1; i < n; i++) { const f = i / n; way.push({ at: at([s0 + (s - s0) * f, off0 + (off - off0) * f], up0 + (up - up0) * f), gait }); }
        // What leads back to the first halt comes last.
        const here: Stop = { at: at([s, off], up), act, time, holds, gait };
        if (k) stops.push(...way, here); else { stops.push(here); first = way; }
      });
      return live({ who, pace, level: true, stops: [...stops, ...first], ...more });
    };
    let first: Stop[] = [];
    const be = (who: Who, place: Place, act: Act, toward: Place, { holds, up = 0, seat, ...more }: Partial<Life> & { holds?: Thing; up?: number; seat?: number } = {}): Person => live({ who, level: true, stops: [{ at: at(place, up), face: point(toward), act, holds, seat }], ...more });
    const DAY: [number, number] = [7, 19.6], EARLY: [number, number] = [5.6, 12.9], LATE: [number, number] = [10.5, 23.4], NIGHT: [number, number] = [19.3, 6.6];
    // At the top of the twenty-two steps, she sweeps the landing down on whoever comes up.
    be('onion.3', [51.4, 15.2], 'sweep', [50.4, 9], { holds: 'broom', up: 3.74, hours: DAY });

    // The bread: one is served, one counts, a little one has already smelt it.
    be('aubergine.1', [33.55, 3.85], 'take', [34.4, 5], { hours: [5.6, 19.4] });
    be('potato.1', [32.45, 3.75], 'stand', [33.7, 4.0], { holds: 'basket', hours: [5.8, 19] }); be('pear.3', [31.75, 3.25], 'cheer', [34, 4.4], { hours: [6.6, 18.4] }); be('carrot.5', [31.35, 4.1], 'talk', [32.45, 3.8], { holds: 'cane', bow: 0.2, hours: EARLY });

    // Under the cloths, the game that has lasted eleven years.
    be('potato.4', [16.2, -2.54], 'chat', [16.2, -4], { seat: 0.43, hours: [6, 22] }); be('garlic.2', [16.2, -4.08], 'sit', [16.2, -3], { seat: 0.43, hours: [6, 22] }); be('onion.4', [17.3, -3.2], 'laugh', [16.2, -3.3], { hours: DAY });

    // Hopscotch: from root to root, and the one who is always next.
    go('pear.1', [[66.0, -0.7], [69.3, -0.7, 'cheer', 2.2, undefined, 0, 'hop'], [68.8, -1.75], [65.4, -1.6, 'stand', 2.5]], 0.75, { hours: DAY });
    be('pear.4', [67.5, -2.0], 'laugh', [67.6, -0.7], { hours: DAY }); be('tomato.3', [65.0, 0.25], 'cheer', [67.4, -0.6], { size: 0.72, hours: DAY }); be('beet.4', [69.9, -0.1], 'watch', [67.5, -0.7], { size: 0.7, hours: DAY });

    // The square. The old onion tells the evening of the cut again; two know it by heart, one is hearing it for the first time.
    // Far from the axis of a street that turns, a metre along it is not a metre.
    const about = ([s, off]: Place) => { const [x0, z0] = WAY.beside(s - 0.5, off), [x1, z1] = WAY.beside(s + 0.5, off), long = Math.hypot(x1 - x0, z1 - z0); return (a: number, r: number): Place => [s + (r * Math.cos(a)) / long, off + r * Math.sin(a)]; };
    const tree: Place = [69.1, -13.6], byTree = about(tree), bench = (a: number, r = 1.72): Place => byTree(a, r);
    be('onion.3', bench(0.95), 'chat', bench(0.95, 4), { seat: 0.49, hours: [6, 21.5] }); be('garlic.4', bench(1.55), 'sit', bench(1.35, 4), { seat: 0.49, hours: [6, 21.5] }); be('leek.3', bench(0.3), 'sit', bench(0.5, 4), { seat: 0.49, hours: DAY });
    be('pear.2', bench(1.0, 3.05), 'stand', bench(0.95), { hours: DAY }); be('carrot.2', bench(1.42, 3.2), 'watch', bench(1.1), { size: 0.66, hours: DAY });
    // On the rim of the fountain, gossip with the boots off the ground; one fills his bucket and hears all of it.
    const basin: Place = [77.1, -15.5], byBasin = about(basin), rim = (a: number, r = 2.02): Place => byBasin(a, r);
    be('beet.2', rim(1.95), 'chat', rim(1.95, 4), { seat: 0.645, hours: [6.4, 22] }); be('tomato.1', rim(2.5), 'sit', rim(2.35, 4), { seat: 0.645, hours: [6.4, 22] });
    be('pumpkin.2', rim(0.95, 2.55), 'stand', basin, { holds: 'bucket', hours: DAY }); be('mushroom.1', rim(1.5, 3.4), 'haggle', rim(1.95), { hours: DAY });
    // Asleep against the low wall, hat on, since noon.
    be('potato.5', [63.95, -17.4], 'doze', [68, -17], { hours: [9, 19] });
    // Three run round the tree, and none remembers who started.
    const round = Array.from({ length: 9 }, (_, k): Halt => { const [s, off] = bench(k * 0.698 + 2.2, 4.3); return [Math.max(65.2, s), off]; }), chased = go('pear.5', round, 1.9, { gait: 'run', hours: DAY });
    live({ who: 'garlic.5', after: chased, behind: 1.5, gait: 'run', size: 0.66, hours: DAY, stops: [{ at: at(tree) }] });

    // A jar too heavy for one goes from the well of the fountain-maker to the fountain, over the planks.
    const PLANK = 0.13, load = go('carrot.3', [[90, 2.75, 'haul', 1, 'yoke'], [71, 2.6], [68.1, 0.6], [68, -3.0], [68, -3.7, undefined, 0, undefined, PLANK], [68, -6.6, undefined, 0, undefined, PLANK], [68, -8.2], [73.4, -11.6, 'haul', 9], [78.6, -10.6], [79, -8], [79, -6.6, undefined, 0, undefined, PLANK], [79, -3.7, undefined, 0, undefined, PLANK], [79, -2.6], [82, 2.4], [96, 2.8, 'haul', 6]], 0.62, { gait: 'haul', size: 1.12, hours: [6.3, 20] });
    live({ who: 'leek.5', after: load, behind: 1.5, gait: 'haul', size: 1.05, hours: [6.3, 20], stops: [{ at: at([92, 2.75]) }] });

    // Two tables before the tavern: water of the red rock, water of the black one.
    const seatAt = (table: Place, turn: number, a: number): Place => [table[0] + 0.74 * Math.cos(a + turn), table[1] + 0.74 * Math.sin(a + turn)], T1: Place = [70.6, 3.5], T2: Place = [74.4, 3.75];
    be('aubergine.4', seatAt(T1, 0, 0.4), 'sip', T1, { seat: 0.37, holds: 'cup', hours: LATE }); be('pumpkin.4', seatAt(T1, 0, 2.3), 'chat', T1, { seat: 0.37, hours: LATE });
    be('garlic.3', seatAt(T2, 1, 0.4), 'chat', T2, { seat: 0.37, hours: LATE }); be('tomato.4', seatAt(T2, 1, 4.4), 'sip', T2, { seat: 0.37, holds: 'cup', hours: LATE });

    // At the plant seller’s, whoever has just grown their first leaf chooses a pot.
    be('leek.4', [86.2, 4.75], 'offer', [85.4, 2.9], { hours: DAY }); be('mushroom.3', [85.0, 2.75], 'scoff', [86.2, 4.6], { hours: DAY }); be('pear.3', [85.75, 2.6], 'take', [86.2, 4.6], { size: 0.92, hours: DAY });

    // Under the cloths of the market, a third one has been the judge of the same bargain since Monday.
    be('aubergine.5', [88.2, -7.55], 'haggle', [89.35, -7.5], { hours: DAY }); be('potato.5', [89.4, -7.5], 'scoff', [88.2, -7.55], { hours: DAY }); be('onion.1', [88.8, -8.15], 'laugh', [88.8, -7], { holds: 'cane', size: 0.92, hours: DAY });

    // Before the heat: what fell in the night goes to the market, and whoever sweeps has the street for himself.
    const DAWN: [number, number] = [4.8, 9.8];
    go('pumpkin.3', [[61, 2.3, 'carry', 0, 'crate'], [84, 2.4, 'carry', 0, 'crate'], [87.9, -2.4, 'talk', 9], [64, -2.3]], 0.85, { hours: DAWN }); go('potato.5', [[98, 2.6, undefined, 0, 'basket'], [74, 2.4, undefined, 0, 'basket'], [60, 2.6, 'wave', 4], [80, -2.4]], 0.8, { hours: DAWN });
    go('carrot.5', [[75.5, -2.3, 'sweep', 26, 'broom'], [72.6, -2.2, 'sweep', 22, 'broom']], 0.5, { hours: [4.8, 8.6] });

    // The climb: a gardener in his beans and who asks him for some; two on the low wall under the lemon trees.
    const SOIL = 0.84;
    be('leek.1', [153.4, 8.15], 'tend', [153.6, 7], { up: SOIL, hours: [6, 19.8] }); be('onion.5', [153.9, 6.75], 'talk', [153.4, 8], { holds: 'basket', hours: DAY }); be('beet.1', [156.5, 9.05], 'till', [154.5, 9.1], { up: SOIL, holds: 'hoe', hours: DAY });
    be('mushroom.4', [133.3, 7.1], 'chat', [133.6, 4], { seat: 0.6, hours: DAY }); be('potato.2', [134.2, 7.1], 'sit', [133.9, 4], { seat: 0.6, hours: [6.2, 21] });

    // The daily rounds.
    go('tomato.5', [[43, 2.9, 'talk', 9, 'crate'], [58, 2.5, 'carry', 0, 'crate'], [84, 2.4, 'carry', 0, 'crate'], [99, 3.0, 'talk', 12], [70, -2.3], [50, -2.4]]);
    go('carrot.0', [[52.4, 3.7, 'stand', 6, 'letters'], [41, 2.4, 'carry', 0, 'letters'], [32, -1.9], [24, -2, 'wave', 4], [12, -1.7, 'talk', 8], [33, -2.3], [47, -2.3]], 1.25, { hours: [6.8, 20] });
    go('garlic.1', [[52, -2.3, 'stand', 3, 'basket'], [30, -2.2], [6, -2.2, 'talk', 9], [24, 2.6], [44, 2.5]], 0.8, { hours: [6, 21] });
    go('onion.2', [[105, 2.7, 'talk', 14, 'cane'], [116, -2.2, 'watch', 8], [96, -2.4]], 0.5, { bow: 0.24, hours: [6.5, 21.8] });
    go('leek.2', [[94.6, -2.4, 'sweep', 24, 'broom'], [92.4, -2.3, 'sweep', 20, 'broom']], 0.5, { hours: [5.5, 11.5] });
    go('aubergine.3', [[20, 2.7, 'stand', 4, 'parasol'], [48, 2.5], [62, -2.4, 'watch', 10], [34, -2.4]], 0.6, { hours: [9.5, 18.6] });

    // Toward the tower: hats, baskets and shades, that make the end of the street go on.
    const walk = (who: Who, from: number, to: number, off: number, holds?: Thing, pace = 0.75, back = off, hours: [number, number] = [6.2, 20.6]) => go(who, [[from, off, undefined, 0, holds], [to, off], [to + Math.sign(to - from), (off + back) / 2, 'stand', 3], [to, back], [from, back]], pace, { hours });
    // Nobody walks at noon who can help it.
    const FRESH: [number, number] = [5.6, 11.6], COOL: [number, number] = [14.4, 21.4];
    walk('aubergine.5', 101, 124, 0.9, 'basket', 0.7, -1.6, COOL); walk('garlic.2', 101.4, 124.4, 1.7, undefined, 0.7, -0.9, COOL); walk('potato.0', 118, 96, -1.9, 'crate', 0.8, 2.7);
    walk('tomato.2', 126, 166, 2.2, 'basket', 0.8, 0.8); walk('onion.1', 126.6, 166.6, 3.0, undefined, 0.8, 1.6); walk('beet.0', 160, 128, -0.8, 'parasol', 0.6, -1.9, [9, 19]); walk('carrot.4', 146, 112, 0.4, undefined, 0.75, -1.7, FRESH);
    walk('pumpkin.1', 138, 176, 1.2, undefined, 0.7, 4.2); walk('leek.5', 172, 134, 3.6, 'watering', 0.75, -1.2, FRESH); walk('garlic.0', 178, 140, -0.4, 'basket', 0.8, 2.4); walk('mushroom.2', 181, 150, 2.6, undefined, 0.7, 5.0);
    walk('potato.3', 134, 114, 1.6, 'cane', 0.5, -0.4); walk('tomato.1', 182, 156, 4.2, 'basket', 0.8, 0.2); walk('aubergine.2', 152, 184, 0.2, 'parasol', 0.65, -2.6, [9, 19]);
    be('pumpkin.0', [171.2, 1.8], 'talk', [172.4, 1.4]); be('beet.5', [172.4, 1.3], 'laugh', [171.2, 1.8]); be('onion.0', [171.9, 0.4], 'stand', [171.8, 1.6], { holds: 'cane', hours: [6.4, 20.8] });
    be('carrot.1', [117.6, 0.6], 'talk', [118.7, 1.0], { hours: DAY }); be('mushroom.5', [118.7, 1.1], 'scoff', [117.6, 0.6], { holds: undefined, hours: DAY });

    // At the foot of the tower. `u` m to the right of who comes up, `r` m from the tower, `y` m over the sea of sand.
    const court = (u: number, r: number): Place => { const a = COURT.yaw + u / COURT.low.r, x = Math.sin(a) * r, z = Math.cos(a) * r, near = WAY.locate(x, z, 40); return near ? [near.s, near.off] : [195, 0]; };
    const there = (who: Who, u: number, r: number, y: number, act: Act, toward: Place, more: Parameters<typeof be>[4] = {}) => { const place = court(u, r); return be(who, place, act, toward, { ...more, up: y - floorLevel(...place) }); };
    const HIGH = COURT.low.y + 0.01, FLOOR = 20.06;
    // Those who have climbed watch those who climb.
    there('onion.4', -11.4, 64.75, HIGH, 'chat', court(-11, 80), { seat: 0.44, hours: DAY }); there('pumpkin.5', -10.5, 64.75, HIGH, 'sit', court(-11, 80), { seat: 0.44, hours: [6, 21.5] });
    there('garlic.3', 9.3, 65.05, HIGH, 'watch', court(7, 90), { hours: DAY }); there('tomato.0', 11.2, 64.75, HIGH, 'doze', court(11, 80), { seat: 0.44, hours: DAY });
    // Under them, what has fallen this morning, and the bath of the road.
    there('beet.4', -8.9, 64.5, FLOOR, 'offer', court(-8.6, 70), { size: 1.35, hours: DAY }); there('leek.0', -8.5, 67.3, FLOOR, 'take', court(-8.9, 64), { hours: DAY });
    // Two stalls of the forecourt, and who has been feeling the same melon for a while.
    be('carrot.3', [172.1, 12.75], 'offer', [172.3, 9], { size: 1.3, hours: DAY }); be('potato.1', [172.7, 10.2], 'haggle', [172.2, 12.8], { hours: DAY }); be('mushroom.0', [181.9, 12.6], 'stand', [181.5, 9], { size: 1.35, hours: DAY }); be('pear.2', [181.3, 10.3], 'watch', [182, 12.6], { size: 0.9, hours: DAY });
    // The bath of the road: two talk of the way, one has nothing left to say.
    be('pumpkin.2', [174.2, -12.8], 'sit', [174.4, -6], { seat: 0.5, hours: [6, 22.5] }); be('garlic.0', [175.5, -12.8], 'chat', [174.6, -6], { seat: 0.5, hours: [6.6, 22.5] }); be('mushroom.2', [177.1, -12.8], 'doze', [177, -6], { seat: 0.5, hours: [8, 22] });
    // Under the garden, the cobbler; before his arch, one foot bare.
    be('potato.3', [136.9, -14.9], 'stand', [136.6, -10], { hours: [6, 21.5] }); be('carrot.4', [137.4, -11.2], 'talk', [136.8, -14], { hours: DAY });
    // Who sells seeds, and who counts them.
    be('leek.3', [130.3, 6.25], 'offer', [130.2, 4], { size: 1.1, hours: DAY }); be('tomato.4', [130.6, 4.45], 'take', [130.3, 6], { hours: DAY });
    // The bench over the water, in the shade of the red cloth.
    be('aubergine.0', [139.7, -11.85], 'chat', [139.7, -6], { seat: 0.46, hours: DAY }); be('onion.3', [141.0, -11.85], 'laugh', [140.6, -6], { seat: 0.46, hours: DAY });

    // When the lamps are lit, whoever goes out takes theirs.
    walk('onion.4', 44, 88, 2.6, 'lantern', 0.6, -2.4, NIGHT); walk('beet.3', 104, 60, -2.3, 'lantern', 0.55, 2.5, NIGHT); walk('garlic.4', 14, 50, 2.6, 'lantern', 0.6, -2.3, NIGHT); walk('potato.2', 150, 118, 1.2, 'lantern', 0.6, -1.4, NIGHT); walk('aubergine.0', 128, 170, 2.4, 'lantern', 0.6, 0.6, NIGHT);
  }
  /** The collector, its terraces and its water. */
  private async monument(to: THREE.Group): Promise<void> {
    const foot = townLand(0, 0);
    const group = new THREE.Group();
    group.position.y = foot;
    for (const model of await Promise.all(['collector.trunk', 'collector.cups', 'collector.terraces.far'].map(fetchModel))) { const one = new Model(model, this.mood, this.materials); one.group.traverse((mesh) => { mesh.castShadow = false; }); group.add(one.group); }
    // The mist of the nearer falls with theirs: those of the forecourt, then those of the races over each terrace.
    const { yaw } = COURT, race = ([[8.6, 32.9], [5.9, 43.3], [0.4, 55.4]] as const).map(([y, z]) => ({ at: [Math.sin(yaw) * z, y, Math.cos(yaw) * z] as P3, wide: 1.7, tall: 2.6 }));
    group.add(threads(this.mood, THREADS, [...SPRAYS.map(({ at: [x, y, z], ...one }) => ({ ...one, at: [x, y - foot, z] as P3 })), ...race]));
    to.add(group);
  }
  /** What breathes in the first hours: the water of the canal, and the chimneys that have just been lit. */
  private wake(): void {
    const list: { at: P3; wide: number; tall: number; smoke?: boolean }[] = [];
    for (let s = 27; s < 147; s += 3.4) { const [x, z] = WAY.beside(s, CANAL.axis + 0.5 * Math.sin(s * 1.7)); list.push({ at: [x, floorLevel(s, 0) - 0.75, z], wide: 1.9 + 0.5 * Math.sin(s), tall: 1.7 + 0.4 * Math.sin(s * 2.3) }); }
    for (const [id, x, y, z] of [['bakery', 4.4, 4.7, -4.6], ['four-floors', -0.5, 9.4, -3.9], ['repose', -7.05, 4.2, -2.95], ['pot-house', 1.05, 3.9, -3]] as const) {
      const seat = SEATS.get(id);
      if (seat) list.push({ at: [seat.x + Math.cos(seat.yaw) * x + Math.sin(seat.yaw) * z, seat.y + y, seat.z - Math.sin(seat.yaw) * x + Math.cos(seat.yaw) * z], wide: 1.1, tall: 7, smoke: true });
    }
    this.breath = threads(this.mood, [], list, this.dawn);
    // The sun comes in over the bakery and between the roofs of its side.
    this.breath.add(shafts(this.mood, [[31, 1.5, 2.2], [37, -2.5, 1.6], [44, 0.5, 2.6], [52, -1, 1.8], [59, 1, 2.4], [69, -2, 2.8], [80, 0, 2.2], [93, -1, 3], [108, 0, 2.6], [124, 1, 3]].map(([s, off, wide]) => { const [x, z] = WAY.beside(s, off), { dx, dz } = WAY.at(s); return { at: [x, streetLevel(s) - 0.2, z] as const, street: [dx, 0, dz] as const, wide }; }), this.dawn));
    this.group.add(this.breath);
  }
  private async ring(to: THREE.Group): Promise<void> {
    const [bay, gate] = await Promise.all([Promise.all(['collector.bay', 'collector.bay.far'].map(fetchModel)), fetchModel('collector.gate')]), start = WAY.at(0), zero = Math.atan2(start.x, start.z), places: THREE.Matrix4[] = [], up = streetLevel(0) - 0.1;
    for (let k = 1; k < RING.bays; k++) { const a = zero + (k / RING.bays) * Math.PI * 2; places.push(new THREE.Matrix4().makeRotationY(a).setPosition(Math.sin(a) * RING.r, up, Math.cos(a) * RING.r)); }
    // The same stones to the skyline: the lightest model would be a wall without any, beside others that have theirs.
    this.throng.add([bay[0], bay[1], bay[1]], places);
    const own = new Model(gate, this.mood, this.materials);
    own.group.position.set(Math.sin(zero) * (RING.r + 3), up, Math.cos(zero) * (RING.r + 3)); own.group.rotation.y = zero;
    to.add(own.group);
    own.solidify(this.world);
    this.others.push(own);
  }
  /** The houses one never goes into, on both sides of the street first, one row over the other, then all over the hill, then in the hamlets of the plain. */
  private async hill(): Promise<void> {
    const [models, groves, hold] = await Promise.all([Promise.all(BLOCKS.map((_, k) => fetchAll(`blocks.${k}`))), Promise.all(GROVES.map((_, k) => fetchAll(`groves.${k}`))), fetchAll('collector.hold')]);
    const houses: THREE.Matrix4[][] = BLOCKS.map(() => []), greens: THREE.Matrix4[][] = GROVES.map(() => []), walls: THREE.Matrix4[] = [], dice = new Builder(true).reseed(41), up = new THREE.Vector3(0, 1, 0), TAU = Math.PI * 2;
    const TILE = 16, taken = new Map<number, [x: number, z: number, wide: number][]>(), tile = (x: number, z: number) => Math.floor(x / TILE) * 4096 + Math.floor(z / TILE);
    /** (By squares: there are a thousand houses, and somebody may be driving. A house and its room are less than a square.) */
    const clear = (x: number, z: number, wide: number) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const [a, c, w] of taken.get(tile(x + i * TILE, z + j * TILE)) ?? []) if (Math.hypot(a - x, c - z) <= w + wide) return false; return true; };
    /** m from the axis within which the street and its rows decide. */
    const OWN = 62, near = (x: number, z: number, reach: number) => (Math.abs(x) > 130 || z > -10 ? null : WAY.locate(x, z, reach));
    const set = (list: THREE.Matrix4[], x: number, y: number, z: number, yaw: number, size: number, tall = 1) => list.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(up, yaw), new THREE.Vector3(size, size * tall, size)));
    /** Each plant on the ground of its own place. */
    const plant = (kind: number, x: number, z: number, size = 1, lift = 0) => set(greens[kind], x, townLand(x, z) + lift - 0.05, z, dice.random() * TAU, size, dice.between(0.9, 1.15));
    /** A house, its floor over the highest corner of its place: the wall of its terrace goes down to the ground by itself. */
    const build = (kind: number, x: number, z: number, yaw: number, size: number, lift: number) => {
      let high = -1e3;
      for (const [u, v] of [[-5, 1], [5, 1], [-5, -8], [5, -8], [0, -4]]) high = Math.max(high, townLand(x + (u * Math.cos(yaw) + v * Math.sin(yaw)) * size, z + (v * Math.cos(yaw) - u * Math.sin(yaw)) * size));
      set(houses[kind], x, high + lift, z, yaw, size, dice.between(0.96, 1.08));
      const hx = x - Math.sin(yaw) * 4 * size, hz = z - Math.cos(yaw) * 4 * size, near = taken.get(tile(hx, hz));
      if (near) near.push([hx, hz, 6 * size]); else taken.set(tile(hx, hz), [[hx, hz, 6 * size]]);
    };
    // Never twice the same one side by side.
    let bag: number[] = [];
    const next = (): number => { if (!bag.length) { bag = BLOCKS.map((_, k) => k); for (let k = bag.length - 1; k > 0; k--) { const j = Math.floor(dice.random() * (k + 1)); [bag[k], bag[j]] = [bag[j], bag[k]]; } } return bag.pop()!; };

    /** A house whose middle is `off` m from the axis at `s`; it looks at the street, or down it with `turn`. */
    const beside = (kind: number, s: number, off: number, lift: number, turn = 0, size = 1) => {
      const [x, z] = WAY.beside(s, off), [x1, z1] = WAY.beside(s, off - Math.sign(off)), yaw = Math.atan2(x1 - x, z1 - z) + turn;
      build(kind, x + Math.sin(yaw) * 4 * size, z + Math.cos(yaw) * 4 * size, yaw, size, lift);
    };
    // The houses at the top of the twenty-two steps are of the street.
    { const [x, z] = WAY.beside(50.6, 14.5); taken.set(tile(x, z), [[x, z, 3]]); }
    // The square is closed on both sides, and from behind.
    for (const [kind, s, off, lift, turn] of [[0, 55.6, -21, 1.4, -1.5], [9, 92.4, -23.5, 1.2, 1.5]] as const) beside(kind, s, off, lift, turn);
    // Row after row, each one looks over the roofs of the one before.
    for (const side of [1, -1]) for (const [row, off, lift] of [[0, 22.5, 1.9], [1, 34.5, 4.2], [2, 47, 6]] as const) {
      for (let s = row * 3 + 13; s < 186; s += 12.6) {
        const square = side < 0 && s > 50 && s < 99, climb = s > 119, own = off + (square ? 23 : climb ? -1.5 : 0) + dice.between(-0.8, 0.8);
        if (own > OWN + 6) continue;
        const [x, z] = WAY.beside(s, side * own);
        if (Math.hypot(x, z) < 60 || Math.hypot(x, z) > 235 || !clear(x, z, 5.4)) continue;
        // One in three looks down the street, at whoever comes up.
        const kind = next(), down = (Math.round(s / 12.6) + row) % 3 === 0 ? side * -1.2 : dice.between(-0.14, 0.14);
        beside(kind, s, side * own, climb ? lift * 0.45 : lift, down, dice.between(0.92, 1.05));
      }
    }
    // Between them, what drinks from the terraces: tall and dark against the walls, flowers at their feet.
    for (const side of [1, -1]) for (const off of [16.4, 28.4, 40.6, 53]) for (let s = 8 + (off % 5); s < 184; s += 5.4) {
      const square = side < 0 && s > 56 && s < 92, own = off + (square ? 24 : 0) + dice.between(-0.9, 0.9), at = s + dice.between(-1.6, 1.6), [x, z] = WAY.beside(at, side * own), roll = dice.random();
      if (off > 20 && !clear(x, z, 0.4)) continue;
      if (Math.hypot(x, z) < 52 || Math.hypot(x, z) > 243 || (off < 20 && !clear(x, z, -1.2)) || (off < 20 && at > 120)) continue;
      const kind = roll < 0.3 ? PLANT.cypress : roll < 0.45 ? PLANT.small : roll < 0.6 ? PLANT.orange : roll < 0.72 ? PLANT.palm : roll < 0.82 ? PLANT.poplar : roll < 0.92 ? PLANT.tree : PLANT.hedge;
      plant(kind, x, z, dice.between(0.78, 1.05));
    }

    // The hill: two rows to a terrace, one on the edge, that sees far, one against the next wall.
    const edges = [62, ...[...HOLDS].sort((a, b) => a - b), 240], some = () => [PLANT.tree, PLANT.tree, PLANT.cypress, PLANT.small, PLANT.poplar, PLANT.orange, PLANT.old, PLANT.palm][Math.floor(dice.random() * 8)];
    for (let k = 0; k + 1 < edges.length; k++) for (const r of [edges[k] + 7, edges[k + 1] - 7.5]) {
      const count = Math.floor((r * TAU) / 15);
      for (let n = 0; n < count; n++) {
        const a = ((n + dice.between(-0.16, 0.16)) / count) * TAU, far = r + dice.between(-1.2, 1.2), x = Math.sin(a) * far, z = Math.cos(a) * far, house = dice.random() < 0.74;
        if (near(x, z, OWN) || !clear(x, z, house ? 6 : 2)) continue;
        if (house) build(next(), x, z, a + dice.between(-0.2, 0.2), dice.between(0.86, 1.05), 0.5); else if (dice.random() < 0.3) plant(PLANT.rows, x, z); else for (let j = 0; j < 3; j++) plant(some(), x + dice.between(-4.5, 4.5), z + dice.between(-4.5, 4.5), dice.between(0.85, 1.15));
      }
      const between = Math.floor((r * TAU) / 17);
      for (let n = 0; n < between; n++) { const a = ((n + dice.random()) / between) * TAU, far = r + (r < edges[k] + 9 ? 6 : -5), x = Math.sin(a) * far, z = Math.cos(a) * far; if (!near(x, z, OWN) && clear(x, z, 0.5)) plant(some(), x, z, dice.between(0.65, 0.95)); }
    }
    for (const r of HOLDS) { const count = Math.round((r * TAU) / 12); for (let n = 0; n < count; n++) { const a = (n / count) * TAU, x = Math.sin(a) * r, z = Math.cos(a) * r; if (!near(x, z, 42) && clear(x, z, -2)) walls.push(new THREE.Matrix4().makeRotationY(a).scale(new THREE.Vector3(1, tall(x, z) / HILL.low, 1)).setPosition(Math.sin(a) * (r + 1.6), townLand(Math.sin(a) * (r - 3), Math.cos(a) * (r - 3)) + 0.1, Math.cos(a) * (r + 1.6))); } }
    // The plain: a suburb along the road of the north, hamlets along the lanes of the water, and nothing between them.
    const way = (line: readonly (readonly [number, number])[]) => (s: number, off: number): [x: number, z: number, yaw: number] => {
      let k = 1, left = s;
      for (; k < line.length - 1; k++) { const long = Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]); if (left < long) break; left -= long; }
      const [ax, az] = line[k - 1], long = Math.hypot(line[k][0] - ax, line[k][1] - az), dx = (line[k][0] - ax) / long, dz = (line[k][1] - az) / long;
      return [ax + dx * left + dz * off, az + dz * left - dx * off, Math.atan2(-dz * Math.sign(off), dx * Math.sign(off))];
    };
    /** Houses that look at a road, row behind row, with what grows in their yards. */
    const rows = (at: ReturnType<typeof way>, from: number, to: number, fronts: readonly number[], share: (s: number, row: number) => number, off = 20) => {
      for (const [row, front] of fronts.entries()) for (const side of [1, -1]) for (let s = from + (row % 2) * 6; s < to; s += 13.4) {
        const [x, z, yaw] = at(s + dice.between(-1.4, 1.4), side * (front + dice.between(0, 3.5))), r = Math.hypot(x, z), hx = x - Math.sin(yaw) * 5, hz = z - Math.cos(yaw) * 5;
        if (r < 272 || approach(x, z) < off || !clear(hx, hz, 5)) continue;
        if (dice.random() < share(s, row)) build(next(), x, z, yaw + dice.between(-0.16, 0.16), dice.between(0.78, 0.96), -0.3);
        else if (dice.random() < 0.6) for (let j = 0; j < 2; j++) plant(some(), hx + dice.between(-5, 5), hz + dice.between(-5, 5), dice.between(0.8, 1.15));
        if (dice.random() < 0.55) { const [gx, gz] = at(s + 6.7, side * (front - 1.5)); if (clear(gx, gz, -0.6) && approach(gx, gz) > off - 3) plant(dice.random() < 0.4 ? PLANT.hedge : some(), gx, gz, dice.between(0.65, 0.95)); }
      }
    };
    rows(way(APPROACHES.north.slice(4).reverse()), 34, 262, [23, 39, 55], (s, row) => 0.95 - 0.0016 * s - 0.12 * row);
    rows(way(APPROACHES.round), 62, 268, [22, 38], (s, row) => 0.82 - 0.0014 * s - 0.2 * row);
    const plots: Plot[] = [];
    for (const [n, { line, hamlets, canal }] of LANES.entries()) {
      const at = way(line);
      for (const [from, to] of hamlets) {
        rows(at, from, to, [13, 29], (s, row) => (row ? 0.62 : 0.92) - 0.25 * Math.abs((2 * (s - from)) / (to - from) - 1), 16);
        // Vines and orchards are planted; the other fields are furrows.
        for (const side of [1, -1]) for (let i = 0; i < 3; i++) for (let j = Math.floor((from - 26) / FIELDS.long); j * FIELDS.long < to + 26; j++) {
          const s = (j + 0.5) * FIELDS.long, off = side * (FIELDS.from + (i + 0.5) * FIELDS.wide), plot = s > from - 26 && s < to + 26 ? field({ lane: LANES[n], s, off }) : null, [x0, z0, yaw] = at(s, off);
          if (!plot || Math.hypot(x0, z0) < 286 || approach(x0, z0) < 36) continue;
          // Where the lane bends, two of them would lie one over the other: the second is not ploughed.
          const own: Plot = { at, s, off, kind: plot.kind };
          if (crowded(own, plots)) continue;
          plots.push(own);
          if (i > 1) continue;
          if (plot.kind === 1) for (const u of [-6.2, 6.2]) for (const v of [-10.6, 0, 10.6]) { const [x, z] = at(s + v, off + u); set(greens[PLANT.rows], x, townLand(x, z) - 0.05, z, yaw + Math.PI / 2, 1.3); }
          else if (plot.kind === 4 && i === 0) for (const u of [-9, -3, 3, 9]) for (const v of [-11, -3.7, 3.7, 11]) { const [x, z] = at(s + v + dice.between(-0.4, 0.4), off + u); plant(PLANT.orange, x, z, dice.between(0.85, 1.05)); }
        }
      }
      for (let s = 34; s < canal; s += 10.5) { const [x, z] = at(s + dice.between(-1, 1), 10.2); if (approach(x, z) > 13 && clear(x, z, -1)) plant(n % 2 ? PLANT.small : PLANT.poplar, x, z, dice.between(0.8, 1.1)); }
    }
    // Those who wanted no neighbours, and trees that found water by themselves.
    for (let n = 0, tries = 0; n < 62 && tries < 900; tries++) {
      const a = dice.random() * TAU, r = 300 + 480 * dice.random(), x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (approach(x, z) < 34 || lane(x, z, 126) || !clear(x, z, 12)) continue;
      if (n++ % 5 === 0) build(next(), x, z, dice.random() * TAU, dice.between(0.8, 0.95), -0.3);
      const kind = some();
      for (let j = 0; j < 3; j++) plant(kind, x + dice.between(4, 9) * (j === 1 ? -1 : 1), z + dice.between(3, 8) * (j === 2 ? -1 : 1), dice.between(0.8, 1.3));
    }
    // (Their own dice from here on: what stands above keeps its place.) Gardens of any size between the houses, where there is water left for them.
    dice.reseed(77);
    const inPlot = (x: number, z: number, but?: Plot) => plots.some((plot) => { if (plot === but) return false; const { at, s, off, wide = FIELDS.wide, long = FIELDS.long } = plot, [px, pz] = at(s, off), a = x - px, c = z - pz; if (a * a + c * c > 500) return false; const [qx, qz] = at(s + 1, off), dx = qx - px, dz = qz - pz; return Math.abs(a * dx + c * dz) < long / 2 - 1 && Math.abs(a * dz - c * dx) < wide / 2 - 1; });
    // Farms that came after the suburb, wherever a pipe still leaks.
    let farms = 0;
    await inTurn(700, () => {
      const a = dice.random() * TAU, r = 280 + 300 * dice.random(), x = Math.sin(a) * r, z = Math.cos(a) * r, beside = lane(x, z, 24);
      if (farms > 52 || watered(x, z) < 0.5 || approach(x, z) < 21 || (beside && Math.abs(beside.off) < 20) || !clear(x, z, 9) || [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8]].some(([u, v]) => inPlot(x + u, z + v))) return;
      farms++;
      const yaw = dice.random() * TAU;
      build(next(), x, z, yaw, dice.between(0.76, 0.95), -0.3);
      for (let j = 0; j < 3; j++) { const turn = yaw + dice.between(1, 5.2), far = dice.between(8.5, 12); plant(some(), x - Math.sin(yaw) * 4 + Math.sin(turn) * far, z - Math.cos(yaw) * 4 + Math.cos(turn) * far, dice.between(0.75, 1.1)); }
    });
    // The gardens of the hill have grown over their walls.
    let grown = 0;
    await inTurn(1500, () => { const a = dice.random() * TAU, r = 72 + 164 * Math.sqrt(dice.random()), x = Math.sin(a) * r, z = Math.cos(a) * r; if (grown < 260 && !near(x, z, OWN) && clear(x, z, -0.7)) { grown++; plant(some(), x, z, dice.between(0.7, 1.1)); } });
    let gardens = 0;
    await inTurn(1100, () => {
      const a = dice.random() * TAU, r = 276 + 330 * dice.random(), x = Math.sin(a) * r, z = Math.cos(a) * r, wide = dice.between(13, 25), long = dice.between(16, 32), yaw = a + dice.between(-0.6, 0.6), roll = dice.random(), kind = roll < 0.34 ? 0 : roll < 0.62 ? 4 : roll < 0.8 ? 1 : roll < 0.92 ? 2 : 3, room = Math.hypot(wide, long) / 2;
      if (gardens > 60 || watered(x, z) < 0.42 || approach(x, z) < room + 9 || (lane(x, z, 60) && Math.abs(lane(x, z, 60)!.off) < room + 13)) return;
      const own: Plot = { at: (s, off) => [x + off * Math.cos(yaw) + s * Math.sin(yaw), z - off * Math.sin(yaw) + s * Math.cos(yaw), yaw], s: 0, off: 0, kind, wide, long };
      for (const u of [-0.8, 0, 0.8]) for (const v of [-0.8, 0, 0.8]) { const [px, pz] = own.at((v * long) / 2, (u * wide) / 2); if (Math.hypot(px, pz) < 272 || !clear(px, pz, 1)) return; }
      if (!crowded(own, plots)) { plots.push(own); gardens++; }
    });
    // Round each field, a hedge with holes in it on two sides or three, a tree where a bird left one.
    await inTurn(plots.length, (k) => {
      const plot = plots[k], { at, wide = FIELDS.wide, long = FIELDS.long } = plot, bare = Math.floor(dice.random() * 4), more = dice.random() < 0.8;
      for (let side = 0; side < 4; side++) {
        if (side === bare || (more && side === (bare + 2) % 4)) continue;
        const run = side % 2 ? wide : long, n = Math.round(run / 9.4), s = side < 2 ? 1 : -1;
        for (let i = 0; i < n; i++) {
          const t = ((i + 0.5) / n) * 2 - 1, roll = dice.random(), out = dice.between(1.03, 1.1), [x, z, yaw] = at(...(side % 2 ? within(plot, t, s * out) : within(plot, s * out, t)));
          if (roll < 0.2 || approach(x, z) < 12 || !clear(x, z, -1.5) || inPlot(x, z, plot)) continue;
          if (roll < 0.36) plant([PLANT.poplar, PLANT.tree, PLANT.small, PLANT.old][Math.floor(dice.random() * 4)], x, z, dice.between(0.6, 0.95));
          else { const way = side % 2 ? yaw : yaw + Math.PI / 2; set(greens[PLANT.hedgerow], x, townLand(x, z) - 0.05, z, (plot.wide ? way : way + Math.PI / 2) + dice.between(-0.08, 0.08), dice.between(0.85, 1.05), dice.between(0.8, 1.25)); }
        }
      }
    });
    // What grows by itself: thick near the ring and the canals, then further and further apart.
    let wild = 0;
    const shade = () => (dice.random() < 0.45 ? [PLANT.tree, PLANT.old, PLANT.orange][Math.floor(dice.random() * 3)] : some());
    await inTurn(4200, () => {
      const a = dice.random() * TAU, r = 262 + 420 * dice.random(), x = Math.sin(a) * r, z = Math.cos(a) * r, much = watered(x, z), roll = dice.random();
      if (wild > 1000 || dice.random() > much * 0.75 + (r < 560 ? 0.2 : 0.04) || approach(x, z) < 11 || !clear(x, z, -0.8) || inPlot(x, z)) return;
      const beside = lane(x, z, 14);
      if (beside && Math.abs(beside.off) < 4.5) return;
      if (beside && beside.off > 4 && beside.off < 10) return;
      wild++;
      if (roll < 0.42 || much < 0.25) plant(PLANT.scrub, x, z, dice.between(0.9, 1.7));
      else { const kind = shade(); for (let j = 0, n = 1 + Math.floor(dice.random() * 3); j < n; j++) { const px = x + dice.between(-4, 4) * j, pz = z + dice.between(-4, 4) * j; if (approach(px, pz) > 11 && clear(px, pz, -0.8)) plant(kind, px, pz, dice.between(0.7, 1.15)); } }
    });
    // The fields in two drawings (one would take too long to put together while somebody drives), the canals in another: the water, and a kerb on each side. They pass under the roads.
    const water = new Builder(true).reseed(3), fields = new THREE.Group(), half = Math.ceil(plots.length / 2);
    for (const part of [plots.slice(0, half), plots.slice(half)]) {
      const sown = new Builder(true).reseed(3);
      await inTurn(Math.ceil(part.length / 4), (k) => sown.paste(crops(part.slice(k * 4, k * 4 + 4))));
      fields.add(await paced(() => new Model(sown, this.mood, this.materials).group));
    }
    // From kilometres away one sees their colour and not their rows: only tools/build-skylines.mjs asks for this.
    fields.userData.plain = () => { const flat = new Builder(true).reseed(3); flat.paste(crops(plots, true)); return new Model(flat, this.mood, this.materials).group; };
    this.group.add(fields);
    for (const { line, canal } of LANES) {
      const at = way(line), n = Math.ceil((canal - 16) / 7), level = (v: number) => { const [x, z] = at(16 + (canal - 16) * v, 7); return townLand(x, z) + (approach(x, z) < 9 ? -0.7 : 0.1); };
      const strip = (off: number, wide: number, up: number, look: Look) => water.sheet((u, v) => { const [x, z] = at(16 + (canal - 16) * v, off + (0.5 - u) * wide); return [x, level(v) + up * (1 - (2 * u - 1) ** 2) , z]; }, up ? 2 : 1, n, 0.02, look);
      strip(7, 2.6, 0, { color: 0x3fb8bd, kind: 'water', ghost: true });
      for (const side of [-1, 1]) strip(7 + side * 1.6, 0.9, 0.34, { color: 0xd8b98c, kind: 'stone', wear: 0.2, ghost: true });
    }
    this.group.add(new Model(water, this.mood, this.materials).group);
    // Who is down in the town sees the plain through the gate, and its first houses through the arches: the ring hides the rest.
    const gate = WAY.at(0), top = streetLevel(0) + RING.h - 2;
    this.throng.hidden = (eye, x, z) => { if (eye.y > top || x * x + z * z < 330 * 330 || eye.x * eye.x + eye.z * eye.z > 236 * 236) return false; const gx = gate.x - eye.x, gz = gate.z - eye.z, dx = x - eye.x, dz = z - eye.z; return gx * dx + gz * dz < 0.93 * Math.sqrt((gx * gx + gz * gz) * (dx * dx + dz * dz)); };
    models.forEach((model, k) => this.throng.add(model, houses[k]));
    groves.forEach((model, k) => this.throng.add(model, greens[k]));
    this.throng.add(hold, walls);
  }

  /** The light of its own that the street has, for whoever is in it: the sky of the night, what the paving sends back by day, the pale air of the end of the street. */
  override watch(camera: THREE.Camera): void {
    super.watch(camera);
    const { x, z } = camera.position, away = Math.hypot(x - this.origin.x, z - this.origin.z), here = 1 - THREE.MathUtils.smoothstep(away, 330, 420);
    if (!here && !this.lit) return;
    this.lit = here > 0;
    const { uNightFill, uBounce, uAiry, uGold, uDusk } = this.mood.uniforms, night = SKY.uNight.value * here, { x: east, y: high } = SKY.uSun.value;
    // The first hours: cool shade, a peach horizon, mist on the canal and smoke over the roofs. At noon the sky pales.
    const morning = here * THREE.MathUtils.smoothstep(east, 0.02, 0.3) * THREE.MathUtils.smoothstep(high, -0.06, 0.1) * (1 - THREE.MathUtils.smoothstep(high, 0.52, 0.86)), noon = here * THREE.MathUtils.smoothstep(high, 0.93, 0.985);
    uNightFill.value.set(0.046, 0.074, 0.215).multiplyScalar(night);
    uNightFill.value.x += 0.06 * morning; uNightFill.value.y += 0.055 * morning; uNightFill.value.z += 0.11 * morning;
    if (this.glow) this.glow.visible = this.mood.uniforms.uPower.value > 0.3;
    this.dawn.value = morning; if (this.breath) this.breath.visible = morning > 0.01;
    // The daylight writes these when the hour moves: what is still ours is left alone.
    if (!SKY.uMiddle.value.equals(this.tinted)) {
      SKY.uMiddle.value.lerp(PEACH, 0.3 * morning).lerp(PALE, 0.2 * noon); SKY.uZenith.value.lerp(PALE, 0.1 * noon);
      for (const one of [SKY.uHaze, SKY.uNear, SKY.uFar, SKY.uBelt]) one.value.lerp(PEACH, 0.6 * morning).lerp(PALE, 0.25 * noon);
      this.tinted.copy(SKY.uMiddle.value);
    }
    FAR_LIGHT.uTownNight.value.setRGB(0.21, 0.19, 0.29).multiplyScalar(night);
    uBounce.value = (0.72 - 0.15 * morning) * here; uAiry.value = here * (1 + 1.6 * morning); uGold.value = morning; uDusk.value = here;
  }
  private lit = false;
  private readonly dawn = { value: 0 };
  private readonly tinted = new THREE.Color(-1, 0, 0);
  private breath: THREE.Mesh | null = null;

  /** Before the first image. */
  async light(): Promise<void> {
    await this.bake((x, z) => { const near = WAY.locate(x, z, 40); return near ? streetLevel(near.s) : townLand(x, z); });
    this.group.add(this.glow = halos(this.mood, this.lanterns));
  }
  private glow: THREE.Points | null = null;
}
