import { PEOPLE, type PersonId } from './people';
import type { Gesture, Word } from './types';

/** What says a line on the screen: `Talk` of src/adventure/talk.ts. */
export interface Mouth { say(who: string, text: string, stays?: boolean): void; readonly busy: boolean }

/** s of a « … » in the middle of a line, then before a line which begins with one; s after a gesture; s before a word that may be dropped is too old. */
const DOTS = 1.3, BEFORE = 0.9, GESTURE = 1.4, OLD = 5;
interface Step { who: PersonId; text?: string; act?: Gesture; quiet: number; /** The first one of a word that may be dropped. */ fleeting: boolean; head: boolean; age: number }

/** A sign never starts a line of the screen. */
const tie = (text: string): string => text.replace(/ (?=[?!:;»])/g, '\u00a0').replace(/« /g, '«\u00a0');

/**
 * Plays words one beat after the other: a line, a silence, a gesture, the next line. `Talk` alone runs the lines together, and it does not say when one is over
 * otherwise than by `busy`: nothing is given to it before it has finished. One Teller for each Talk.
 */
export class Teller {
  private steps: Step[] = [];
  private quiet = 0;
  constructor(private readonly mouth: Mouth, private readonly act?: (who: PersonId, what: Gesture) => void) {}
  get busy(): boolean { return this.quiet > 0 || this.steps.length > 0 || this.mouth.busy; }

  /** A word that does not stay is dropped when it could not begin within a few seconds: it was about something already done. */
  tell(word: Word, stays = true): void {
    let head = true;
    const add = (who: PersonId, step: Partial<Step>): void => { this.steps.push({ who, quiet: 0, fleeting: !stays, head, age: 0, ...step }); head = false; };
    for (const beat of word.say) {
      if (typeof beat === 'object' && 'silence' in beat) { add(word.who, { quiet: beat.silence }); continue; }
      if (typeof beat === 'object' && 'act' in beat) { add(word.who, { act: beat, quiet: beat.for ?? GESTURE }); continue; }
      const [who, text] = typeof beat === 'string' ? [word.who, beat] : beat;
      text.split(/(?<=\S) … /).forEach((part, k) => {
        if (k) add(who, { quiet: DOTS }); else if (part.startsWith('…')) add(who, { quiet: BEFORE });
        add(who, { text: tie(part) });
      });
    }
  }
  hush(): void { this.steps.length = 0; this.quiet = 0; }

  update(dt: number): void {
    const { steps } = this;
    if (!steps.length && this.quiet <= 0) return;
    for (const one of steps) one.age += dt;
    if (this.mouth.busy || (this.quiet -= dt) > 0) return;
    this.quiet = 0;
    while (steps.length && steps[0].head && steps[0].fleeting && steps[0].age > OLD) { steps.shift(); while (steps.length && !steps[0].head) steps.shift(); }
    const next = steps.shift();
    if (!next) return;
    if (next.act) this.act?.(next.who, next.act);
    if (next.text) this.mouth.say(PEOPLE[next.who].name, next.text, true);
    this.quiet = next.quiet;
  }
}
