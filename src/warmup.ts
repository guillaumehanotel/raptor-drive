import * as THREE from 'three';
import { render } from './benchmark';
import { buildSite } from './sites';
import type { Kind } from './atlas';
import { breathe } from './loading';
import type { Step } from './loading-screen';

const LAYER = 30; // lent to the objects being drawn, unused by the game
const SLICE = 24; // objects per draw, so that the bar keeps moving
const FRAME = 40; // ms of work between two updates of the loading screen

// The mirrors draw into a texture of this kind (mirrors.ts), which takes other shaders than the screen.
const mirror = render.mirrors ? new THREE.WebGLRenderTarget(64, 16, { type: THREE.HalfFloatType, samples: 2 }) : null;
const VIEWS = mirror ? [null, mirror] : [null];

type Drawn = THREE.Mesh | THREE.Points | THREE.Line | THREE.Sprite;
const isDrawn = (o: THREE.Object3D): o is Drawn => 'material' in o;

/**
 * The graphics card prepares a material the first time it is drawn, which freezes the image for 50 to
 * 350 ms. Do it for everything the game can show while the loading screen is up. Compiling is not enough:
 * the driver only finishes at the first real draw, so everything is also drawn once.
 */
export async function warmUp(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, samples: THREE.Object3D[], display?: Step): Promise<void> {
  await compile(renderer, scene, camera, samples);
  await drawOnce(renderer, scene, camera, samples, display);
  display?.done();
}

/** Launch every compilation at once, the driver works on several at a time, and wait for them. */
export async function compile(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, samples: THREE.Object3D[], step?: Step): Promise<void> {
  launch(renderer, scene, camera, [scene, ...samples]);
  await compiled(renderer, step);
}

/** `compile` walks hidden and empty objects too. */
function launch(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, roots: THREE.Object3D[]): void {
  for (const view of VIEWS) {
    renderer.setRenderTarget(view);
    for (const root of roots) renderer.compile(root, camera, scene);
  }
  renderer.setRenderTarget(null);
}

async function compiled(renderer: THREE.WebGLRenderer, step?: Step): Promise<void> {
  const programs = renderer.info.programs!.slice() as unknown as { isReady(): boolean }[];
  const start = performance.now();
  for (;;) {
    const ready = programs.filter((program) => program.isReady()).length;
    step?.set(ready, programs.length);
    // A driver that never answers must not lock the game out: drawing waits for the rest anyway.
    if (ready === programs.length || performance.now() - start > 20000) break;
    await new Promise((resolve) => setTimeout(resolve, 16));
  }
  step?.done();
}

/**
 * The same for a vehicle still in the garage, while the menu is on screen. `pause` waits for the end of an
 * image: what is drawn there never shows. The driver takes orders one after the other: with a whole vehicle in
 * its queue, the next thing the game asks waits for all of it, even on the road. `hurried`: the player waits for this one.
 */
export async function prepareVehicle(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, body: THREE.Object3D, pause: () => Promise<void>, hurried: () => boolean, upload: (texture: THREE.Texture) => void): Promise<void> {
  // The vehicle on screen already brings its lights: another count would mean other shaders.
  const unlit = <T>(job: () => T): T => {
    const lights: THREE.Object3D[] = [];
    body.traverse((o) => { if (o instanceof THREE.Light && o.visible) lights.push(o); });
    for (const light of lights) light.visible = false;
    try {
      return job();
    } finally {
      for (const light of lights) light.visible = true;
    }
  };
  const objects: Drawn[] = [];
  body.traverse((o) => { if (isDrawn(o)) objects.push(o); });
  await pause();
  for (const object of objects) {
    const before = renderer.info.programs!.length;
    unlit(() => launch(renderer, scene, camera, [object]));
    if (renderer.info.programs!.length === before || hurried()) continue;
    await compiled(renderer);
    await pause();
  }
  await compiled(renderer);
  for (const texture of texturesOf(body)) {
    await pause();
    upload(texture);
  }
  const eye = camera.clone();
  eye.layers.set(LAYER);
  for (const view of VIEWS) for (let i = 0; i < objects.length;) {
    await pause();
    const lights: THREE.Light[] = [];
    scene.traverse((o) => { if (o instanceof THREE.Light) lights.push(o); });
    const scissor = renderer.getScissor(new THREE.Vector4()), clipped = renderer.getScissorTest();
    // The shader is prepared all the same, but the image on screen stays.
    renderer.setScissor(0, 0, 1, 1);
    renderer.setScissorTest(true);
    renderer.setRenderTarget(view);
    const autoClear = renderer.autoClear;
    renderer.autoClear = false;
    try {
      for (const start = performance.now(); i < objects.length && performance.now() - start < 4; i += 4) {
        unlit(() => drawSlice(renderer, scene, eye, [body], objects.slice(i, i + 4), lights));
      }
    } finally {
      renderer.autoClear = autoClear;
      renderer.setRenderTarget(null);
      renderer.setScissorTest(clipped);
      renderer.setScissor(scissor);
    }
  }
}

/** Draw every object of the scene and the samples, wherever they are, then put everything back. */
async function drawOnce(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, samples: THREE.Object3D[], display?: Step): Promise<void> {
  const eye = camera.clone();
  eye.layers.set(LAYER);
  const groups = new Map<THREE.Material, Drawn[]>(), lights: THREE.Light[] = [];
  for (const root of [scene, ...samples]) root.traverse((o) => {
    if (o instanceof THREE.Light) lights.push(o);
    if (!isDrawn(o)) return;
    const material = [o.material].flat()[0];
    groups.set(material, [...groups.get(material) ?? [], o]);
  });
  const slices = [...groups.values()].flatMap((objects) =>
    Array.from({ length: Math.ceil(objects.length / SLICE) }, (_, i) => objects.slice(i * SLICE, (i + 1) * SLICE)));
  const casters = shadowCasters();
  slices.push(casters.children as Drawn[]);
  samples = [...samples, casters];
  display?.expect(slices.reduce((sum, slice) => sum + slice.length, 0) * VIEWS.length);
  const gl = renderer.getContext(), pixel = new Uint8Array(4);
  let last = performance.now();
  for (const view of VIEWS) for (const slice of slices) {
    renderer.setRenderTarget(view);
    drawSlice(renderer, scene, eye, samples, slice, lights);
    renderer.setRenderTarget(null);
    display?.add(slice.length);
    if (performance.now() - last < FRAME) continue;
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); // wait for the card, or the bar would run ahead of it
    await breathe();
    last = performance.now();
  }
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
}

/**
 * three.js shares one shadow material between all objects, and its shader depends on which object came
 * before. Alternate the kinds of objects, so that each combination gets its own.
 */
function shadowCasters(): THREE.Group {
  const group = new THREE.Group();
  const geometry = new THREE.BoxGeometry(0.01, 0.01, 0.01);
  const vertices = geometry.attributes.position.count;
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(vertices * 4), 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(vertices * 4).map((_, i) => (i % 4 ? 0 : 1)), 4));
  const map = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  map.needsUpdate = true;
  for (const side of [THREE.FrontSide, THREE.DoubleSide] as const) for (const texture of [null, map]) {
    const material = new THREE.MeshBasicMaterial({ side, map: texture });
    const skinned = new THREE.SkinnedMesh(geometry, material);
    skinned.bind(new THREE.Skeleton([new THREE.Bone()]));
    group.add(new THREE.Mesh(geometry, material), skinned, new THREE.InstancedMesh(geometry, material, 1));
  }
  for (const o of group.children) o.castShadow = true;
  return group;
}

function drawSlice(renderer: THREE.WebGLRenderer, scene: THREE.Scene, eye: THREE.Camera, samples: THREE.Object3D[], slice: Drawn[], lights: THREE.Light[]): void {
  const undo: (() => void)[] = [];
  const set = <T extends object, K extends keyof T>(o: T, key: K, value: T[K]) => {
    const before = o[key];
    if (before === value) return;
    o[key] = value;
    undo.push(() => { o[key] = before; });
  };
  scene.add(...samples);
  for (const light of lights) light.layers.enable(LAYER);
  for (const o of slice) {
    o.layers.enable(LAYER);
    set(o, 'frustumCulled', false);
    if (o instanceof THREE.InstancedMesh && !o.count) set(o, 'count', 1);
    // Hidden parents hide it too. Lights stay as they are: another count would mean other shaders.
    for (let up: THREE.Object3D | null = o; up; up = up.parent) {
      if (up instanceof THREE.LOD) set(up, 'autoUpdate', false);
      if (!(up instanceof THREE.Light)) set(up, 'visible', true);
    }
  }
  try {
    renderer.render(scene, eye);
  } finally {
    scene.remove(...samples);
    for (const o of [...slice, ...lights]) o.layers.disable(LAYER);
    for (const restore of undo.reverse()) restore();
  }
}

export function texturesOf(root: THREE.Object3D): Set<THREE.Texture> {
  const textures = new Set<THREE.Texture>();
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    for (const material of [o.material].flat()) for (const value of Object.values(material)) {
      if (value instanceof THREE.Texture && !value.isRenderTargetTexture && value.image) textures.add(value);
    }
  });
  return textures;
}

/** One of each site whose materials differ, as they may first appear far down the road. */
export function siteSamples(): { root: THREE.Object3D; dispose(): void } {
  const kinds: Kind[] = ['fuel', 'wreck', 'oasis', 'sign', 'power', 'rail', 'ruins', 'depot', 'camp', 'wind', 'pyramid'];
  const sites = kinds.map((kind) => buildSite({ kind, seed: 0, x: 0, y: 0, z: 0, radius: 30, yaw: 0 }));
  const root = new THREE.Group();
  root.add(...sites.map((site) => site.root));
  return { root, dispose: () => sites.forEach((site) => site.dispose()) };
}
