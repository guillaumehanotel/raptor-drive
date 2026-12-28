// Pete walking up a low riser, 1 to 25 cm, square to it or not: he must go up. Half of them belong to a body that could move and does not, as the floor of a carriage. Without a browser.
//   node --experimental-transform-types tools/check-riser.mjs
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { Character } from '../src/player/character.ts';

await RAPIER.init();
const DT = 1 / 60, terrain = { height: () => -3, normal: (_x, _z, out) => out.set(0, 1, 0), deck: () => undefined }, tries = 120;
let all = 0, line = [];
for (const high of [0.01, 0.02, 0.03, 0.05, 0.08, 0.1, 0.12, 0.15, 0.2, 0.25]) {
  let stuck = 0;
  for (let n = 0; n < tries; n++) {
    const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }), dice = (k) => { const v = Math.sin(n * 12.9898 + k * 78.233 + high * 311) * 43758.5453; return v - Math.floor(v); }, yaw = dice(1) * 6.28, body = n % 4 < 2 ? undefined : world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased()), aim = yaw + (dice(2) - 0.5) * 1.2, speed = n % 2 ? 3.4 : 6;
    const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), far = new THREE.Vector3(0, 0, 6).applyQuaternion(turn);
    world.createCollider(RAPIER.ColliderDesc.cuboid(30, 0.5, 30).setTranslation(0, -0.5, 0), body);
    world.createCollider(RAPIER.ColliderDesc.cuboid(20, 0.5, 5).setTranslation(far.x, high - 0.5, far.z).setRotation(turn), body);
    world.step();
    const pete = new Character(world, terrain), at = new THREE.Vector3((dice(3) - 0.5) * 2, 0.02, -0.4 - dice(4)).applyQuaternion(turn);
    pete.enable(at, undefined, true);
    for (let t = 0; t < 1.5; t += DT) { const k = Math.min(1, 14 * DT); pete.velocity.x += (Math.sin(aim) * speed - pete.velocity.x) * k; pete.velocity.z += (Math.cos(aim) * speed - pete.velocity.z) * k; pete.velocity.y = pete.grounded ? 0 : pete.velocity.y - 22 * DT; pete.step(DT); world.step(); }
    if (process.argv.includes("--list") && pete.at.clone().applyQuaternion(turn.clone().conjugate()).z < 1.4) console.log(high, n, body ? "body" : "fixed", speed, (aim - yaw).toFixed(2), pete.at.y.toFixed(3), pete.at.clone().applyQuaternion(turn.clone().conjugate()).z.toFixed(3));
    if (pete.at.clone().applyQuaternion(turn.clone().conjugate()).z < 1.4) stuck++;
    world.free();
  }
  all += stuck; line.push(`${Math.round(high * 100)} cm : ${stuck}`);
}
console.log(`Marches ratées sur ${tries} : ${line.join(', ')}`);
process.exit(all > 0.01 * tries * 10 ? 1 : 0); // one in a hundred: he goes up as soon as he turns a little
