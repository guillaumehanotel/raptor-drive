import type { Arena, Part } from '../labs/contract';
import { LOOKOUTS } from '../canton/plan';
import { foldOf, SHEET, SPOTS } from './data';
import { shareAt, TRACKS } from './ink';
import { save as theirs, type Save } from './save';

/** m from which a place shows, when nothing stands before it. */
const SIGHT = 1500;
const REACH = { place: 120, sight: 150, view: 28, jump: 34 } as const;

/**
 * Fills the map by looking around: what is close is discovered, what shows afar is a question mark, what is walked is explored,
 * tracks are drawn as they are driven. One thing at a time, eight times a second; the missions say the rest.
 * `height`: of the ground, to know whether a hill hides a place. Without it only the look-outs show what is far.
 */
export class Scout implements Part {
  private wait = 0;
  private turn = 0;
  private walked = 0;
  private lastX = 0;
  private lastZ = 0;
  private readonly radius = new Map<string, number>();
  constructor(private readonly arena: Arena, private readonly height: ((x: number, z: number) => number) | null = null, private readonly save: Save = theirs, radii: readonly { id: string; radius: number }[] = []) {
    for (const { id, radius } of radii) this.radius.set(id, radius);
    arena.add(this);
  }
  update(dt: number): void {
    if ((this.wait -= dt) > 0) return;
    this.wait = 0.125;
    const { arena: { focus, hero, vehicle }, save } = this, { x, z } = focus, afoot = hero.out;
    save.stand(x, z, afoot ? hero.heading : vehicle.drawnHeading, 0.125);
    this.walked = afoot ? this.walked + Math.min(3, Math.hypot(x - this.lastX, z - this.lastZ)) : 0;
    this.lastX = x; this.lastZ = z;
    if (x > SHEET.x0 && x < SHEET.x1 && z > SHEET.z0 && z < SHEET.z1) { const west = Math.ceil((SHEET.x1 - x) / ((SHEET.x1 - SHEET.x0) / SHEET.cols)), south = Math.ceil((z - SHEET.z0) / ((SHEET.z1 - SHEET.z0) / SHEET.rows)), own = save.sheet(SHEET.id); if (west > own.west || south > own.south) { const need = foldOf(x, z); save.unfold(SHEET.id, need.west, need.south); } }
    const count = SPOTS.length + TRACKS.length, k = this.turn = (this.turn + 1) % count;
    if (k >= SPOTS.length) { const id = TRACKS[k - SPOTS.length], { t, gap } = shareAt(id, x, z); if (gap < 26) save.tread(id, t); return; }
    const spot = SPOTS[k], level = save.level(spot.id);
    if (level >= 3) return;
    const away = Math.hypot(spot.x - x, spot.z - z), reach = Math.max(REACH[spot.kind], 40 + (this.radius.get(spot.id) ?? 0));
    if (away < reach) { save.discover(spot.id); if (spot.kind !== 'place' || (afoot && this.walked > 70)) save.explore(spot.id); return; }
    if (level || spot.kind === 'view' || spot.kind === 'jump') return;
    if (away < SIGHT && this.height && this.sees(spot.x, spot.z, away)) { save.spot(spot.id); return; }
    for (const view of LOOKOUTS) if (view.sees.includes(spot.id) && Math.hypot(view.x - x, view.z - z) < 40) save.spot(spot.id);
  }
  /** From the eyes to a roof, over the ground. */
  private sees(x: number, z: number, away: number): boolean {
    const { arena: { focus }, height } = this, eye = focus.y + 1.6, top = height!(x, z) + 9, steps = Math.min(24, Math.ceil(away / 60));
    for (let k = 1; k < steps; k++) { const t = k / steps; if (height!(focus.x + (x - focus.x) * t, focus.z + (z - focus.z) * t) > eye + (top - eye) * t) return false; }
    return true;
  }
}
