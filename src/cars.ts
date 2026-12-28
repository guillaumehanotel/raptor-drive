import type { Car } from './vehicle';

/** `short` is what fits under a thumbnail. */
export const NAMES: Record<Car, { full: string; short: string }> = {
  ranger: { full: 'Ford Ranger Raptor', short: 'Ranger Raptor' },
  peugeot: { full: 'Peugeot 308', short: 'Peugeot 308' },
  oldtimer: { full: 'Le vieux camion de Pete', short: 'Vieux camion' },
  landcruiser: { full: 'Toyota Land Cruiser Troop Carrier', short: 'Land Cruiser' },
  tuktuk: { full: 'Tuk-tuk', short: 'Tuk-tuk' },
  verona: { full: 'Ardis Verona 28″', short: 'Verona 28″' },
  vw: { full: 'VW Van', short: 'VW Van' },
  teemto: { full: 'Teemto Podracer', short: 'Podracer' },
  multipla: { full: 'Fiat Multipla', short: 'Multipla' },
  barbie: { full: 'Décapotable Barbie', short: 'Barbie' },
  impala: { full: 'Chevrolet Impala 1967', short: 'Impala 1967' },
  sandshark: { full: 'Sandshark', short: 'Sandshark' },
  hopper: { full: 'Dune Hopper', short: 'Dune Hopper' },
  delorean: { full: 'DeLorean', short: 'DeLorean' },
  citroen: { full: 'Citroën 2CV Charleston', short: '2CV' },
  sv650: { full: 'Suzuki SV650', short: 'SV650' },
  gti: { full: 'Peugeot 205 GTI', short: '205 GTI' },
  nissan: { full: 'Nissan 200SX S13', short: '200SX' },
  forklift: { full: 'Chariot élévateur', short: 'Chariot' },
  boomlift: { full: 'Nacelle Manitou', short: 'Nacelle' },
};
