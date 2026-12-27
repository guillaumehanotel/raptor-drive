import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { cactusModels } from '../cactus';
import type { Arena, Part } from '../labs/contract';
import { paint, rock } from '../labs/driving/shapes';
import { random } from '../noise';
import { along } from '../relay/site';
import type { Way } from './way';

const GAP = 48, TALL = 6.4, ASIDE = 7.5, BLOCK = 420, WIDE = 380; // m
const KINDS = [
  { name: 'saguaro_a', share: 0.16, size: [2.6, 4.6], trunk: 0.13 }, { name: 'saguaro_c', share: 0.27, size: [2.4, 4.2], trunk: 0.13 }, { name: 'joshua_b', share: 0.4, size: [2.2, 3.8], trunk: 0.13 },
  { name: 'spinifex_a', share: 0.66, size: [0.8, 1.7], trunk: 0 }, { name: 'barrel_a', share: 0.74, size: [0.8, 1.4], trunk: 0 }, { name: 'rock_c', share: 0.86, size: [0.6, 1.6], trunk: 0 }, { name: 'rock_b', share: 0.97, size: [0.8, 2.6], trunk: 0.8 }, { name: 'rock_a', share: 1, size: [2, 4.4], trunk: 0.8 },
] as const;

/** The telegraph poles to follow, and what grows along the way. Everything stands still: cut in blocks, the camera skips most of it. */
export class Roadside implements Part {
  private readonly meshes: THREE.InstancedMesh[] = [];
  private readonly wires: THREE.LineSegments;

  constructor(private readonly arena: Arena, way: Way, height: (x: number, z: number) => number, bare: (x: number, z: number) => boolean) {
    const { scene, world } = arena, blocks = new Map<string, Map<string, THREE.Matrix4[]>>(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), matrix = new THREE.Matrix4();
    const put = (x: number, z: number, name: string) => { const key = `${Math.floor(x / BLOCK)}:${Math.floor(z / BLOCK)}`, block = blocks.get(key) ?? new Map<string, THREE.Matrix4[]>(); blocks.set(key, block); const list = block.get(name) ?? []; block.set(name, list); list.push(matrix.clone()); };
    const stand = (x: number, z: number, y: number, radius: number, tall: number) => world.createCollider(RAPIER.ColliderDesc.cylinder(tall / 2, radius).setTranslation(x, y + tall / 2, z));

    // Poles, on the same side all the way.
    const heads: [THREE.Vector3, number][] = [];
    let left = 20;
    for (let k = 0; k + 1 < way.road.length; k++) {
      const [ax, az] = way.road[k], [bx, bz] = way.road[k + 1], long = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / long, dz = (bz - az) / long;
      for (; left < long; left += GAP) {
        const x = ax + dx * left - dz * ASIDE, z = az + dz * left + dx * ASIDE;
        if (bare(x, z)) continue;
        const y = height(x, z), heading = Math.atan2(dx, dz), n = heads.length;
        matrix.compose(new THREE.Vector3(x, y - 0.2, z), turn.setFromEuler(new THREE.Euler((random(n, 1, 5) - 0.5) * 0.09, heading, (random(n, 2, 5) - 0.5) * 0.12)), new THREE.Vector3(1, 1, 1));
        put(x, z, 'pole');
        stand(x, z, y, 0.14, TALL);
        heads.push([new THREE.Vector3(x, y + TALL - 0.55, z), heading]);
      }
      left -= long;
    }
    const wire: number[] = [];
    for (let k = 1; k < heads.length; k++) {
      const [a, ha] = heads[k - 1], [b, hb] = heads[k];
      if (a.distanceTo(b) > GAP * 1.6) continue;
      for (const s of [-0.72, 0.72]) for (let n = 0; n < 8; n++) for (const t of [n / 8, (n + 1) / 8]) wire.push(a.x + (b.x - a.x) * t + s * Math.cos(ha + (hb - ha) * t), a.y + (b.y - a.y) * t - 3.2 * t * (1 - t), a.z + (b.z - a.z) * t - s * Math.sin(ha + (hb - ha) * t));
    }
    this.wires = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)), new THREE.LineBasicMaterial({ color: 0x2b2420 }));
    scene.add(this.wires);

    // Plants and stones, thinner away from the road.
    const step = 17, xs = way.road.map(([x]) => x), zs = way.road.map(([, z]) => z), x0 = Math.min(...xs) - WIDE, x1 = Math.max(...xs) + WIDE, z0 = Math.min(...zs) - WIDE, z1 = Math.max(...zs) + WIDE;
    for (let i = Math.floor(x0 / step); i < x1 / step; i++) for (let j = Math.floor(z0 / step); j < z1 / step; j++) {
      const x = (i + random(i, j, 11)) * step, z = (j + random(i, j, 12)) * step, [gap] = along(way.road, x, z);
      if (gap < 9.5 || gap > WIDE || random(i, j, 13) > 0.62 - gap / 900 || bare(x, z)) continue;
      const y = height(x, z);
      if (Math.abs(height(x + 2, z) - y) + Math.abs(height(x, z + 2) - y) > 2.2) continue;
      const roll = random(i, j, 14), kind = KINDS.find((one) => roll < one.share)!, size = kind.size[0] + (kind.size[1] - kind.size[0]) * random(i, j, 15);
      matrix.compose(new THREE.Vector3(x, y - 0.06 * size, z), turn.setFromAxisAngle(up, random(i, j, 16) * 6.28), new THREE.Vector3(size, size, size));
      put(x, z, `${kind.name}_${gap < 26 ? 'near' : 'far'}`);
      if (kind.trunk * size > 0.25 && gap < 160) stand(x, z, y, kind.trunk * size, kind.trunk > 0.5 ? size : size * 1.9);
    }
    const models = new Map(cactusModels().map((one) => [one.name, (one as THREE.Mesh).geometry]));
    for (const [name, tall] of [['rock_a', 0.8], ['rock_b', 1.7], ['rock_c', 0.7]] as const) { models.set(`${name}_near`, rock(name.charCodeAt(5), tall, 2)); models.set(`${name}_far`, rock(name.charCodeAt(5), tall, 1)); }
    models.set('pole', pole());
    for (const block of blocks.values()) for (const [name, all] of block) {
      const mesh = new THREE.InstancedMesh(models.get(name)!, paint, all.length);
      all.forEach((one, k) => mesh.setMatrixAt(k, one));
      mesh.computeBoundingSphere();
      mesh.castShadow = name === 'pole' || name.endsWith('near');
      mesh.receiveShadow = true;
      this.meshes.push(mesh);
      scene.add(mesh);
    }
    arena.add(this);
  }
  dispose(): void { for (const one of this.meshes) { one.removeFromParent(); one.dispose(); } this.wires.removeFromParent(); this.wires.geometry.dispose(); }
}

function pole(): THREE.BufferGeometry {
  const parts = [new THREE.CylinderGeometry(0.1, 0.15, TALL, 7, 1).translate(0, TALL / 2, 0), new THREE.BoxGeometry(1.8, 0.13, 0.13).translate(0, TALL - 0.75, 0)], position: number[] = [], normal: number[] = [], color: number[] = [], tint = new THREE.Color();
  for (const s of [-0.72, 0.72]) parts.push(new THREE.CylinderGeometry(0.06, 0.08, 0.2, 6).translate(s, TALL - 0.6, 0));
  parts.forEach((one, k) => {
    const flat = one.toNonIndexed();
    position.push(...flat.attributes.position.array); normal.push(...flat.attributes.normal.array);
    tint.set(k < 2 ? 0x6b4a33 : 0x59c0b0);
    for (let n = 0; n < flat.attributes.position.count; n++) color.push(tint.r, tint.g, tint.b);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  return geometry;
}
