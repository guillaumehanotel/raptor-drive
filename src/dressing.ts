import * as THREE from 'three';
import { sunTruck } from './ground';
import { drawAside, type Drawn, isDrawn, launch, ready, texturesOf, VIEWS } from './warmup';

const BUDGET = 4; // ms of work in one image

/** For what cannot be imitated: flames, halos, glows. */
const NOTHING = new THREE.MeshBasicMaterial({ visible: false });

const refracts = (material: THREE.Material) => material instanceof THREE.MeshPhysicalMaterial && material.transmission > 0;

/**
 * Plain materials which stand for those of a vehicle until the graphics card has prepared them. It takes from a
 * tenth of a second to ten of them. Three shaders are enough for any vehicle, and the loading screen prepares them.
 */
export class StandIns {
  readonly samples = new THREE.Group();
  private readonly white = new THREE.DataTexture(new Uint8Array(4).fill(255), 1, 1);
  private readonly made = new WeakMap<THREE.Material, THREE.Material>();

  constructor(private readonly sunlight: THREE.IUniform<number>) {
    this.white.needsUpdate = true;
    // Never disposed: three.js forgets a shader with its last material.
    for (const kind of [{}, { alphaTest: 0.5 }, { transparent: true }]) this.samples.add(new THREE.Mesh(new THREE.BoxGeometry(), this.plain(kind)));
  }

  of(material: THREE.Material): THREE.Material {
    let plain = this.made.get(material);
    if (!plain) this.made.set(material, plain = this.imitate(material));
    return plain;
  }

  private imitate(material: THREE.Material): THREE.Material {
    if (!(material instanceof THREE.MeshStandardMaterial)) return NOTHING;
    const { color, opacity, transparent, depthWrite, map, metalnessMap } = material;
    return this.plain({
      color, depthWrite, transparent, opacity,
      alphaTest: material.alphaTest && 0.5, // on or off: two shaders
      // Without its map, a whole part would shine like chrome.
      metalness: metalnessMap ? 0.2 : material.metalness, roughness: metalnessMap ? 0.6 : material.roughness,
      ...(map && !map.channel ? { map } : {}),
    });
  }

  private plain(look: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
    const material = new THREE.MeshStandardMaterial({ name: 'Provisoire', map: this.white, side: THREE.DoubleSide, forceSinglePass: true, ...look });
    material.onBeforeCompile = (shader) => sunTruck(shader, this.sunlight);
    material.customProgramCacheKey = () => 'stand-in';
    return material;
  }
}

export interface Workshop {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.Camera;
  standIns: StandIns;
  upload(texture: THREE.Texture): void;
  /** A material was prepared, with new shaders. */
  record(material: string, shaders: number, ms: number): void;
}

/** Prepares a vehicle for the graphics card, a little per image, first in its plain materials and then in its own. */
export class Dressing {
  /** It can be shown, after `wear`. */
  readonly sketched: Promise<void>;
  /** All its materials are there. */
  readonly done: Promise<void>;
  finished = false;
  private readonly parts = new Map<THREE.Material, Drawn[]>();
  private since = 0;

  /** @param pause waits for the end of an image: what is drawn there never shows */
  constructor(private readonly shop: Workshop, body: THREE.Object3D, private readonly mirrors: boolean, private readonly pause: () => Promise<void>) {
    body.traverse((o) => {
      if (isDrawn(o)) this.parts.set(o.material as THREE.Material, [...this.parts.get(o.material as THREE.Material) ?? [], o]);
    });
    this.sketched = this.sketch();
    this.done = this.sketched.then(() => this.finish()).finally(() => {
      for (const material of [...this.parts.keys()]) this.restore(material);
      this.finished = true;
    });
    this.done.catch(() => {}); // for whoever waits for it
  }

  /** Puts the plain materials where the others are not ready. */
  wear(): void {
    for (const [material, objects] of this.parts) for (const o of objects) o.material = this.shop.standIns.of(material);
  }

  private restore(material: THREE.Material): void {
    for (const o of this.parts.get(material)!) o.material = material;
    this.parts.delete(material);
    const plain = this.shop.standIns.of(material);
    if (plain !== NOTHING) plain.dispose();
  }

  private async sketch(): Promise<void> {
    await this.pause();
    this.since = performance.now();
    const samples = [...this.parts].map(([material, objects]) => ({ objects, plain: this.shop.standIns.of(material) })).filter(({ plain }) => plain !== NOTHING);
    for (const { plain } of samples) await this.send(plain);
    for (const { objects, plain } of samples) await this.draw(objects, plain, [null]);
  }

  private async finish(): Promise<void> {
    const { renderer, scene, camera, record } = this.shop;
    // Through a glass that refracts, three.js draws the scene apart, with the same shaders as in the mirrors.
    const views = this.mirrors || [...this.parts.keys()].some(refracts) ? VIEWS : [null];
    const weight = (objects: Drawn[]) => objects.reduce((sum, { geometry }) => sum + (geometry.index?.count ?? 0), 0);
    // The driver takes orders one after the other: with a whole vehicle in its queue, the next thing the game asks
    // waits for all of it, even on the road.
    for (const [material, objects] of [...this.parts].sort(([, a], [, b]) => weight(b) - weight(a))) {
      await this.breathe();
      const before = renderer.info.programs!.length, start = performance.now();
      const root = doubles(objects, material), { side } = material;
      if (refracts(material) && side === THREE.DoubleSide) { // drawn apart from behind too
        material.side = THREE.BackSide;
        launch(renderer, scene, camera, [root], views);
        material.side = side;
      }
      launch(renderer, scene, camera, [root], views);
      const shaders = renderer.info.programs!.length - before;
      await ready(renderer, material);
      if (shaders > 0) {
        record(material.name || material.type, shaders, performance.now() - start);
        await this.pause();
        this.since = performance.now();
      }
      await this.send(material);
      await this.draw(objects, material, views);
      this.restore(material);
    }
  }

  private async send(material: THREE.Material): Promise<void> {
    for (const texture of texturesOf(material)) {
      await this.breathe();
      this.shop.upload(texture);
    }
  }

  /** The driver only finishes a shader at the first real draw. */
  private async draw(objects: Drawn[], material: THREE.Material, views: typeof VIEWS): Promise<void> {
    const root = doubles(objects, material);
    for (const view of views) for (let i = 0; i < objects.length; i += 4) {
      await this.breathe();
      drawAside(this.shop.renderer, this.shop.scene, this.shop.camera, root, root.children.slice(i, i + 4) as Drawn[], view);
    }
  }

  private async breathe(): Promise<void> {
    if (performance.now() - this.since < BUDGET) return;
    await this.pause();
    this.since = performance.now();
  }
}

/** The same shapes elsewhere, as the real ones may be on screen in other materials. */
function doubles(objects: Drawn[], material: THREE.Material): THREE.Group {
  const root = new THREE.Group();
  for (const o of objects) {
    const double = o.clone(false) as Drawn;
    double.material = material;
    double.visible = true;
    root.add(double);
  }
  return root;
}
