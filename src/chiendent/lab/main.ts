import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { installGrade } from '../../grade';
import { loadModel } from '../../loading';
import { Animator, type Motion as Walk } from '../../player/animation';
import { Figure } from '../../player/figure';
import { Rider } from '../../rider';
import type { Mode } from '../anatomy';
import { Body } from '../body';
import { born, discard, grow, unfit, type Blueprint } from '../blueprint';
import { decode, encode, type Genome, type Plan } from '../genome';

const query = new URLSearchParams(location.search);
document.body.classList.toggle('bare', query.has('bare'));
const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.setSize(innerWidth, innerHeight);
installGrade(renderer); // the creatures as the game shows them
renderer.shadowMap.enabled = true;
renderer.setScissorTest(true);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb7a58a);
const sky = new THREE.HemisphereLight(0xdfeaff, 0xb08a5c, 1.6);
scene.add(sky);
const room = new THREE.PMREMGenerator(renderer);
scene.environment = room.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;
const sun = new THREE.DirectionalLight(0xfff0d8, 3);
sun.position.set(3, 6, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 8, bottom: -8, near: 0.5, far: 30 });
sun.shadow.bias = -0.0005;
scene.add(sun);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc9a877, roughness: 1 }));
ground.receiveShadow = true;
scene.add(ground);

// Pete stands in every picture: the creatures are judged next to him.
const pete = await loadModel('pete.glb');
Rider.pete = { model: pete.scene, shoulders: pete.scene.userData.shoulders, width: pete.scene.userData.width };
const figure = await Figure.load();
figure.show(true);
figure.root.traverse((o) => { o.castShadow = true; });
scene.add(figure.root);
const animator = new Animator(figure);
const walk: Walk = { state: 'walking', speed: 0, up: 0, grounded: true, turning: 0, ahead: 0, left: 0, slope: 0, bank: 0, sprinting: false, sliding: false, about: false, air: 0, impact: 0, sinceLanding: 9, path: 0, roll: 0, crossing: 0, lookSide: 0, lookUp: 0, vehicle: null, wind: 0, drift: 0 };
animator.begin();
animator.update(walk, 1 / 60);

/** `busy`: something else holds its bones for now, a trial of the desk. */
interface Shown { body: Body; blueprint: Blueprint; phase: number; x: number; busy?: boolean }
let shown: Shown[] = [];
const state = { mode: 'idle' as Mode, pace: 0, playing: true, speed: 1, silhouette: false, wire: false, level: 0, clock: 0, rest: false, advance: false };
const black = new THREE.MeshBasicMaterial({ color: 0x0b0b0b });

function clear(): void {
  for (const one of shown) { scene.remove(one.body.root); one.body.dispose(); discard(one.blueprint); }
  shown = [];
}

/** Lines up creatures next to Pete, who stands at the left end. `across`: how many in a row before another row starts behind. */
function show(genomes: Genome[], gap = 1.5, across = Infinity): string[][] {
  clear();
  const flaws: string[][] = [];
  genomes.forEach((genome, i) => {
    flaws.push(unfit(genome));
    const blueprint = grow(genome), body = new Body(blueprint);
    body.root.traverse((o) => { o.castShadow = true; });
    const x = -((i % across) + 1) * gap;
    body.root.position.set(x, 0, -Math.floor(i / across) * gap * 1.3);
    scene.add(body.root);
    shown.push({ body, blueprint, phase: (i * 0.37) % 1, x });
  });
  figure.root.position.x = 0;
  frame(0);
  return flaws;
}

function span(one: Shown): number {
  const { design } = one.blueprint, { mode } = state;
  if (mode === 'walk') return design.stride.walk / Math.max(0.05, state.pace || one.blueprint.genome.behavior.pace);
  if (mode === 'chase') return design.stride.chase / Math.max(0.05, state.pace || one.blueprint.genome.behavior.rush);
  return mode === 'idle' ? design.acts.idle : mode === 'roar' ? design.acts.roar : design.acts.attack;
}

/** One image, `dt` s later. */
function frame(dt: number): void {
  state.clock += dt;
  for (const one of shown) {
    one.phase = (one.phase + dt / span(one)) % 1;
    const pace = state.mode === 'walk' ? state.pace || one.blueprint.genome.behavior.pace : state.mode === 'chase' ? state.pace || one.blueprint.genome.behavior.rush : 0;
    if (state.rest && !one.busy) { one.blueprint.poser.rest(); one.blueprint.poser.apply(one.body.skeleton.bones); }
    else if (!one.busy) one.body.pose({ mode: state.mode, phase: one.phase, pace, drift: 0 });
    const flat = state.silhouette ? black : null;
    one.body.near.visible = state.level === 0;
    one.body.mid.visible = state.level > 0;
    one.body.mid.geometry = state.level === 2 ? one.blueprint.far : one.blueprint.mid;
    for (const mesh of [one.body.near, one.body.mid]) {
      mesh.userData.own ??= mesh.material;
      mesh.material = flat ?? mesh.userData.own;
      (mesh.material as THREE.MeshStandardMaterial).wireframe = state.wire;
    }
  }
  animator.update(walk, dt);
}

const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 200);
interface View { from: [number, number, number]; at?: [number, number, number]; d?: number; spin?: number }
// The row stays in front of the camera: each one turns on the spot to show its side or its back.
const VIEWS: Record<string, View> = { front: { from: [0, 0.12, 1] }, side: { from: [0, 0.12, 1], spin: -Math.PI / 2 }, back: { from: [0, 0.12, 1], spin: Math.PI }, quarter: { from: [0, 0.3, 1], spin: -0.7 }, rear: { from: [0, 0.3, 1], spin: 2.4 }, top: { from: [0, 1, 0.05] } };

/** Several views side by side in one picture. Each looks at the middle of what is shown, or at `at`. */
function shoot(list: (string | View)[], columns = Math.ceil(Math.sqrt(list.length)), before?: (i: number) => void, width = renderer.domElement.clientWidth, height = renderer.domElement.clientHeight): void {
  const lines = Math.ceil(list.length / columns), w = width / columns, h = height / lines;
  const left = shown.length ? Math.min(...shown.map((s) => s.x)) : 0, middle: [number, number, number] = [left / 2, 0.75, 0], wide = Math.max(3.4, -left + 2.6);
  list.forEach((one, i) => {
    before?.(i);
    const view = typeof one === 'string' ? VIEWS[one] : one, target = new THREE.Vector3(...(view.at ?? middle));
    camera.aspect = w / h;
    const fit = wide / (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
    camera.updateProjectionMatrix();
    camera.position.set(...view.from).normalize().multiplyScalar(view.d ?? Math.max(4.5, fit)).add(target);
    camera.lookAt(target);
    for (const one of shown) one.body.root.rotation.y = view.spin ?? 0;
    figure.root.rotation.y = view.spin ?? 0;
    const x = (i % columns) * w, y = height - h * (1 + Math.floor(i / columns));
    renderer.setViewport(x, y, w, h);
    renderer.setScissor(x, y, w, h);
    renderer.render(scene, camera);
  });
}

let views: (string | View)[] = ['quarter'], columns = 1, last = performance.now();
function loop(now: number): void {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (lab.draw) lab.draw(dt); // the desk decides what moves and what is seen
  else {
    if (state.playing) frame(dt * state.speed);
    shoot(views, columns);
  }
  requestAnimationFrame(loop);
}
addEventListener('resize', () => renderer.setSize(innerWidth, innerHeight));

const lab = {
  state, born, encode, decode, unfit, show, frame, shoot, figure, scene, sun, sky, ground, renderer,
  draw: undefined as ((dt: number) => void) | undefined,
  get shown() { return shown; },
  /** A row of newborns: `seeds` for one family. */
  row(plan: Plan, seeds: number[], gap?: number) { return show(seeds.map((seed) => born(plan, seed)), gap); },
  look(list: (string | View)[], across = 1) { views = list; columns = across; },
  /** The same view at `count` moments of what they do, side by side: one whole stride, or one whole act. */
  strip(mode: Mode, count: number, view: string | View, across = count, from = 0, to = 1) {
    state.mode = mode;
    shoot(Array(count).fill(view), across, (i) => {
      for (const one of shown) one.phase = from + ((to - from) * i) / count;
      frame(0);
    });
  },
  count() { return shown.map((s) => ({ near: s.blueprint.near.index!.count / 3, mid: s.blueprint.mid.index!.count / 3, far: s.blueprint.far.index!.count / 3, bones: s.blueprint.design.bones.length })); },
};
(window as unknown as { lab: typeof lab }).lab = lab;
// With `bare`, pictures driven by a script; otherwise the desk, loaded apart: its physics is of no use to the pictures.
if (query.has('bare')) lab.row((query.get('plan') as Plan) ?? 'wilted', (query.get('seeds') ?? '1,2,3,4').split(',').map(Number));
else await (await import('./desk')).open(lab);
if (!query.has('still')) requestAnimationFrame(loop);
