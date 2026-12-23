import { CLIMATES, SITE_NAMES } from './atlas';
import { strongest } from './biome-map';
import { FEATURE_NOUNS } from './features';
import type { Region } from './geography';
import { random } from './noise';
import type { World } from './worldgen';

const COMPLEMENTS = [
  'du Scorpion', 'de la Soif', 'des Vents', 'du Fennec', 'de la Lune', 'des Mirages', 'du Silence', 'des Nomades',
  "de l'Aigle", 'du Chacal', 'des Cendres', 'de la Vipère', 'du Sirocco', 'des Sept Puits', "de l'Acacia", 'du Vieux Puits',
  'des Étoiles', 'de la Gazelle', 'du Corbeau', 'de la Main Rouge', 'des Caravanes', "de l'Oubli", 'du Lézard', 'de la Braise',
];

const LEAD = 0.15; // of the ground: what a desert needs over the last one before its name is written

/** Names the regions of the geography. The noun says what is there, the seed picks the rest. */
export class Regions {
  private current?: Region;
  private desert = -1;
  private world: World;

  constructor(private readonly terrain: { readonly generator: World }) {
    this.world = terrain.generator;
  }

  at(x: number, z: number): string {
    if (this.world !== this.terrain.generator) {
      this.world = this.terrain.generator;
      this.current = undefined;
      this.desert = -1;
    }
    const { atlas } = this.world;
    const site = atlas.nearby(x, z);
    const climate = CLIMATES[this.climate(x, z)];
    if (site) return climate + ' · ' + SITE_NAMES[site.kind];
    const feature = this.world.featureAt(x, z);
    if (feature && Math.hypot(feature.x - x, feature.z - z) < feature.radius + 120) return climate + ' · ' + name(FEATURE_NOUNS[feature.kind], feature.seed);
    this.current = this.world.region(x, z, this.current);
    return climate + ' · ' + regionName(this.current);
  }

  /** Driving along a border must not change the name back and forth. */
  private climate(x: number, z: number): number {
    const shares = this.world.biomesAt(x, z), best = strongest(shares);
    if (this.desert < 0 || shares[best] > shares[this.desert] + LEAD) this.desert = best;
    return this.desert;
  }
}

const regionName = ({ kind, id }: Region): string => name(kind.nouns, id);

function name(nouns: string[], id: number): string {
  const pick = (list: string[], salt: number) => list[Math.floor(random(id, salt, 700) * list.length)];
  return `${pick(nouns, 2)} ${pick(COMPLEMENTS, 3)}`;
}
