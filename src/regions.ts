import { CLIMATES, SITE_NAMES } from './atlas';
import { FEATURE_NOUNS } from './features';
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
    const feature = this.world.featureAt(x, z);
    if (feature && Math.hypot(feature.x - x, feature.z - z) < feature.radius + 120) return climate + ' · ' + name(FEATURE_NOUNS[feature.kind], feature.seed);
    this.current = this.world.region(x, z, this.current);
    return climate + ' · ' + regionName(this.current);
  }
}

const regionName = ({ kind, id }: Region): string => name(kind.nouns, id);

function name(nouns: string[], id: number): string {
  const pick = (list: string[], salt: number) => list[Math.floor(random(id, salt, 700) * list.length)];
  return `${pick(nouns, 2)} ${pick(COMPLEMENTS, 3)}`;
}
