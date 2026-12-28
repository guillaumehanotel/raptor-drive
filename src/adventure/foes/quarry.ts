import * as THREE from 'three';
import { type Foe, nobody, type Zombies } from '../../zombies';

/** Something the revolver may go for: a creature, a switch, a barrel. */
export interface Game {
  /** Its feet, or its lowest point. */
  readonly at: THREE.Vector3;
  tall: number; // m
  wide: number; // m, half
  /** 0..1: how soon it can hurt. A thing: 0. */
  menace: number;
  /** Bullets it still takes. */
  hits: number;
  /** False: nobody sees it. */
  ready?(): boolean;
  struck(way: THREE.Vector3, point: THREE.Vector3, last: boolean): 'down' | 'hurt' | null;
}

/**
 * Answers the revolver in the place of the zombies of the desert (src/zombies.ts): same questions, same help to aim.
 *   const quarry = new Quarry();
 *   Stage.open({ …, armed: true, foes: quarry.zombies });
 */
export class Quarry {
  enabled = true;
  private readonly all = new Map<number, Game>();
  private next = 1;
  private readonly ids = new Map<Game, number>();

  get zombies(): Zombies { return this as unknown as Zombies; }
  get size(): number { return this.all.size; }
  add<T extends Game>(game: T): T { this.ids.set(game, this.next); this.all.set(this.next++, game); return game; }
  remove(game: Game): void { const id = this.ids.get(game); if (id) this.all.delete(id); this.ids.delete(game); }

  /** The most pressing one around, for who decides what the trigger does. */
  each(see: (game: Game) => void): void { for (const one of this.all.values()) if (!one.ready || one.ready()) see(one); }

  private tell(id: number, one: Game, out: Foe): void { out.id = id; out.at.copy(one.at); out.tall = one.tall; out.wide = one.wide; out.menace = one.menace; out.hits = one.hits; out.uruk = false; }

  around(from: THREE.Vector3, range: number, out: Foe[]): number {
    let n = 0;
    for (const [id, one] of this.all) if ((!one.ready || one.ready()) && one.at.distanceToSquared(from) < range * range) this.tell(id, one, out[n++] ??= nobody());
    return n;
  }
  find(id: number, _from: THREE.Vector3, out: Foe): boolean {
    const one = this.all.get(id);
    if (!one || (one.ready && !one.ready())) return false;
    this.tell(id, one, out);
    return true;
  }
  /** The first one on a line, an upright capsule each. `way` of length 1. */
  trace(from: THREE.Vector3, way: THREE.Vector3, range: number, out: Foe): number {
    let best = Infinity, found = 0;
    const flat = Math.hypot(way.x, way.z) || 1e-6;
    for (const [id, one] of this.all) {
      if (one.ready && !one.ready()) continue;
      const x = one.at.x - from.x, z = one.at.z - from.z, along = (x * way.x + z * way.z) / flat, aside = Math.abs(x * way.z - z * way.x) / flat;
      if (along < 0 || aside > one.wide) continue;
      const t = Math.max(0, (along - Math.sqrt(one.wide ** 2 - aside ** 2)) / flat), y = from.y + way.y * t - one.at.y;
      if (t < best && t < range && y > -0.1 && y < one.tall + 0.05) [best, found] = [t, id];
    }
    if (found) this.tell(found, this.all.get(found)!, out);
    return best;
  }
  shoot(id: number, point: THREE.Vector3, way: THREE.Vector3, _view: number, _loud: number, last = false): 'down' | 'hurt' | null { return this.all.get(id)?.struck(way, point, last) ?? null; }
}
