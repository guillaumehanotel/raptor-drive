import { CLIMATES, SITE_NAMES } from './atlas';
import type { Region } from './geography';
import { random } from './noise';
import type { World } from './worldgen';

const COMPLEMENTS = [
  'du Scorpion', 'de la Soif', 'des Vents', 'du Fennec', 'de la Lune', 'des Mirages', 'du Silence', 'des Nomades',
  "de l'Aigle", 'du Chacal', 'des Cendres', 'de la Vipère', 'du Sirocco', 'des Sept Puits', "de l'Acacia", 'du Vieux Puits',
  'des Étoiles', 'de la Gazelle', 'du Corbeau', 'de la Main Rouge', 'des Caravanes', "de l'Oubli", 'du Lézard', 'de la Braise',
];

/** Names the regions of the geography. The noun says what is there, the seed picks the rest. */
export class Regions {
  private current?: Region;
  private world: World;

  constructor(private readonly terrain: { readonly generator: World }) {
    this.world = terrain.generator;
  }

  at(x: number, z: number): string {
    if (this.world !== this.terrain.generator) {
      this.world = this.terrain.generator;
      this.current = undefined;
    }
    const { atlas } = this.world;
    const site = atlas.nearby(x, z);
    const climate = CLIMATES[atlas.climate];
    if (site) return climate + ' · ' + SITE_NAMES[site.kind];
    this.current = this.world.region(x, z, this.current);
    return climate + ' · ' + regionName(this.current);
  }
}

export function regionName({ kind, id }: Region): string {
  const pick = (list: string[], salt: number) => list[Math.floor(random(id, salt, 700) * list.length)];
  return `${pick(kind.nouns, 2)} ${pick(COMPLEMENTS, 3)}`;
}
