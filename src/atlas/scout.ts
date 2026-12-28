import type { Arena, Part } from '../labs/contract';
import { LOOKOUTS, RAMPS } from '../canton/plan';
import { COLLECTIONS, foldOf, measure, RECORDS, SHEET, SPOTS, spotOf } from './data';
import { shareAt, TRACKS } from './ink';
import { save as theirs, type Save } from './save';

/** m from which a place shows, when nothing stands before it. */
const SIGHT = 1500;
const REACH = { place: 120, sight: 150, view: 28, jump: 34 } as const;

/**
 * Fills the map by looking around: what is close is discovered, what shows afar is a question mark, what is walked is explored,
 * tracks are drawn as they are driven. One thing at a time, eight times a second; the missions say the rest.
 * It also measures what the notebook counts: jumps, the speed on the salt, the way from the garage to La Corolle; and picks up a postcard at a look-out, a menu where one walked in.
 * `height`: of the ground, to know whether a hill hides a place. Without it only the look-outs show what is far.
 */
export class Scout implements Part {
  private wait = 0;
  private turn = 0;
  private walked = 0;
  private lastX = 0;
  private lastZ = 0;
  /** Where the wheels left the ground, and whether they did. */
  private flying = false;
  private offX = 0;
  private offZ = 0;
  private fastest = 0;
  /** s since the garage was left; -1: not on the way. */
  private since = -1;
  private readonly start = spotOf('garage')!;
  private readonly town = spotOf('corolle')!;
  private readonly salt = spotOf('lake.miroir')!;
  private readonly radius = new Map<string, number>();
  constructor(private readonly arena: Arena, private readonly height: ((x: number, z: number) => number) | null = null, private readonly save: Save = theirs, radii: readonly { id: string; radius: number }[] = []) {
    for (const { id, radius } of radii) this.radius.set(id, radius);
    arena.add(this);
  }
  update(dt: number): void {
    const air = !this.arena.hero.out && this.arena.vehicle.airborne;
    if (air !== this.flying) this.jump(air);
    if (this.since >= 0) this.since += dt;
    if ((this.wait -= dt) > 0) return;
    this.wait = 0.125;
    const { arena: { focus, hero, vehicle }, save } = this, { x, z } = focus, afoot = hero.out;
    save.stand(x, z, afoot ? hero.heading : vehicle.drawnHeading, 0.125);
    this.walked = afoot ? this.walked + Math.min(3, Math.hypot(x - this.lastX, z - this.lastZ)) : 0;
    this.race(x, z, Math.hypot(x - this.lastX, z - this.lastZ), !afoot);
    this.lastX = x; this.lastZ = z;
    if (x > SHEET.x0 && x < SHEET.x1 && z > SHEET.z0 && z < SHEET.z1) { const west = Math.ceil((SHEET.x1 - x) / ((SHEET.x1 - SHEET.x0) / SHEET.cols)), south = Math.ceil((z - SHEET.z0) / ((SHEET.z1 - SHEET.z0) / SHEET.rows)), own = save.sheet(SHEET.id); if (west > own.west || south > own.south) { const need = foldOf(x, z); save.unfold(SHEET.id, need.west, need.south); } }
    const count = SPOTS.length + TRACKS.length, k = this.turn = (this.turn + 1) % count;
    if (k >= SPOTS.length) { const id = TRACKS[k - SPOTS.length], { t, gap } = shareAt(id, x, z); if (gap < 26) save.tread(id, t); return; }
    const spot = SPOTS[k], level = save.level(spot.id);
    const away = Math.hypot(spot.x - x, spot.z - z), reach = Math.max(REACH[spot.kind], 40 + (this.radius.get(spot.id) ?? 0));
    if (level >= 3) { if (away < reach) this.gather(spot.id, afoot); return; }
    if (away < reach) { save.discover(spot.id); if (spot.kind !== 'place' || (afoot && this.walked > 70)) save.explore(spot.id); return; }
    if (level || spot.kind === 'view' || spot.kind === 'jump') return;
    if (away < SIGHT && this.height && this.sees(spot.x, spot.z, away)) { save.spot(spot.id); return; }
    for (const view of LOOKOUTS) if (view.sees.includes(spot.id) && Math.hypot(view.x - x, view.z - z) < 40) save.spot(spot.id);
  }
  /** A card at a look-out, a menu where he came in on foot. */
  private gather(id: string, afoot: boolean): void {
    const kind = id.startsWith('view.') ? 'postcards' : 'menus', name = id.replace('view.', '');
    if ((kind === 'postcards' || afoot) && COLLECTIONS.find((one) => one.kind === kind)?.items.some(([one]) => one === name)) this.save.collect(kind, name);
  }
  /** From where the last wheel left to where the first one comes back. Only what the ramps of the canton throw. */
  private jump(air: boolean): void {
    const { arena, save } = this, { vehicle, focus } = arena;
    this.flying = air;
    if (air) { const back = Math.abs(vehicle.speed) * vehicle.tuning.airDelay; this.offX = focus.x - Math.sin(vehicle.drawnHeading) * back; this.offZ = focus.z - Math.cos(vehicle.drawnHeading) * back; return; }
    const ramp = RAMPS.find((one) => Math.hypot(one.x - this.offX, one.z - this.offZ) < one.run + 14), long = Math.hypot(focus.x - this.offX, focus.z - this.offZ), info = ramp && RECORDS.find(({ id }) => id === ramp.id);
    if (!info || arena.hero.out || long < 6 || long > 300) return;
    const value = Math.round(long * 10) / 10;
    if (save.record(info.id, value)) arena.say(`${info.name} : ${measure(value, 'm')}`, 3);
  }
  private race(x: number, z: number, step: number, driving: boolean): void {
    const { save, start, town, salt } = this;
    // Put somewhere else, or on foot: it does not count.
    if (step > 40) { this.since = -1; this.fastest = 0; return; }
    if (Math.hypot(x - start.x, z - start.z) < 90) this.since = 0;
    else if (this.since > 0 && Math.hypot(x - town.x, z - town.z) < 950) { save.record('garage-corolle', Math.round(this.since), true); this.since = -1; }
    if (!driving) { this.fastest = 0; return; }
    // Said once it falls, not at each step of the needle.
    const speed = Math.abs(this.arena.vehicle.speed) * 3.6;
    if (Math.hypot(x - salt.x, z - salt.z) < 640 && !this.flying && speed > this.fastest) this.fastest = speed;
    else if (this.fastest > 60 && speed < this.fastest - 4) { save.record('salt-speed', Math.round(this.fastest)); this.fastest = 0; }
  }
  /** From the eyes to a roof, over the ground. */
  private sees(x: number, z: number, away: number): boolean {
    const { arena: { focus }, height } = this, eye = focus.y + 1.6, top = height!(x, z) + 9, steps = Math.min(24, Math.ceil(away / 60));
    for (let k = 1; k < steps; k++) { const t = k / steps; if (height!(focus.x + (x - focus.x) * t, focus.z + (z - focus.z) * t) > eye + (top - eye) * t) return false; }
    return true;
  }
}
