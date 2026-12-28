import { addJobs, hearOf } from '../atlas/data';
import { save } from '../atlas/save';
import type { PersonId } from '../lore';

/** The eight letters of « La poste engloutie », once out of it: which ones Pete carries, for whom, and which were handed over. Kept in the save. */
export const LETTER_IDS = ['letter-mill', 'letter-train', 'letter-baker', 'letter-rosa', 'letter-soil', 'letter-sea', 'letter-dam', 'letter-dede'] as const;
export type LetterId = (typeof LETTER_IDS)[number];
/** Where it goes, and to whom. No `who`: before a door. */
export const ADDRESS: Readonly<Record<LetterId, { place: string; who?: PersonId }>> = {
  'letter-mill': { place: 'moulin', who: 'philibert' }, 'letter-train': { place: 'train', who: 'celestin' }, 'letter-baker': { place: 'trois-gouttes', who: 'fernand' }, 'letter-rosa': { place: 'corolle', who: 'rosa' },
  'letter-soil': { place: 'corolle', who: 'basile' }, 'letter-sea': { place: 'corolle', who: 'marthe' }, 'letter-dam': { place: 'barrage', who: 'ambroise' }, 'letter-dede': { place: 'pneu-creve' },
};
const TAKEN = 'letters', GIVEN = 'letters-given';
/** What the notebook of the atlas calls it, once Pete has it. */
const ERRAND: Readonly<Record<LetterId, string>> = {
  'letter-mill': 'Une lettre pour Philibert', 'letter-train': 'Une lettre pour Célestin', 'letter-baker': 'Une lettre pour Fernand', 'letter-rosa': 'Une lettre pour Rosa',
  'letter-soil': 'Une lettre pour Basile', 'letter-sea': 'Un grand pli pour Marthe', 'letter-dam': 'Une lettre pour Ambroise', 'letter-dede': 'Une lettre pour André',
};
/** Only those he found: the first delivery offers every job of the list to whoever has finished it. */
function errand(id: LetterId): void { addJobs([{ id, name: ERRAND[id], at: ADDRESS[id].place, side: true }]); save.setJob(id, letters.given(id) ? 'done' : 'taken'); }

export const letters = {
  /** Out of the post office, handed over or not. */
  taken: (id: LetterId): boolean => save.collected(TAKEN).includes(id),
  given: (id: LetterId): boolean => save.collected(GIVEN).includes(id),
  get held(): LetterId[] { return LETTER_IDS.filter((id) => letters.taken(id) && !letters.given(id)); },
  get count(): number { return LETTER_IDS.filter((id) => letters.taken(id)).length; },
  take(id: LetterId): void { save.collect(TAKEN, id); hearOf(save, ADDRESS[id].place); errand(id); },
  give(id: LetterId): void { if (letters.taken(id)) { save.collect(GIVEN, id); errand(id); } },
  /** The one he carries for somebody. */
  for: (who: PersonId): LetterId | null => LETTER_IDS.find((id) => ADDRESS[id].who === who && letters.taken(id) && !letters.given(id)) ?? null,
};
for (const id of LETTER_IDS) if (letters.taken(id)) errand(id);
