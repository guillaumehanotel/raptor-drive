import type { Act } from '../folk/acts';
import type { Who } from '../folk/species';
import type { Renewal } from '../labs/contract';
import type { PersonId } from './people';

/** Where one is spoken to. `phone` and `radio`: in the cab, or by the garage. */
export const PLACES = ['clock-street', 'balconies', 'dry-harbour', 'three-drops', 'bistro', 'mill', 'train', 'post', 'dam', 'phone', 'radio'] as const;
export type Place = (typeof PLACES)[number];

/** What the player has done, once for all: the six missions, under the name src/atlas/data.ts gives them when it has one, then what the street of the Clock remembers. */
export const DEEDS = {
  'first-delivery': 'P1, l’eau est revenue aux Trois-Gouttes', 'upside-down-mill': 'P2, le moulin à l’envers tourne', 'last-train': 'P3, le train de midi est reparti',
  'sunken-post': 'P4, le courrier de la poste engloutie est sorti', 'dam-root': 'P5, l’eau d’Ambroise est partagée, le barrage laisse passer', 'roots-bistro': 'P6, le bistrot des Racines est ouvert',
  clock: 'La clé de Marthe est sortie de l’horloge, l’heure repart', 'letter-to-dede': 'La lettre d’Augustine est posée devant le garage du Pneu',
} as const;
export type Deed = keyof typeof DEEDS;

/**
 * Done without a word. `note` is a stage direction, in French for the documents: never shown to the player. `prop`: what must be standing there for the
 * gesture to say something. Without one it is only somebody living, and it tells nothing.
 */
export interface Gesture { act: Act; note: string; prop?: string; /** s before what follows, 1.4 when it is not said */ for?: number }
/** Nobody says anything, for that many seconds. A « … » in a line is played too: see `Teller`. */
export interface Silence { silence: number }
/** Said by the one who speaks, said by somebody else, done, or kept quiet. */
export type Beat = string | readonly [who: PersonId, text: string] | Gesture | Silence;

/** When a thing may be said. All that is given must hold. */
export interface When {
  /** Hours of the day, from included, to excluded; 21 to 6 goes through the night. */
  hours?: readonly [from: number, to: number];
  /** State of the place: from this one on, or between two. */
  state?: Renewal | readonly [from: Renewal, to: Renewal];
  done?: Deed | readonly Deed[];
  not?: Deed | readonly Deed[];
  /** Only answers to that: a horn, a shadow, a moment of a mission. */
  cue?: string;
}
export interface Draft extends When {
  /** An answer of somebody else only stands inside a list. */
  say: string | Gesture | readonly Beat[];
  /** Never again in this game. */
  once?: true;
  /** For a cue: what is before the eyes of the player at that moment. */
  moment?: string;
  /** A place this speaks of, by its id in src/canton/plan.ts: something to put on the atlas. */
  hint?: string;
}
export interface Word extends Omit<Draft, 'say'> { id: string; place: Place; who: PersonId; say: readonly Beat[] }

export interface Context {
  /** 0..24. */
  hour: number;
  /** State of the place, 3 when it is not said. */
  state?: Renewal;
  done?: ReadonlySet<string>;
  cue?: string;
  /** Ids of what was heard, oldest first: `hear` keeps it, and it can be saved as it is. */
  heard?: readonly string[];
}

export interface Person {
  /** As it is written before a line. */
  name: string;
  /** What to sculpt; null when nobody of that kind exists yet, or when it is only a voice. */
  kind: Who | null;
  /** French, for the documents: who it is. */
  role: string;
  /** French, for who writes the next lines: what makes the voice, to be recognised without the name. */
  voice?: string;
  /** Signs in one line, 90 when it is not said. Only for the few who cannot stop. */
  breath?: number;
  /** Where the game already seats them: a house of src/quarter/houses (its `folk`), or a file and its list (`harbour/folk.WINCH_FOLK`), and their rank in it. */
  seat?: readonly [part: string, rank: number];
  /** Comes when the place has reached this state. */
  since?: Renewal;
}

/** The words of one person in one place; the key of each makes its id, which must not change once it is saved. */
export const speak = (place: Place, who: PersonId, drafts: Readonly<Record<string, Draft>>): Word[] =>
  Object.entries(drafts).map(([key, { say, ...rest }]) => ({ id: `${place}.${who}.${key}`, place, who, ...rest, say: typeof say === 'string' || 'act' in say ? [say] : say }));
