import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import type { Arena } from '../../labs/contract';
import type { Hold } from '../../player/player';

export const AWNING = {
  least: 2, // m/s of a fall under which he only stands on it
  give: 0.62, base: 5, lowest: 10.2, highest: 15, // of the fall given back, m/s added, m/s at least and at most
  jump: 3, // m/s more, the jump held
  out: 1.6, // m/s towards where it leans
};
export interface AwningPlan {
  /** Middle of the cloth. */
  at: THREE.Vector3;
  /** m along the wall, m away from it. */
  w: number;
  d: number;
  /** Where its low edge looks. */
  heading?: number;
  /** rad: how much it leans. */
  tilt?: number;
  colors?: [string, string];
  /** The place draws its own cloth: only the bounce is wanted. */
  bare?: boolean;
  /** 1: as in AWNING. */
  power?: number;
}
export interface Awning { readonly at: THREE.Vector3; readonly collider: RAPIER.Collider; /** How many times he bounced on it. */ bounces: number; onBounce(up: number): void }

const NU = 14, NV = 8, stripes = new Map<string, THREE.CanvasTexture>();
function striped([a, b]: [string, string]): THREE.CanvasTexture {
  const key = a + b, known = stripes.get(key);
  if (known) return known;
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d')!;
  canvas.width = canvas.height = 256;
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * 32, 0, 32, 256); }
  // Worn by the sun: threads, stains, a darker hem.
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${i % 2 ? '60,30,15' : '255,240,210'},${0.03 + 0.05 * Math.random()})`; g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2, 4 + Math.random() * 26); }
  g.fillStyle = 'rgba(70,30,15,0.28)';
  g.fillRect(0, 0, 256, 7); g.fillRect(0, 246, 256, 10);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 4;
  stripes.set(key, map);
  return map;
}

/** Takes him for one step, so that he leaves it with the poncho at hand, whatever he was doing. */
const spring: Hold = { pose: 'climb', line: new THREE.Vector3(0, 1, 0), progress: 1, step() {}, dropped() {} };

/** A taut cloth: whoever falls on it goes up again, higher if he jumps. Crates and tyres too. */
export function awning(arena: Arena, plan: AwningPlan): Awning {
  const { at, w, d, heading = 0, tilt = 0.3, colors = ['#b23a26', '#f0dfb8'], bare = false, power = 1 } = plan, { scene, world, hero, sound } = arena;
  const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, heading, 0, 'YXZ')), back = turn.clone().invert(), normal = new THREE.Vector3(0, 1, 0).applyQuaternion(turn), local = new THREE.Vector3();
  const collider = world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, 0.04, d / 2).setTranslation(at.x, at.y - 0.04, at.z).setRotation(turn).setFriction(0.7).setRestitution(0.85).setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Max));
  const one: Awning = { at, collider, bounces: 0, onBounce() {} };

  let mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> | null = null, dent = 0, rate = 0, still = 0;
  const spot = new THREE.Vector2(), rest: number[] = [];
  if (!bare) {
    const geometry = new THREE.PlaneGeometry(w, d, NU, NV).rotateX(-Math.PI / 2), p = geometry.attributes.position, uv = geometry.attributes.uv;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w + 0.5, v = p.getZ(i) / d + 0.5; rest.push(-0.16 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v) + 0.025 * Math.cos(u * 22)); uv.setX(i, u * Math.max(1, Math.round(w / 2.2))); p.setY(i, rest[i]); }
    // The scalloped edge that hangs in front.
    geometry.computeVertexNormals();
    mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ name: 'Auvent', map: striped(colors), roughness: 0.95, side: THREE.DoubleSide }));
    mesh.position.copy(at); mesh.quaternion.copy(turn);
    mesh.castShadow = mesh.receiveShadow = true;
    const count = Math.max(3, Math.round(w / 0.42)), hem = new THREE.PlaneGeometry(w, 0.3, count * 6, 1).translate(0, -0.15, 0), h = hem.attributes.position, hu = hem.attributes.uv;
    for (let i = 0; i < h.count; i++) { const u = h.getX(i) / w + 0.5; if (h.getY(i) < -0.1) h.setY(i, -0.12 - 0.17 * Math.abs(Math.sin(u * count * Math.PI))); hu.setXY(i, u * Math.max(1, Math.round(w / 2.2)), 0.5 + 0.3 * h.getY(i)); }
    const front = new THREE.Mesh(hem, mesh.material);
    front.position.set(0, 0.02, d / 2);
    front.rotation.x = -tilt;
    front.castShadow = true;
    mesh.add(front);
    scene.add(mesh);
  }

  arena.add({
    step(dt) {
      if (!hero.afoot || hero.state === 'held' || hero.state === 'rooted') return;
      const ball = hero.state === 'ball', feet = ball ? hero.ball.at : hero.character.at, v = ball ? hero.ball.velocity : hero.character.velocity;
      if (Math.abs(feet.x - at.x) > w + d || Math.abs(feet.z - at.z) > w + d) return;
      const into = -(v.x * normal.x + v.y * normal.y + v.z * normal.z);
      if (into < AWNING.least || v.y > -AWNING.least) return;
      local.set(feet.x - at.x, feet.y - at.y - (ball ? 0.42 : 0), feet.z - at.z).applyQuaternion(back);
      if (Math.abs(local.x) > w / 2 + 0.25 || Math.abs(local.z) > d / 2 + 0.25 || local.y < -0.5 || local.y > into * dt + 0.12) return;
      const fall = -v.y, up = THREE.MathUtils.clamp(AWNING.give * fall + AWNING.base, AWNING.lowest, AWNING.highest) * power + (hero.intent.held || hero.intent.jump ? AWNING.jump : 0);
      const x = v.x + normal.x * AWNING.out * 3, z = v.z + normal.z * AWNING.out * 3;
      hero.intent.jump = false;
      if (!hero.seize(spring)) return;
      hero.character.velocity.set(x, 0, z);
      hero.character.leap(up);
      hero.fly();
      hero.jolt = Math.max(hero.jolt, 0.35);
      spot.set(local.x, local.z);
      rate = -Math.min(7, 0.5 * fall);
      still = 1.2;
      one.bounces++;
      sound.play('boing', at, 0.45, 30, 0.8);
      sound.play('unfurl', at, 0.4, 30, 1.1);
      one.onBounce(up);
    },
    update(dt) {
      if (!mesh || still <= 0) return;
      still -= dt;
      rate += (-260 * dent - 9 * rate) * Math.min(dt, 0.03);
      dent += rate * Math.min(dt, 0.03);
      if (still <= 0) dent = rate = 0;
      const p = mesh.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) { const away = Math.hypot(p.getX(i) - spot.x, p.getZ(i) - spot.y), edge = (1 - (2 * p.getX(i) / w) ** 4) * (1 - (2 * p.getZ(i) / d) ** 4); p.setY(i, rest[i] + dent * 1.6 * Math.exp(-0.5 * away * away) * edge); }
      p.needsUpdate = true;
    },
    dispose() { if (mesh) scene.remove(mesh); world.removeCollider(collider, true); },
  });
  return one;
}
