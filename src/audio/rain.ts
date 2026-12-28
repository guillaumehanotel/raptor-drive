import type { Car } from '../vehicle';
import type { WorldAudio } from './world';

/** What the rain meets on its way to the ears of the driver. */
interface Cabin {
  /** How well it keeps the outside out: 0 on a motorbike, 1 in a safe. */
  closed: number;
  /** Loudness of the drops on the roof, and on the glass. */
  roof: number; glass: number;
  /** Hz above which the roof says nothing: a lined roof thuds, a bare sheet rings. */
  tone: number;
  /** Speed of the recording: under 1 for a large empty box, over 1 for a small tin one. */
  pitch: number;
}
const USUAL: Cabin = { closed: 0.82, roof: 0.85, glass: 0.65, tone: 3000, pitch: 1 };
const OPEN: Cabin = { closed: 0, roof: 0, glass: 0, tone: 3000, pitch: 1 };
const CABINS: Partial<Record<Car, Cabin>> = {
  ranger: { closed: 0.92, roof: 0.6, glass: 0.6, tone: 1900, pitch: 0.92 },
  oldtimer: { closed: 0.7, roof: 1, glass: 0.6, tone: 3600, pitch: 1.05 },
  landcruiser: { closed: 0.78, roof: 1, glass: 0.65, tone: 3800, pitch: 1 },
  peugeot: { closed: 0.9, roof: 0.6, glass: 0.7, tone: 2200, pitch: 1 },
  citroen: { closed: 0.55, roof: 1.15, glass: 0.7, tone: 5400, pitch: 1.18 },
  vw: { closed: 0.66, roof: 1.2, glass: 0.75, tone: 1700, pitch: 0.76 },
  multipla: { closed: 0.84, roof: 0.55, glass: 1.15, tone: 2600, pitch: 1 },
  barbie: { closed: 0.1, roof: 0, glass: 0.45, tone: 2600, pitch: 1.05 },
  impala: { closed: 0.78, roof: 0.9, glass: 0.6, tone: 2600, pitch: 0.9 },
  delorean: { closed: 0.88, roof: 1, glass: 0.55, tone: 4600, pitch: 1.1 },
  nissan: { closed: 0.8, roof: 0.8, glass: 0.95, tone: 3300, pitch: 1.06 },
  tuktuk: { closed: 0.25, roof: 0.95, glass: 0.4, tone: 1500, pitch: 1.05 },
  sandshark: { closed: 0.3, roof: 0.4, glass: 0.4, tone: 2600, pitch: 1.1 },
  forklift: { closed: 0.08, roof: 1, glass: 0, tone: 6000, pitch: 1.25 },
  boomlift: { closed: 0.02, roof: 0.35, glass: 0, tone: 6000, pitch: 1.3 },
  verona: OPEN, sv650: OPEN, teemto: { closed: 0.1, roof: 0, glass: 0.45, tone: 2600, pitch: 1.1 },
};
/** How closed the cabin is: 0 on a motorbike, 1 in a safe. */
export const closedOf = (car: Car): number => (CABINS[car] ?? USUAL).closed;
const LEVEL = 0.44;

export interface Downpour {
  rain: number;
  /** Of the ground. */
  wet: number;
  /** Under a roof of rock: 0..1. */
  sheltered: number;
  speed: number;
  /** Wheels on the ground, and on a road: 0..1. */
  contact: number; asphalt: number;
  inside: boolean;
}
export interface RainMix { light: number; heavy: number; roof: number; glass: number; tires: number; tone: number; pitch: number; muffled: number }

const smooth = (a: number, b: number, t: number) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };

/** How loud each layer is: outside the rain itself and the tires, inside the roof and the glass. */
export function rainMix(car: Car, { rain, wet, sheltered, speed, contact, asphalt, inside }: Downpour): RainMix {
  const cabin = CABINS[car] ?? USUAL, open = 1 - sheltered, felt = Math.min(1, rain) ** 0.7, heavy = smooth(0.3, 0.9, rain);
  const ambient = (inside ? 1 - 0.8 * cabin.closed : 1) * felt * (0.28 + 0.72 * open), fast = Math.min(1, speed / 32);
  return {
    light: LEVEL * ambient * (1 - 0.65 * heavy), heavy: LEVEL * ambient * heavy,
    roof: LEVEL * open * felt * cabin.roof * (inside ? 1 : 0.15),
    glass: LEVEL * open * felt * cabin.glass * (inside ? 0.65 * (1 + 0.6 * fast) : 0),
    tires: LEVEL * 1.1 * contact * smooth(0.12, 0.6, wet) * fast ** 1.3 * (0.35 + 0.65 * asphalt) * (inside ? 0.7 - 0.45 * cabin.closed : 0.7),
    tone: cabin.tone, pitch: cabin.pitch, muffled: inside ? 1 - 0.8 * cabin.closed : 1,
  };
}

/** Its own voices: a downpour never takes the place of a train. */
export function playRain(sound: WorldAudio, car: Car, state: Downpour): void {
  const mix = rainMix(car, state), air = 700 + 12300 * mix.muffled;
  sound.bed('rain-light', mix.light, air);
  sound.bed('rain-heavy', mix.heavy, air);
  sound.bed('rain-roof', mix.roof, mix.tone, mix.pitch);
  sound.bed('rain-glass', mix.glass, 7000);
  sound.bed('wet-tires', mix.tires, 1200 + 8000 * mix.muffled, 0.8 + 0.35 * Math.min(1, state.speed / 45));
}
