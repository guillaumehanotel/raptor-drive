import { CLIMATES, SITE_NAMES } from './atlas';
import { random } from './noise';
import type { World } from './worldgen';

const CELL = 950; // m, about one region per cell
const SWITCH_MARGIN = 45; // m, so the name does not flicker on a border

type Kind = 'dunes' | 'rock' | 'salt' | 'gravel';
const NOUNS: Record<Kind, string[]> = {
  dunes: ['Erg', 'Dunes', 'Grand Erg'],
  rock: ['Canyon', 'Mesas', 'Falaises'],
  salt: ['Sebkha', 'Lac salé'],
  gravel: ['Reg', 'Plaine'],
};
const COMPLEMENTS = [
  'du Scorpion', 'de la Soif', 'des Vents', 'du Fennec', 'de la Lune', 'des Mirages', 'du Silence', 'des Nomades',
  "de l'Aigle", 'du Chacal', 'des Cendres', 'de la Vipère', 'du Sirocco', 'des Sept Puits', "de l'Acacia", 'du Vieux Puits',
  'des Étoiles', 'de la Gazelle', 'du Corbeau', 'de la Main Rouge', 'des Caravanes', "de l'Oubli", 'du Lézard', 'de la Braise',
];

interface Region {
  x: number;
  z: number;
  name: string;
}

/** Splits the endless desert into named regions. The noun says what is really there. */
export class Regions {
  private readonly known = new Map<string, Region>();
  private current: Region | null = null;

  private world: World;

  constructor(private readonly terrain: { readonly generator: World }) {
    this.world = terrain.generator;
  }

  at(x: number, z: number): string {
    if (this.world !== this.terrain.generator) {
      this.world = this.terrain.generator;
      this.known.clear();
      this.current = null;
    }
    const atlas = this.world.atlas;
    const site = atlas.nearby(x, z);
    const climate = CLIMATES[atlas.climate];
    if (site) return climate + ' · ' + SITE_NAMES[site.kind];
    const [cx, cz] = [Math.floor(x / CELL), Math.floor(z / CELL)];
    let best: Region | null = null;
    let nearest = Infinity;
    for (let j = cz - 1; j <= cz + 1; j++) {
      for (let i = cx - 1; i <= cx + 1; i++) {
        const region = this.region(i, j);
        const d = Math.hypot(region.x - x, region.z - z) - (region === this.current ? SWITCH_MARGIN : 0);
        if (d < nearest) [nearest, best] = [d, region];
      }
    }
    this.current = best;
    return climate + ' · ' + best!.name;
  }

  private region(cx: number, cz: number): Region {
    const key = `${cx},${cz}`;
    const known = this.known.get(key);
    if (known) return known;
    const seed = this.world.seed * 1000 + 700;
    const x = (cx + 0.15 + 0.7 * random(cx, cz, seed)) * CELL;
    const z = (cz + 0.15 + 0.7 * random(cx, cz, seed + 1)) * CELL;
    const share = { rock: 0, salt: 0, gravel: 0 };
    const samples = 24;
    for (let k = 0; k < samples; k++) {
      const r = CELL * 0.42 * Math.sqrt((k + 0.5) / samples);
      const p = this.world.place(x + Math.cos(k * 2.4) * r, z + Math.sin(k * 2.4) * r);
      share.rock += p.rock / samples;
      share.salt += p.salt / samples;
      share.gravel += p.gravel / samples;
    }
    // Cliffs are seen from afar: a few are enough to name the place.
    const kind: Kind = share.rock > 0.14 ? 'rock' : share.salt > 0.28 ? 'salt' : share.gravel > 0.5 ? 'gravel' : 'dunes';
    const pick = (list: string[], salt: number) => list[Math.floor(random(cx, cz, seed + salt) * list.length)];
    const region = { x, z, name: `${pick(NOUNS[kind], 2)} ${pick(COMPLEMENTS, 3)}` };
    this.known.set(key, region);
    return region;
  }
}
