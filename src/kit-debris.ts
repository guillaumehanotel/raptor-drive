import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import type { Material } from './audio/impacts';
import type { Debris, Loose } from './debris';
import { kitExtras, kitObject, type Placed } from './kit';
import type { Terrain } from './terrain';

const NEAR = 150; // m, things left around a place get a body
const FAR = 200;
const PER_FRAME = 2; // bodies made at once

/** What it is made of: shape, kg per m³ of its box, sound. */
const NATURE: Record<string, [shape: 'drum' | 'box' | 'disc', density: number, sound: Material]> = {
  drum: ['drum', 45, 'barrel'], drum_red: ['drum', 60, 'barrel'], barrel: ['drum', 30, 'barrel'], stove: ['drum', 45, 'barrel'], gas: ['drum', 110, 'jerrycan'],
  tire: ['disc', 80, 'tire'], tire_big: ['disc', 90, 'tire'], sheet: ['box', 90, 'metal'], sheet_torn: ['box', 80, 'metal'], pallet: ['box', 130, 'crate'],
  cone: ['box', 40, 'jerrycan'], trashbag: ['box', 40, 'bush'], cistern: ['box', 60, 'barrel'], generator: ['box', 160, 'metal'], blockade: ['box', 900, 'rock'],
  stones: ['box', 700, 'rock'], slab: ['box', 900, 'rock'], rubble: ['box', 400, 'rock'], log: ['box', 120, 'tree'],
};

/** Gives a thing of the kit a body, its origin on the ground as in its file. */
export function release(debris: Debris, name: string, matrix: THREE.Matrix4, groups?: number): Loose {
  const at = new THREE.Vector3(), turn = new THREE.Quaternion(), scale = new THREE.Vector3();
  matrix.decompose(at, turn, scale);
  const { box: [x0, y0, z0, x1, y1, z1] } = kitExtras(name), [kind, density, sound] = NATURE[name] ?? ['box', 120, 'metal'];
  const half = new THREE.Vector3(x1 - x0, Math.max(0.08, y1 - y0), z1 - z0).multiplyScalar(scale.y / 2);
  const middle = new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).multiplyScalar(scale.y);
  const mesh = new THREE.Group(), model = kitObject(name);
  model.scale.setScalar(scale.y);
  model.position.copy(middle).negate();
  mesh.add(model);
  const shape = (kind === 'box' ? RAPIER.ColliderDesc.cuboid(half.x, half.y, half.z) : RAPIER.ColliderDesc.cylinder(half.y, half.x)).setDensity(density);
  if (groups !== undefined) shape.setCollisionGroups(groups);
  const loose = debris.add(mesh, shape, at.add(middle.applyQuaternion(turn)), turn, sound);
  loose.body.sleep();
  return loose;
}

/** The light things of the places around the truck. */
export class KitDebris {
  private readonly places = new Map<object, { things: Loose[]; waiting: Placed[]; matrix: THREE.Matrix4 }>();

  constructor(private readonly terrain: Terrain, private readonly debris: Debris) {}

  update(x: number, z: number): void {
    const present = new Set<object>();
    let made = 0;
    for (const site of this.terrain.loadedSites()) {
      if (!site.loose.length) continue;
      const { position } = site.root, d = Math.hypot(position.x - x, position.z - z);
      let place = this.places.get(site);
      if (d > (place ? FAR : NEAR) + site.radius * 0.5) continue;
      present.add(site);
      if (!place) {
        site.root.updateMatrixWorld();
        this.places.set(site, place = { things: [], waiting: site.loose.slice(), matrix: site.root.matrixWorld });
      }
      while (place.waiting.length && made < PER_FRAME) {
        const { name, matrix } = place.waiting.pop()!, world = matrix.clone().premultiply(place.matrix), e = world.elements;
        e[13] = Math.max(e[13], this.terrain.height(e[12], e[14])) + 0.03;
        place.things.push(release(this.debris, name, world));
        made++;
      }
    }
    for (const [site, { things }] of this.places) {
      if (present.has(site)) continue;
      for (const thing of things) this.debris.remove(thing);
      this.places.delete(site);
    }
  }

  clear(): void {
    for (const { things } of this.places.values()) for (const thing of things) this.debris.remove(thing);
    this.places.clear();
  }
}
