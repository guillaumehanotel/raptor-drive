// Pete against the flank of a plank that does not move: he must be able to go back, and leave it on most sides. Without a browser.
//   node --experimental-transform-types tools/check-flank.mjs [--list]
// Rapier and src/player/character.ts alone, on a flat floor: planks of all heights and turns, sharp and round, met from everywhere at every angle.
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { Character } from '../src/player/character.ts';

await RAPIER.init();
const DT = 1 / 60, SPEED = 3.4, terrain = { height: () => 0, normal: (_x, _z, out) => out.set(0, 1, 0), deck: () => undefined };
let random = 7; const between = (a, b) => { random = (random * 16807) % 2147483647; return a + ((b - a) * random) / 2147483647; };
const probe = Number(process.argv.find((a) => a.startsWith('--probe='))?.slice(8) ?? -1), tries = 1500, stuck = [];
for (let n = 0; n < tries; n++) {
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 }), w = between(0.4, 1.6), h = between(0.03, 0.2), d = between(0.1, 0.8), y = between(0, 1.75), yaw = between(0, 6.28), tilt = n % 3 ? 0 : between(-0.25, 0.25), round = n % 2;
  world.createCollider(RAPIER.ColliderDesc.cuboid(40, 0.5, 40).setTranslation(0, -0.5, 0));
  const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, tilt, 'YXZ'));
  const owner = n % 4 ? undefined : world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
  world.createCollider((round ? RAPIER.ColliderDesc.roundCuboid(w, h, d, 0.03) : RAPIER.ColliderDesc.cuboid(w, h, d)).setTranslation(0, y, 0).setRotation(turn), owner);
  // One in three has a post against it, one in four belongs to a body that could move and does not: the sails of the mill.
  if (n % 3 === 1) { const side = between(-1, 1); world.createCollider(RAPIER.ColliderDesc.cuboid(0.09, 1.5, 0.09).setTranslation(Math.cos(yaw) * w * side, 1.5, -Math.sin(yaw) * w * side).setRotation(turn)); }
  world.step();
  const pete = new Character(world, terrain), from = between(0, 6.28), start = new THREE.Vector3(Math.sin(from) * 2.6, 0.02, Math.cos(from) * 2.6), aim = Math.atan2(-start.x, -start.z) + between(-0.35, 0.35);
  pete.enable(start, undefined, true);
  // His legs, as src/player/locomotion.ts: the speed goes to what is asked, he falls when nothing holds him.
  const go = (angle, time) => { for (let t = 0; t < time; t += DT) { const k = Math.min(1, 14 * DT); pete.velocity.x += (Math.sin(angle) * SPEED - pete.velocity.x) * k; pete.velocity.z += (Math.cos(angle) * SPEED - pete.velocity.z) * k; pete.velocity.y = pete.grounded ? 0 : pete.velocity.y - 22 * DT; pete.step(DT); world.step(); } };
  go(aim, 0.6);
  if (n % 5 === 0) pete.leap(6);
  go(aim, 0.8);
  const there = pete.at.clone(), what = () => ({ y: +y.toFixed(2), h: +h.toFixed(2), tilt: +tilt.toFixed(2), round, feet: +there.y.toFixed(2), aim: +aim.toFixed(2) });
  // Back where he came from: always. And no less than three ways out of eight.
  const leave = (angle, time) => { pete.place(there, false); pete.grounded = true; pete.velocity.set(0, 0, 0); go(angle, time); return Math.hypot(pete.at.x - there.x, pete.at.z - there.z); };
  if (n === probe) { const { controller: c } = pete, step = pete.step.bind(pete); let k = 0; pete.step = (dt) => { step(dt); if (k++ < 3) { const met = []; for (let i = 0; i < Math.min(4, c.numComputedCollisions()); i++) { const o = c.computedCollision(i), near = pete['whole'].contactShape(new THREE.Vector3(pete.at.x, pete.at.y + 0.67, pete.at.z), { x: 0, y: 0, z: 0, w: 1 }, o.collider.shape, o.collider.translation(), o.collider.rotation(), 0.2); met.push(`${o.collider.handle} n ${[o.normal1.x, o.normal1.y, o.normal1.z].map((v) => v.toFixed(2))} à ${near?.distance.toFixed(4)}`); } console.log(' ', pete.at.toArray().map((v) => v.toFixed(3)).join(), 'veut', pete['want'].toArray().map((v) => v.toFixed(3)).join(), 'obtient', pete['moved'].toArray().map((v) => v.toFixed(3)).join(), pete.grounded, c.numComputedCollisions(), met.join(' ; ')); } }; }
  const back = leave(aim + Math.PI, 0.4), ways = Array.from({ length: 8 }, (_, k) => leave(aim + k * 0.785, 0.4)).filter((far) => far > 0.3).length;
  if (back < 0.2 || ways < 3) stuck.push({ n, ...what(), back: +back.toFixed(2), ways });
  world.free();
}
console.log(`${tries} planches : ${stuck.length} fois Pete reste pris contre l’une d’elles`);
if (process.argv.includes('--list')) for (const one of stuck.slice(0, 25)) console.log(JSON.stringify(one));
process.exit(stuck.length ? 1 : 0);
