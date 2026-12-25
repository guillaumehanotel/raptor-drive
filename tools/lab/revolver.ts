import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { loadModel } from '../../src/loading';
import { Figure } from '../../src/player/figure';
import { Animator, type Motion } from '../../src/player/animation';
import { type Aiming, GunPose } from '../../src/player/combat/gun-animation';
import { Revolver } from '../../src/player/combat/revolver';
import { WeaponModel } from '../../src/player/combat/weapon-model';
import { Rider } from '../../src/rider';

const renderer = new THREE.WebGLRenderer({ canvas: document.querySelector('canvas')!, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.setScissorTest(true);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb7a58a);
scene.add(new THREE.HemisphereLight(0xdfeaff, 0xb08a5c, 1.6));
const room = new THREE.PMREMGenerator(renderer);
scene.environment = room.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;
const sun = new THREE.DirectionalLight(0xfff0d8, 3);
sun.position.set(2, 5, 4);
scene.add(sun);

const pete = await loadModel('pete.glb');
Rider.pete = { model: pete.scene, shoulders: pete.scene.userData.shoulders, width: pete.scene.userData.width };
const figure = await Figure.load();
const weapon = (await WeaponModel.load(figure))!;
figure.show(true);
scene.add(figure.root);
const animator = new Animator(figure);
const motion: Motion = { state: 'walking', speed: 0, up: 0, grounded: true, turning: 0, ahead: 0, left: 0, slope: 0, bank: 0, sprinting: false, sliding: false, about: false, air: 0, impact: 0, sinceLanding: 9, path: 0, roll: 0, crossing: 0, lookSide: 0, lookUp: 0, vehicle: null, wind: 0, drift: 0 };
animator.begin();

const camera = new THREE.PerspectiveCamera(28, 1, 0.01, 100);
interface View { from: [number, number, number]; at?: [number, number, number]; d?: number }
const views: Record<string, View> = { front: { from: [0, 0.1, 1] }, left: { from: [1, 0.1, 0] }, right: { from: [-1, 0.1, 0] }, back: { from: [0, 0.1, -1] }, quarter: { from: [-0.7, 0.25, 1] }, top: { from: [0, 1, 0.05] }, player: { from: [-0.34, 0.67, -4.14], d: 4.2, at: [-0.05, 0.8, 0] }, shoulder: { from: [-0.75, 0.67, -4.1], d: 4.2, at: [-0.05, 0.8, 0] } };
function shoot(list: (string | View)[], columns = Math.ceil(Math.sqrt(list.length))): void {
  list.forEach((one, i) => cell(one, i % columns, Math.floor(i / columns), columns, Math.ceil(list.length / columns)));
}
function cell(one: string | View, column: number, line: number, columns: number, lines: number): void {
  const w = innerWidth / columns, h = innerHeight / lines;
  {
    const { from, at = [0, 0.72, 0], d = 3.6 } = typeof one === 'string' ? views[one] : one, x = column * w, y = innerHeight - h * (1 + line);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const target = new THREE.Vector3(...at);
    camera.position.set(...from).normalize().multiplyScalar(d).add(target);
    camera.lookAt(target);
    renderer.setViewport(x, y, w, h);
    renderer.setScissor(x, y, w, h);
    renderer.render(scene, camera);
  }
}

const STEP = 1 / 60;
const gun = new Revolver(), pose = new GunPose(figure, weapon, animator);
const aiming: Aiming = { heading: 0, yaw: 0, pitch: 0, ahead: 0, speed: 0, free: true, eager: false };
const shots: { t: number; number: number; fanned: boolean; gap: number }[] = [];
let clock = 0, owed = 0, seen = 0;

/** The button is down between each pair of times (s). */
let held: [number, number][] = [];
const down = (t: number) => held.some(([from, to]) => t >= from && t < to);

/** One image, `dt` s after the last one, with the steps of the rules it needs. */
function draw(dt: number): void {
  owed += dt;
  while (owed >= STEP - 1e-9) {
    owed -= STEP;
    clock += STEP;
    const now = down(clock), shot = gun.step(STEP, { held: now, tapped: now && !down(clock - STEP), aligned: true, hurried: motion.speed > 2 });
    aiming.eager = now;
    if (shot) { shots.push({ t: +clock.toFixed(3), number: shot.number, fanned: shot.fanned, gap: 0 }); animator.jerk(shot.fanned ? 0.8 : 1); }
  }
  aiming.ahead = owed;
  aiming.speed = motion.speed;
  pose.brace(gun, aiming, dt);
  animator.update(motion, dt);
  pose.apply(gun, aiming, dt);
  if (shots.length > seen) { shots[seen].gap = +pose.gap.toFixed(3); seen++; }
}

function restart(): void {
  gun.reset(); gun.flourish = 'classic'; pose.forget(); animator.begin();
  clock = owed = seen = shots.length = 0;
}

/** A sheet: one line per view, one column per time (s). `rate`: images per second. */
function sheet(times: number[], list: (string | View)[], rate = 240): void {
  const columns = times.length;
  let t = 0;
  times.forEach((time, column) => {
    while (t < time - 1e-6) { draw(1 / rate); t += 1 / rate; }
    list.forEach((view, line) => cell(view, column, line, columns, list.length));
  });
}

const marks = new THREE.Group();
for (const [name, color] of [['grip', 0x33ff66], ['muzzle', 0xff3322], ['hammer', 0xffee00], ['cylinder', 0x33bbff]] as const) {
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.008), new THREE.MeshBasicMaterial({ color, depthTest: false }));
  dot.position.copy(weapon.points[name]);
  dot.renderOrder = 9;
  marks.add(dot);
}
marks.visible = false;
weapon.gun.add(marks);
/** Where the gun rests at his hip. */
const rest = new THREE.Mesh(new THREE.SphereGeometry(0.012), new THREE.MeshBasicMaterial({ color: 0xff66ff, depthTest: false }));
rest.renderOrder = 9;
rest.visible = false;
weapon.holster.add(rest);

export const lab = { THREE, renderer, camera, STEP, rest, cell, scene, figure, weapon, animator, motion, gun, pose, aiming, shots, marks, shoot, sheet, draw, restart,
  hold(...spans: [number, number][]) { held = spans; restart(); },
  step(dt: number, n = 1) { for (let i = 0; i < n; i++) animator.update(motion, dt); } };
Object.assign(window, { lab, ready: true });
if (!navigator.webdriver) (await import('./bench')).bench(lab);
