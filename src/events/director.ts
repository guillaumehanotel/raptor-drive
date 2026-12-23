import { SPACING } from '../atlas';
import { hash, random } from '../noise';
import type { Field } from './field';
import type { Land } from './land';
import type { Actor, Context, EventKind, Happening, Scale, Spot } from './types';

/** How often, how many at once, and from how far they are shown. */
export const RULES: Record<Scale, { most: number; every: number; range: number }> = {
  micro: { most: 8, every: 40, range: 260 },
  local: { most: 3, every: 260, range: 1300 },
  encounter: { most: 3, every: 540, range: 1700 },
  regional: { most: 2, every: 900, range: 7000 },
  exceptional: { most: 1, every: 5400, range: 9000 },
};
export const BUDGET = { cars: 6, animals: 90, bodies: 24 }; // vehicles, animals and bodies promised to events at once
const DECIDE = 0.5; // s
const MICRO: [number, number] = [5, 17]; // s between two
const LOCAL: [number, number] = [22, 60];
const REGIONAL = 240; // s, one chance each
const RAIL = 270;
const RARE = 1500;
const CELL = 700; // m of road which may hold one encounter
const WILD = 950; // m, the same away from the roads
const SLOT = 660; // s after which a stretch may have something new
const RING = [620, 1450] as const; // m: decided in there, before anything can be seen
const QUIET = 150; // s: some stretches of time are empty
const KEPT = 90;
const PLAYED = 600; // s

export type Now = Parameters<Land['context']>[2];

/** What happens, where and when. Knows nothing of pictures: the same drive in the same desert brings the same events. */
export class Schedule {
  readonly history = new Map<string, Happening>();
  private readonly decided = new Set<string>();
  private readonly last = new Map<string, number>(); // clock of the last of each type and family
  private readonly waiting: { at: number; type: string; spot: Spot; seed: number }[] = [];
  private microAt = 6;
  private localAt = 24;
  private count = 0;
  private slots = { regional: -1, rail: -1, rare: -1 };
  started = false;

  constructor(readonly land: Land, readonly kinds: Map<string, EventKind>) {}

  private all(scale: Scale): EventKind[] {
    let known = this.byScale.get(scale);
    if (!known) this.byScale.set(scale, known = [...this.kinds.values()].filter((k) => k.scale === scale));
    return known;
  }
  private readonly byScale = new Map<Scale, EventKind[]>();

  /** What stays on the ground after an event does not keep others from coming. */
  active(scale: Scale, clock: number): number {
    let n = 0;
    for (const h of this.history.values()) if (!h.done && this.kinds.get(h.type)!.scale === scale && h.start <= clock && clock - h.start < Math.min(h.duration, PLAYED)) n++;
    return n;
  }

  private spent(clock: number): { cars: number; animals: number; bodies: number } {
    const sum = { cars: 0, animals: 0, bodies: 0 };
    for (const h of this.history.values()) {
      const cost = this.kinds.get(h.type)!.cost;
      if (!cost || h.done || h.start > clock || clock - h.start > Math.min(h.duration, PLAYED)) continue;
      sum.cars += cost.cars ?? 0; sum.animals += cost.animals ?? 0; sum.bodies += cost.bodies ?? 0;
    }
    return sum;
  }

  /** 0 when it cannot come now, whatever the place. */
  private ready(kind: EventKind, clock: number, spent: { cars: number; animals: number; bodies: number }): number {
    const every = kind.every ?? RULES[kind.scale].every, since = clock - (this.last.get(kind.type) ?? -Infinity), family = clock - (this.last.get(`/${kind.family}`) ?? -Infinity);
    if (since < every) return 0;
    const cost = kind.cost ?? {};
    if (spent.cars + (cost.cars ?? 0) > BUDGET.cars || spent.animals + (cost.animals ?? 0) > BUDGET.animals || spent.bodies + (cost.bodies ?? 0) > BUDGET.bodies) return 0;
    return Math.min(1, 0.3 + since / (every * 3)) * Math.min(1, 0.25 + family / (every * 0.8));
  }

  weights(scale: Scale, c: Context): [EventKind, number][] {
    const spent = this.spent(c.clock);
    return this.all(scale).map((kind): [EventKind, number] => {
      if (kind.undead && !c.zombies) return [kind, 0];
      const ready = this.ready(kind, c.clock, spent);
      return [kind, ready && ready * Math.max(0, kind.weight(c))];
    }).filter(([, w]) => w > 0);
  }

  /** Draws one, and finds its exact place. */
  private draw(scale: Scale, c: Context, spot: Spot, id: string, only?: (kind: EventKind) => boolean): Happening | null {
    const seed = hash(this.count, hash(id.length, [...id].reduce((s, l) => (s * 31 + l.charCodeAt(0)) | 0, 7), this.land.seed), this.land.seed + 77);
    let options = this.weights(scale, c);
    if (only) options = options.filter(([kind]) => only(kind));
    // When the place does not suit the first choice, a second and a third one have their chance.
    for (let n = 0; n < 3 && options.length; n++) {
      let roll = random(seed & 0xffff, n, 5) * options.reduce((sum, [, w]) => sum + w, 0);
      const k = Math.max(0, options.findIndex(([, w]) => (roll -= w) < 0)), [kind] = options[k];
      const h = this.make(kind, c, spot, seed, id);
      if (h) return h;
      options.splice(k, 1);
    }
    return null;
  }

  make(kind: EventKind, c: Context, spot: Spot, seed: number, id: string, start = c.clock): Happening | null {
    const roll = (n: number) => random(seed & 0xffff, n, seed >>> 16);
    const place = kind.place ? kind.place(c, spot, roll, this.land) : spot;
    if (!place) return null;
    const h: Happening = {
      id: `${kind.type} ${id}`, type: kind.type, seed, start, duration: typeof kind.duration === 'number' ? kind.duration : kind.duration(roll),
      x: place.x, y: place.y, z: place.z, yaw: place.yaw, at: { x: place.x, z: place.z }, data: { ...spot.data, ...place.data }, done: false,
    };
    this.last.set(kind.type, start);
    this.last.set(`/${kind.family}`, start);
    this.history.set(h.id, h);
    return h;
  }

  /** One event brings another. */
  later(type: string, spot: { x: number; y?: number; z: number; yaw?: number }, clock: number, delay = 0, data?: Record<string, number>): string {
    const seed = hash(this.waiting.length + this.history.size, Math.round(clock * 2), this.land.seed + 5);
    this.waiting.push({ at: clock + delay, type, spot: { x: spot.x, y: spot.y ?? this.land.height(spot.x, spot.z), z: spot.z, yaw: spot.yaw ?? 0, data }, seed });
    return type;
  }

  quiet(clock: number): boolean {
    return clock > 60 && random(Math.floor(clock / QUIET), 3, this.land.seed + 911) < 0.24;
  }

  /** In front, on both sides, never only where one looks. */
  private ahead(now: Now, from: number, to: number, spread: number, salt: number): Spot {
    const roll = (n: number) => random(this.count, n + salt, this.land.seed + 13);
    const { x, z, heading } = now.truck, a = heading + (roll(1) + roll(2) - 1) * spread, d = from + (to - from) * roll(3);
    const at = { x: x + Math.sin(a) * d, z: z + Math.cos(a) * d };
    return { ...at, y: this.land.height(at.x, at.z), yaw: roll(4) * Math.PI * 2 };
  }

  update(now: Now): Happening[] {
    const born: Happening[] = [], { clock, truck, speed } = now, { land } = this, seed = land.seed;
    const keep = (h: Happening | null) => { if (h) born.push(h); };
    for (let i = this.waiting.length - 1; i >= 0; i--) {
      const next = this.waiting[i];
      if (next.at > clock) continue;
      this.waiting.splice(i, 1);
      const kind = this.kinds.get(next.type);
      if (!kind || (kind.undead && !now.zombies)) continue;
      const { spot } = next;
      keep(this.make(kind, land.context(spot.x, spot.z, now), spot, next.seed, `chain ${next.at.toFixed(1)}`));
    }
    const quiet = this.quiet(clock);
    if (clock >= this.microAt) {
      this.count++;
      this.microAt = clock + MICRO[0] + (MICRO[1] - MICRO[0]) * random(this.count, 1, seed + 21);
      if (this.active('micro', clock) < RULES.micro.most) {
        const reach = 45 + Math.min(130, speed * 3.2), spot = this.ahead(now, reach * 0.6, reach * 1.35, 1.1, 100);
        keep(this.draw('micro', land.context(spot.x, spot.z, now), spot, `m${this.count}`));
      }
    }
    if (clock >= this.localAt) {
      this.count++;
      this.localAt = clock + LOCAL[0] + (LOCAL[1] - LOCAL[0]) * random(this.count, 2, seed + 22);
      if (!quiet && this.active('local', clock) < RULES.local.most) {
        const spot = this.ahead(now, 340 + speed * 4, 620 + speed * 8, 0.9, 200);
        keep(this.draw('local', land.context(spot.x, spot.z, now), spot, `l${this.count}`));
      }
    }
    this.cells(now, quiet, keep);
    const slot = Math.floor((clock - 70) / REGIONAL);
    if (slot > this.slots.regional) {
      this.slots.regional = slot;
      if (slot >= 0 && random(slot, 5, seed + 31) < 0.62 && this.active('regional', clock) < RULES.regional.most) {
        const spot = this.ahead(now, 1500, 3400, 1.2, 300);
        keep(this.draw('regional', land.context(spot.x, spot.z, now, false), spot, `r${slot}`, (k) => k.family !== 'train'));
      }
    }
    const rail = Math.floor((clock - 25) / RAIL);
    if (rail > this.slots.rail) {
      this.slots.rail = rail;
      if (rail >= 0 && land.railways(truck.x, truck.z, 2600).length && random(rail, 6, seed + 32) < 0.8) {
        keep(this.draw('regional', land.context(truck.x, truck.z, now, false), { ...truck, y: 0, yaw: 0 }, `t${rail}`, (k) => k.family === 'train'));
      }
    }
    const rare = Math.floor(clock / RARE), at = (rare + 0.25 + 0.6 * random(rare, 7, seed + 33)) * RARE;
    if (rare > this.slots.rare && clock >= at) {
      this.slots.rare = rare;
      if (random(rare, 8, seed + 34) < 0.75) {
        const spot = this.ahead(now, 900, 2200, 0.8, 400);
        keep(this.draw('exceptional', land.context(spot.x, spot.z, now), spot, `x${rare}`));
      }
    }
    this.started = true;
    this.forget(clock, truck);
    return born;
  }

  /** Each stretch of road and each piece of desert may hold a scene, decided once, far ahead. */
  private cells(now: Now, quiet: boolean, keep: (h: Happening | null) => void): void {
    const { truck, clock } = now, { land } = this, slot = Math.floor(clock / SLOT), [near, far] = RING;
    const consider = (key: string, x: number, z: number, y: number, yaw: number, share: number, onRoad: boolean) => {
      const d = Math.hypot(x - truck.x, z - truck.z);
      if (d > far) return;
      const id = `${key}/${slot}`;
      if (this.decided.has(id)) return;
      this.decided.add(id);
      // Too late to add anything here: it would appear before one's eyes.
      if (d < near || quiet || this.active('encounter', clock) >= RULES.encounter.most) return;
      const code = [...key].reduce((s, l) => (s * 33 + l.charCodeAt(0)) | 0, 5);
      if (random(code, slot, land.seed + 41) > share) return;
      keep(this.draw('encounter', land.context(x, z, now, onRoad), { x, y, z, yaw }, id));
    };
    for (let i = Math.floor((truck.x - 700) / SPACING); i <= Math.floor((truck.x + 700) / SPACING) + 1; i++) {
      for (let k = Math.floor((truck.z - far) / CELL); k <= Math.floor((truck.z + far) / CELL); k++) {
        if (Math.abs(i * SPACING - truck.x) > far + 600) continue;
        const z = (k + 0.5) * CELL;
        if (this.decided.has(`n${i},${k}/${slot}`)) continue;
        const lane = land.atlas.main(i, z);
        consider(`n${i},${k}`, lane.x, z, lane.y, lane.yaw, 0.2, true);
      }
    }
    const row = Math.floor((truck.z + 512) / SPACING);
    for (let j = row; j <= row + 1; j++) for (let k = Math.floor((truck.x - far) / CELL); k <= Math.floor((truck.x + far) / CELL); k++) {
      if (Math.abs(j * SPACING - 512 - truck.z) > far + 600 || this.decided.has(`e${j},${k}/${slot}`)) continue;
      const x = (k + 0.5) * CELL, lane = land.atlas.side(j, x);
      if (lane) consider(`e${j},${k}`, x, lane.z, lane.y, lane.yaw, 0.15, true);
      else this.decided.add(`e${j},${k}/${slot}`);
    }
    for (let k = Math.floor((truck.z - far) / WILD); k <= Math.floor((truck.z + far) / WILD); k++) for (let i = Math.floor((truck.x - far) / WILD); i <= Math.floor((truck.x + far) / WILD); i++) {
      if (this.decided.has(`w${i},${k}/${slot}`)) continue;
      const x = (i + 0.2 + 0.6 * land.roll(i, k, 1)) * WILD, z = (k + 0.2 + 0.6 * land.roll(i, k, 2)) * WILD;
      if (Math.hypot(x - truck.x, z - truck.z) > far) continue;
      consider(`w${i},${k}`, x, z, land.height(x, z), land.roll(i, k, 3) * Math.PI * 2, 0.17, false);
    }
    if (this.decided.size > 4000) for (const id of this.decided) if (Number(id.slice(id.lastIndexOf('/') + 1)) < slot) this.decided.delete(id);
  }

  private forget(clock: number, truck: { x: number; z: number }): void {
    const lasting: [string, number][] = [];
    for (const [id, h] of this.history) {
      const kind = this.kinds.get(h.type)!;
      if (kind.lasting) lasting.push([id, Math.hypot(h.at.x - truck.x, h.at.z - truck.z)]);
      else if (h.done || clock > h.start + h.duration + 5) this.history.delete(id);
    }
    if (lasting.length <= KEPT) return;
    lasting.sort((a, b) => b[1] - a[1]);
    for (const [id, away] of lasting.slice(0, lasting.length - KEPT)) if (away > 3000) this.history.delete(id);
  }

  /** For the checks: this one, here and now, whatever its chances. */
  force(type: string, now: Now, spot?: Partial<Spot>): Happening | null {
    const kind = this.kinds.get(type);
    if (!kind) return null;
    this.count++;
    const reach = { micro: [35, 60], local: [180, 320], encounter: [320, 480], regional: [1400, 2200], exceptional: [700, 1200] }[kind.scale];
    for (let n = 0; n < 12; n++) {
      const at = { ...this.ahead(now, reach[0], reach[1], 0.35 + n * 0.1, 500 + n * 11), ...spot }, lane = this.land.lane(at.x, at.z, 260);
      const snapped = lane && (kind.scale === 'encounter' || kind.scale === 'local') && n < 9 ? { ...at, x: lane.lane.x, z: lane.lane.z, y: lane.lane.y, yaw: lane.lane.yaw } : at;
      const h = this.make(kind, this.land.context(snapped.x, snapped.z, now), snapped, hash(this.count, n, this.land.seed), `forced ${this.count}`);
      if (h) return h;
    }
    return null;
  }
}

/** Shows what the schedule says, as long as it is near enough. */
export class Director {
  readonly shown = new Map<string, { h: Happening; actor: Actor; kind: EventKind }>();
  private since = Infinity;
  clock = 0;

  constructor(readonly schedule: Schedule, private readonly field: Field) {}

  update(dt: number, now: Omit<Now, 'clock'>, decide = true): void {
    this.clock += dt;
    this.since += dt;
    if (this.since >= DECIDE) {
      this.since = 0;
      if (decide) this.schedule.update({ ...now, clock: this.clock });
      this.reveal();
    }
    for (const [id, { h, actor, kind }] of this.shown) {
      const age = this.clock - h.start;
      let over = (age > h.duration && !kind.lasting) || h.done || (h.done = this.unwanted(kind));
      if (!over && age >= 0) {
        try {
          over = actor.update(age, dt) === false;
          if (over) h.done = true;
        } catch (error) { // a faulty event must not stop the game
          console.error('Event', h.type, error);
          over = h.done = true;
        }
      }
      if (over) { actor.end?.(); this.shown.delete(id); }
    }
  }

  /** The setting may change on the way. */
  private unwanted(kind: EventKind): boolean { return !!kind.undead && !this.field.zombies.enabled; }

  private reveal(): void {
    const { schedule, field, clock, shown } = this;
    for (const [id, one] of shown) {
      const range = one.kind.range ?? RULES[one.kind.scale].range;
      if (field.away(one.h.at.x, one.h.at.z) < range * 1.12 + 60 && schedule.history.has(id)) continue;
      one.actor.end?.();
      shown.delete(id);
    }
    for (const [id, h] of schedule.history) {
      const kind = schedule.kinds.get(h.type)!, age = clock - h.start;
      if (shown.has(id) || h.done || age < 0 || (age > h.duration && !kind.lasting) || this.unwanted(kind)) continue;
      if (field.away(h.at.x, h.at.z) > (kind.range ?? RULES[kind.scale].range)) continue;
      try {
        shown.set(id, { h, kind, actor: kind.act(h, field) });
      } catch (error) {
        console.error('Event', h.type, error);
        h.done = true;
      }
    }
  }

  force(type: string, now: Omit<Now, 'clock'>, spot?: Partial<Spot>): Happening | null {
    const h = this.schedule.force(type, { ...now, clock: this.clock }, spot);
    this.reveal();
    return h;
  }

  clear(): void {
    for (const { actor } of this.shown.values()) actor.end?.();
    this.shown.clear();
  }
}
