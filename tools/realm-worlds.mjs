// Proves that the worlds of the Libre mode have not moved: node tools/realm-worlds.mjs [root of another copy of the game]
// Same number on both copies = same heights, surfaces, roads and places to the last bit, for the five generations.
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { bundle } from './realm-bundle.mjs';

const { World } = await import(await bundle('src/worldgen.ts', process.argv[2] && resolve(process.argv[2])));
for (const gen of [1, 2, 3, 4, 5]) {
  const hash = createHash('sha256');
  for (const seed of [1, 7, 42, 1234]) {
    const world = new World(seed, gen);
    for (let k = 0; k < 6000; k++) {
      // Around the start, then around three places up to 30 km away.
      const [cx, cz] = [[0, 0], [9000, -4000], [-21000, 12000], [6000, 30000]][Math.floor(k / 1500)], x = cx + Math.sin(k * 12.9898) * 1500, z = cz + Math.cos(k * 78.233) * 1500, p = world.place(x, z);
      hash.update(Float64Array.of(p.height, p.rock, p.salt, p.gravel, p.road, p.mud, p.trail, p.heat, world.relief(x, z).height, ...Array.from(world.biomesAt(x, z))));
    }
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const { segments, sites } = world.atlas.district(i, j);
      hash.update(JSON.stringify([segments.map((s) => [s.way, s.x, s.y, s.z, s.dx, s.dz]), sites.map((s) => [s.kind, s.x, s.y, s.z, s.yaw])]));
    }
  }
  console.log(`gen ${gen}`, hash.digest('hex').slice(0, 24));
}
