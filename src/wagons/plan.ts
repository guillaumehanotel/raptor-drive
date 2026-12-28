/** The wagons of the inhabitants, without their drawings: what the lab, the canton and the workshop all need to know. */
export interface Axle {
  /** `spoke`: wood and iron. `tyre`: rubber. */
  kind: 'spoke' | 'tyre';
  /** m, from the middle to each wheel. 0: a single one. */
  x: number;
  z: number;
  /** m. */
  r: number; w: number;
  /** What its rim is painted with. */
  rim?: number;
}
export type WagonId = 'jug' | 'oven' | 'barge' | 'stairs' | 'pod' | 'grove';
export interface Wagon {
  id: WagonId; name: string;
  /** Who drives it, and what for. */
  trade: string;
  /** m, all of it. */
  long: number; wide: number; high: number;
  axles: readonly Axle[];
}
export const WAGONS: readonly Wagon[] = [
  { id: 'jug', name: 'La Cruche', trade: 'La porteuse d’eau', long: 4.9, wide: 2.0, high: 3.9, axles: [{ kind: 'tyre', x: 0.84, z: 1.5, r: 0.44, w: 0.27 }, { kind: 'tyre', x: 0.86, z: -0.95, r: 0.56, w: 0.36 }] },
  { id: 'oven', name: 'Le Fournil', trade: 'La boulangère', long: 3.1, wide: 1.45, high: 2.8, axles: [{ kind: 'spoke', x: 0.68, z: 0.62, r: 0.46, w: 0.1 }, { kind: 'spoke', x: 0, z: -1.2, r: 0.42, w: 0.09 }] },
  { id: 'barge', name: 'La Marée', trade: 'Le saunier', long: 5.2, wide: 3.1, high: 6.4, axles: [{ kind: 'spoke', x: 1.42, z: -0.75, r: 0.66, w: 0.26 }, { kind: 'spoke', x: 0, z: 1.75, r: 0.42, w: 0.22 }] },
  { id: 'stairs', name: 'Le Palier', trade: 'Le passeur d’étages', long: 5.6, wide: 1.95, high: 3.6, axles: [{ kind: 'tyre', x: 0.84, z: 1.3, r: 0.56, w: 0.3, rim: 0xe3cfa2 }, { kind: 'tyre', x: 0.86, z: -1.75, r: 0.36, w: 0.24, rim: 0xe3cfa2 }] },
  { id: 'pod', name: 'La Cosse', trade: 'La Compagnie', long: 8.0, wide: 2.3, high: 3.1, axles: [{ kind: 'tyre', x: 0.88, z: 2.15, r: 0.5, w: 0.3, rim: 0xa83a2c }, { kind: 'tyre', x: 0.88, z: -2.0, r: 0.5, w: 0.34, rim: 0xa83a2c }] },
  { id: 'grove', name: 'Le Dernier Banc', trade: 'Les passeurs d’anciens', long: 6.4, wide: 2.2, high: 5.0, axles: [{ kind: 'spoke', x: 0.96, z: 1.25, r: 0.56, w: 0.12 }, { kind: 'spoke', x: 0.98, z: -1.25, r: 0.68, w: 0.12 }] },
];
export const wagon = (id: WagonId): Wagon => WAGONS.find((one) => one.id === id)!;
