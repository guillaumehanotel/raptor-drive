import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { cactusModels } from '../../cactus';
import { fbm, random } from '../../noise';
import type { Part } from '../contract';
import type { Stage } from '../stage';
import { brineAt, height, LAKE_LEVEL, LAND, offRoad, offTrack, STOPS } from './land';
import { paint, rock } from './shapes';

interface Kind { near: THREE.InstancedMesh; far: THREE.InstancedMesh; close: number; reach: number; matrices: Float32Array; cells: Map<number, [first: number, count: number]> }
const CELL = 100, ROOM = 3300, STEP = 21, MOVE = 20; // m
const cellOf = (x: number, z: number) => (Math.floor(x / CELL) + 100) * 1000 + Math.floor(z / CELL) + 100;
/** `close`: m under which the fine model is drawn, `reach`: m past which nothing is. `solid`: radius and height of the trunk, for a scale of 1. */
const KINDS = {
  saguaro_a: { close: 130, reach: 1100, solid: [0.13, 2.2] }, saguaro_c: { close: 130, reach: 1100, solid: [0.13, 2.5] }, saguaro_d: { close: 130, reach: 1000, solid: [0.13, 1.9] },
  joshua_b: { close: 110, reach: 800, solid: [0.13, 1.6] }, barrel_a: { close: 90, reach: 260, solid: null }, spinifex_a: { close: 60, reach: 330, solid: null }, tufa_a: { close: 130, reach: 1000, solid: [0.4, 1] },
  rock_a: { close: 160, reach: 1300, solid: [0.8, 0.8] }, rock_b: { close: 160, reach: 1500, solid: [0.8, 1.6] }, rock_c: { close: 90, reach: 420, solid: null },
} as const;
type Name = keyof typeof KINDS;

/** Plants and stones of the whole country, two draws for each kind: the instances are chosen again as one moves. */
export class Scatter implements Part {
  private readonly kinds: Kind[] = [];
  private readonly seen = new THREE.Vector2(Infinity, 0);
  private turn = Infinity;
  count = 0;

  constructor(private readonly stage: Stage) {
    const models = new Map(cactusModels().map((o) => [o.name, (o as THREE.Mesh).geometry]));
    for (const [k, tall] of [['rock_a', 0.8], ['rock_b', 1.7], ['rock_c', 0.7]] as const) { models.set(`${k}_near`, rock(k.charCodeAt(5), tall, 2)); models.set(`${k}_far`, rock(k.charCodeAt(5), tall, 1)); }
    const placed = this.scatter(), matrix = new THREE.Matrix4();
    for (const [name, all] of placed) {
      const { close, reach, solid } = KINDS[name], cells = new Map<number, [number, number]>(), matrices = new Float32Array(all.length * 16);
      all.sort((a, b) => cellOf(a.x, a.z) - cellOf(b.x, b.z));
      all.forEach(({ x, y, z, size, turn }, i) => {
        matrix.makeRotationY(turn).scale(new THREE.Vector3(size, size, size)).setPosition(x, y, z).toArray(matrices, i * 16);
        const cell = cells.get(cellOf(x, z));
        if (cell) cell[1]++; else cells.set(cellOf(x, z), [i, 1]);
        if (solid && size * solid[0] > 0.3) stage.world.createCollider(RAPIER.ColliderDesc.cylinder(size * solid[1] / 2, size * solid[0]).setTranslation(x, y + size * solid[1] / 2, z));
      });
      const draw = (level: string, room: number) => {
        const mesh = new THREE.InstancedMesh(models.get(`${name}_${level}`)!, paint, Math.max(1, Math.min(all.length, room)));
        mesh.frustumCulled = false;
        mesh.count = 0;
        mesh.castShadow = level === 'near';
        mesh.receiveShadow = true;
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        stage.scene.add(mesh);
        return mesh;
      };
      this.kinds.push({ near: draw('near', 500), far: draw('far', 5000), close, reach, matrices, cells });
      this.count += all.length;
    }
  }

  private scatter(): Map<Name, { x: number; y: number; z: number; size: number; turn: number }[]> {
    const out = new Map<Name, { x: number; y: number; z: number; size: number; turn: number }[]>(), stops = Object.values(STOPS);
    const put = (name: Name, x: number, z: number, size: number, sink: number, roll: number) => { const list = out.get(name) ?? []; out.set(name, list); list.push({ x, y: height(x, z) - sink * size, z, size, turn: roll * 40 }); };
    for (let j = -ROOM / STEP; j < ROOM / STEP; j++) for (let i = -ROOM / STEP; i < ROOM / STEP; i++) {
      const roll = random(i, j, 1), x = (i + random(i, j, 2)) * STEP, z = (j + random(i, j, 3)) * STEP + 200, road = offRoad(x, z);
      if (road < 11 || offTrack(x, z) < 8.5 || stops.some((s) => Math.hypot(s.x - x, s.z - z) < 30)) continue;
      const y = height(x, z), steep = Math.hypot(height(x + 2, z) - y, height(x, z + 2) - y) / 2, ground = LAND.surface!(x, z), pick = random(i, j, 4), size = random(i, j, 5);
      if (ground.salt! > 0.2 || y < LAKE_LEVEL + 1) { if (roll < 0.012 && brineAt(x, z) < 0.1) put('tufa_a', x, z, 2 + 5 * size * size, 0.05, roll); continue; }
      const dune = ground.gravel! < 0.12 && ground.heat! > 0.7;
      if (steep > 0.75) continue;
      if (steep > 0.38) { if (roll < 0.4) put(pick < 0.7 ? 'rock_a' : 'rock_c', x, z, 0.8 + 2.2 * size, 0.25, pick); continue; }
      if (dune) { if (roll < 0.05) put('spinifex_a', x, z, 1.3 + size, 0.02, pick); continue; }
      // Groves and clearings, rather than an even sprinkle.
      const grove = 0.5 + 0.9 * fbm(x / 260, z / 260, 2, 97), wooded = y > 40 ? 0.55 : z < -120 && x > -300 ? 1.5 : 0.8;
      if (roll < 0.1 * grove * wooded) put(pick < 0.4 ? 'saguaro_a' : pick < 0.7 ? 'saguaro_c' : 'saguaro_d', x, z, 2.6 + 1.9 * size, 0.02, pick);
      else if (roll < 0.14 * grove * wooded) put('joshua_b', x, z, 2.4 + 1.4 * size, 0.02, pick);
      else if (roll < 0.22 * grove) put('barrel_a', x, z, 1.6 + 1.6 * size, 0.02, pick);
      else if (roll < 0.52) put('spinifex_a', x, z, 1 + 1.1 * size, 0.02, pick);
      else if (roll < 0.62) put('rock_c', x, z, 0.35 + 0.7 * size, 0.2, pick);
      else if (roll < 0.632) put(pick < 0.6 ? 'rock_a' : 'rock_b', x, z, 1.5 + 4.5 * size * size, 0.3, pick);
    }
    return out;
  }

  /** One kind per image, once the eye has moved enough. */
  update(): void {
    const { x, z } = this.stage.camera.position;
    if (this.turn >= this.kinds.length) {
      if (Math.hypot(x - this.seen.x, z - this.seen.y) < MOVE) return;
      this.seen.set(x, z);
      this.turn = 0;
    }
    this.fill(this.kinds[this.turn++], x, z);
  }
  /** All of them at once: before the first image, and after a jump from one place to another. */
  settle(x: number, z: number): void { for (const kind of this.kinds) this.fill(kind, x, z); this.seen.set(x, z); this.turn = Infinity; }

  private fill({ near, far, close, reach, matrices, cells }: Kind, x: number, z: number): void {
    const span = Math.ceil(reach / CELL), ci = Math.floor(x / CELL), cj = Math.floor(z / CELL);
    let n = 0, f = 0;
    for (let j = cj - span; j <= cj + span; j++) for (let i = ci - span; i <= ci + span; i++) {
      const cell = cells.get((i + 100) * 1000 + j + 100);
      if (!cell) continue;
      const gap = Math.hypot(Math.max(0, i * CELL - x, x - (i + 1) * CELL), Math.max(0, j * CELL - z, z - (j + 1) * CELL));
      if (gap > reach) continue;
      const [first, count] = cell, mesh = gap < close ? near : far, from = mesh === near ? n : f, fits = Math.min(count, mesh.instanceMatrix.count - from);
      if (fits <= 0) continue;
      for (let k = first * 16, to = from * 16, end = (first + fits) * 16; k < end; k++, to++) mesh.instanceMatrix.array[to] = matrices[k];
      if (mesh === near) n += fits; else f += fits;
    }
    for (const [mesh, count] of [[near, n], [far, f]] as const) {
      mesh.count = count;
      mesh.visible = count > 0;
      mesh.instanceMatrix.clearUpdateRanges();
      mesh.instanceMatrix.addUpdateRange(0, count * 16);
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
