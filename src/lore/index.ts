import { CALLS, RADIO } from './air';
import { BISTRO } from './bistro';
import { DAM, MILL, POST, TRAIN } from './missions';
import { PEOPLE, type PersonId } from './people';
import { FIRST_DELIVERY, RELAY } from './relay';
import { STREET } from './street';
import { BALCONIES, HARBOUR } from './towns';
import type { Context, Gesture, Place, Word } from './types';

export { PEOPLE, type PersonId } from './people';
export { DEEDS, PLACES, type Beat, type Context, type Deed, type Gesture, type Person, type Place, type When, type Word } from './types';

export const WORDS: readonly Word[] = [...STREET, ...BALCONIES, ...HARBOUR, ...FIRST_DELIVERY, ...RELAY, ...MILL, ...TRAIN, ...POST, ...DAM, ...BISTRO, ...CALLS, ...RADIO];

const mouths = new Map<string, Word[]>(), cues = new Map<string, Word[]>();
const file = (under: Map<string, Word[]>, key: string, word: Word): void => { const list = under.get(key); if (list) list.push(word); else under.set(key, [word]); };
for (const word of WORDS) { file(mouths, `${word.place}/${word.who}`, word); if (word.cue) file(cues, `${word.place}/${word.cue}`, word); }

const all = <T>(some: T | readonly T[] | undefined): readonly T[] => (some === undefined ? [] : Array.isArray(some) ? some : [some as T]);
/** Whether a word may be said now, whatever was heard before. */
export function fits({ hours, state, done, not, cue }: Word, now: Context): boolean {
  if (cue !== now.cue) return false;
  if (hours) { const [from, to] = hours, { hour } = now; if (from < to ? hour < from || hour >= to : hour < from && hour >= to) return false; }
  if (state !== undefined) { const is = now.state ?? 3, [from, to] = typeof state === 'number' ? [state, 3] : state; if (is < from || is > to) return false; }
  return all(done).every((deed) => now.done?.has(deed)) && !all(not).some((deed) => now.done?.has(deed));
}
/** How much a word belongs to this very moment: what is said only once first, then news, then what the place has become, then the hour. */
const close = ({ once, done, state, hours, not }: Word): number => (once ? 8 : 0) + (done ? 4 : 0) + (state !== undefined ? 2 : 0) + (hours ? 1 : 0) + (not ? 1 : 0);

/** Things heard since, before one says it again. */
const SOON = 6;
const silent = ({ say }: Word): boolean => say.every((beat) => typeof beat === 'object' && 'act' in beat);

function choose(words: readonly Word[] | undefined, now: Context): Word | null {
  if (!words) return null;
  const heard = now.heard ?? [];
  let best: Word | null = null, bestAge = 0;
  for (const word of words) {
    if (!fits(word, now)) continue;
    const age = heard.lastIndexOf(word.id);
    // The same sentence never comes back before six other things were heard, from anybody. What is done can be done again.
    if (age >= 0 && (word.once || (!word.cue && !silent(word) && heard.length - 1 - age < SOON))) continue;
    // What was never heard goes first, the closest to the moment before the others; then what was heard the longest ago.
    if (!best || age < bestAge || (age === bestAge && close(word) > close(best))) { best = word; bestAge = age; }
  }
  return best;
}
/**
 * What `who` says in `place`, or null when there is nothing to add yet (a nod will do, and one comes back later). Pure: give it what was heard, and keep
 * the answer with `hear`. With a cue, only what answers that cue. For when somebody is spoken to, not for every image.
 */
export const pick = (place: Place, who: PersonId, now: Context): Word | null => choose(mouths.get(`${place}/${who}`), now);
/** The same for a moment of a mission, whoever has something to say about it. */
export const onCue = (place: Place, cue: string, now: Context): Word | null => choose(cues.get(`${place}/${cue}`), { ...now, cue });

/** The list of what was heard, with one more: the oldest first, each one once, so that it never grows past WORDS. */
export const hear = (heard: readonly string[], { id }: Word): string[] => { const next = heard.filter((one) => one !== id); next.push(id); return next; };

/** Hands a word to src/adventure/talk.ts: `tell(word, (who, text) => talk.say(who, text, true))`. What is done without a word goes to `act`, at once: Talk does not say when a line is over. */
export function tell(word: Word, say: (who: string, text: string) => void, act?: (who: PersonId, what: Gesture) => void): void {
  for (const beat of word.say) {
    if (typeof beat === 'string') say(PEOPLE[word.who].name, beat);
    else if ('act' in beat) act?.(word.who, beat);
    else say(PEOPLE[beat[0]].name, beat[1]);
  }
}
