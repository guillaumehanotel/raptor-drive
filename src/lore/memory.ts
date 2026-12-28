import { hear, pick, type Context, type PersonId, type Place, type Teller, type Word } from '.';

/**
 * What was heard in this game, kept in localStorage under `key`, and the way to speak to somebody. One for the whole game:
 *   const memory = new Memory(new Teller(talk), 'jpl-heard');            and `memory.teller.update(dt)` at each image
 *   memory.speak('clock-street', 'rosa', { hour, state, done }) || nod();
 */
export class Memory {
  private heard: string[] = [];
  constructor(readonly teller: Teller, private readonly key?: string) {
    try { const kept: unknown = JSON.parse((key && localStorage.getItem(key)) || '[]'); if (Array.isArray(kept)) this.heard = kept.filter((id): id is string => typeof id === 'string'); } catch { /* unreadable: nothing was heard */ }
  }
  /** False when there is nothing new to say: a nod will do. Not to be called at every image. */
  speak(place: Place, who: PersonId, now: Omit<Context, 'heard'>): boolean {
    const word = pick(place, who, { ...now, heard: this.heard });
    if (!word) return false;
    this.keep(hear(this.heard, word));
    this.teller.tell(word);
    return true;
  }
  /** Oldest first, for `onCue`. */
  get known(): readonly string[] { return this.heard; }
  /** A word chosen elsewhere is said, and kept. */
  tell(word: Word, stays = true): void { this.keep(hear(this.heard, word)); this.teller.tell(word, stays); }
  /** A place which begins again from nothing. */
  forget(place: Place): void { this.keep(this.heard.filter((id) => !id.startsWith(`${place}.`))); }
  private keep(heard: string[]): void { this.heard = heard; if (this.key) try { localStorage.setItem(this.key, JSON.stringify(heard)); } catch { /* private browsing */ } }
}
