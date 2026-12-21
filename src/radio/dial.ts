import type { Station } from './player';

/** Where everything sits on the tuner of the web page. The Pi gives each station its frequency, from the station.json next to its tracks. */
export const BAND = { low: 88, high: 108 }; // MHz

const tenth = (frequency: number) => Math.round(frequency * 10) / 10;

/** One frequency per station. One that comes without lands in the middle of the widest gap. */
export function allocate(stations: Pick<Station, 'name' | 'frequency'>[]): Map<string, number> {
  const dial = new Map<string, number>();
  for (const { name, frequency } of stations) if (frequency) dial.set(name, frequency);
  for (const { name } of stations) {
    if (dial.has(name)) continue;
    const taken = [BAND.low, ...dial.values(), BAND.high].sort((a, b) => a - b);
    let widest = 1;
    for (let i = 2; i < taken.length; i++) if (taken[i] - taken[i - 1] > taken[widest] - taken[widest - 1] + 1e-6) widest = i;
    dial.set(name, tenth((taken[widest] + taken[widest - 1]) / 2));
  }
  return dial;
}

const FM_END = 0.85; // share of the width, the rest is for the auxiliary inputs
const AUX_START = 0.895;
const AUX_END = 0.985;
const MARGIN = 0.6; // MHz beyond both ends of the band

/** 0..1 across the tuner. */
export const place = (frequency: number): number =>
  ((frequency - BAND.low + MARGIN) / (BAND.high - BAND.low + 2 * MARGIN)) * FM_END;

export const auxPlace = (input: number, count: number): number =>
  count < 2 ? (AUX_START + AUX_END) / 2 : AUX_START + ((AUX_END - AUX_START) * input) / (count - 1);

export function nearest(places: number[], at: number): number {
  let best = 0;
  for (let i = 1; i < places.length; i++) if (Math.abs(places[i] - at) < Math.abs(places[best] - at)) best = i;
  return best;
}
