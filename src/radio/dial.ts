/** Where everything sits on the tuner of the web page. The frequencies are as fictional as the stations, except two that carry theirs in their name. */
export const BAND = { low: 88, high: 108 }; // MHz

const FREQUENCIES: Record<string, number> = {
  'Leonida Jazz Radio': 88.5,
  'Symphony FM': 89.3,
  'Radio On-U': 90.1,
  'Worldwide FM': 90.9,
  'Kaleidoscope FM': 91.7,
  'AfroBank FM': 92.5,
  'Vice City FM': 93.3,
  'Gloriana Blues Radio': 94.1,
  'Back Country Radio': 94.9,
  'Stockyard FM': 95.7,
  'Flash FM': 96.5,
  'Honey FM': 97.3,
  'Emotion 98.3': 98.3,
  'Radio La Ola': 99.1,
  'Cocoteo FM': 99.9,
  'The Vault Radio': 100.7,
  'Dirty South Classics': 101.5,
  'Vice City Rap Radio — VCRR': 102.3,
  'Vice City Rap Radio — VCRR · Bodega the DJ': 103.1,
  'Vice City Rap Radio — VCRR · DJ Stevie J': 103.9,
  'The Sniper of La Perle': 104.7,
  'CircoLoco Records Radio': 105.3,
  "X'mas FM": 105.9,
  'The Chamber 106.6': 106.6,
  'V-Rock': 107.3,
  'Crash FM': 107.9,
};

const tenth = (frequency: number) => Math.round(frequency * 10) / 10;

/** One frequency per station. A newcomer missing from the table lands in the middle of the widest gap. */
export function allocate(names: string[]): Map<string, number> {
  const dial = new Map<string, number>();
  for (const name of names) if (name in FREQUENCIES) dial.set(name, FREQUENCIES[name]);
  for (const name of names) {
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
