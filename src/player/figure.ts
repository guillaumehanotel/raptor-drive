import * as THREE from 'three';
import { characterLight } from '../character-light';
import { loadModel } from '../loading';
import { Rider } from '../rider';
import { Sail } from './glider';

const BONES = [
  'root', 'hips', 'spine', 'chest', 'head', 'hat', 'moustache', 'brow_L', 'brow_R', 'front', 'front_low', 'back', 'back_low',
  'thigh_L', 'thigh_R', 'shin_L', 'shin_R', 'foot_L', 'foot_R', 'arm_L', 'arm_R', 'forearm_L', 'forearm_R', 'hand_L', 'hand_R',
] as const;
export type BoneName = typeof BONES[number];
export const PETE_FILE = 'pete-walking.glb';
/** m above the feet: he turns around this point in the air and in a ball. */
export const PIVOT = 0.6;

export interface Measures { height: number; hip: number; thigh: number; shin: number; ankle: number }

/** A soft dark spot: without it he seems to float wherever the sun is hidden. */
function blob(): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const g = canvas.getContext('2d')!, fade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, 'rgba(0,0,0,1)');
  fade.addColorStop(0.45, 'rgba(0,0,0,0.62)');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, 64, 64);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({
    name: 'Ombre de Pete', map: new THREE.CanvasTexture(canvas), color: 0x000000, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
  }));
  mesh.renderOrder = 1;
  return mesh;
}

/** Pete on his legs, as he is drawn: bones, cloth, shadow. It decides nothing. */
export class Figure {
  /** Feet of Pete, turned to where he faces. */
  readonly root = new THREE.Group();
  /** Around the middle of his body. */
  readonly tilt = new THREE.Group();
  readonly bones = {} as Record<BoneName, THREE.Object3D>;
  /** Where each bone hangs from its parent, when nothing moves. */
  readonly rest = {} as Record<BoneName, THREE.Vector3>;
  readonly shadow = blob();
  readonly sail: Sail;
  readonly sunlight = { value: 1 };
  /** A flash close to him: where, seen from the camera (m), then its strength. No lamp: one more would change every program of the game. */
  readonly flash = { value: new THREE.Vector4(0, 0, 0, 0) };
  /** What the lamps of a room give him at night, from above: black outside. Whoever has the room sets it, and takes it back. */
  readonly lamps = { value: new THREE.Color(0, 0, 0) };
  measures: Measures = { height: 1.389, hip: 0.4824, thigh: 0.24, shin: 0.168, ankle: 0.0744 };
  private poncho?: THREE.Object3D;

  static async load(): Promise<Figure> {
    try {
      const { scene } = await loadModel(PETE_FILE);
      return new Figure(scene);
    } catch (error) {
      console.warn('Pete on foot', error);
      return new Figure(null); // a plain cactus can still walk
    }
  }

  private readonly worn = new Map<string, THREE.Material>();
  private readonly known = new Map<string, THREE.Material>();

  /** The matter of a piece he wears or carries: by name, the same for all that is cut in it. */
  dress(own: THREE.MeshStandardMaterial): THREE.Material {
    let material = this.worn.get(own.name);
    if (!material) {
      material = own.map ? own : (this.known.get(own.name) ?? own).clone();
      this.prepare(material);
      this.worn.set(own.name, material);
    }
    return material;
  }
  private readonly prepare = (material: THREE.Material): void => {
    material.onBeforeCompile = (shader) => {
      shader.defines = { ...shader.defines, ROOMLIT: 1 }; // see src/grade.ts: his colours hold by lamplight. Here, not on the material: a copy of it (weapon-model.ts) keeps this function only
      shader.uniforms.uFlash = this.flash; shader.uniforms.uLamps = this.lamps;
      shader.fragmentShader = `uniform vec4 uFlash; uniform vec3 uLamps;\n${shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.indirectDiffuse += diffuseColor.rgb * uLamps * (0.62 + 0.38 * dot(normal, viewMatrix[1].xyz));
        #ifdef TONE_MAPPING
        moonlight = min(moonlight, 1.0 - clamp(uLamps.r * 4.0, 0.0, 1.0));
        #endif
        if (uFlash.w > 0.0) {
          vec3 toFlash = uFlash.xyz + vViewPosition;
          float farFlash = dot(toFlash, toFlash);
          reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.0, 0.56, 0.2) * uFlash.w * max(0.0, 0.25 + 0.75 * dot(normal, toFlash * inversesqrt(farFlash + 1e-4))) / (0.12 + 7.0 * farFlash);
        }`)}`;
      characterLight(shader, this);
    };
    material.customProgramCacheKey = () => 'pete';
  };

  private constructor(model: THREE.Object3D | null) {
    const { prepare } = this;
    const body = new THREE.Group();
    body.position.y = -PIVOT;
    this.tilt.position.y = PIVOT;
    this.tilt.add(body);
    this.root.add(this.tilt);
    // The textures are those of the rider: one file, one upload.
    Rider.pete?.model.traverse((o) => { if (o instanceof THREE.Mesh) this.known.set(o.material.name, o.material); });
    if (model) {
      Object.assign(this.measures, model.userData.height ? model.userData : {});
      body.add(model);
      model.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.material = this.dress(o.material as THREE.MeshStandardMaterial);
        o.castShadow = o.receiveShadow = true;
        o.frustumCulled = false; // always before the camera
        if (o instanceof THREE.SkinnedMesh) o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.7, 0), 1.6);
        if (o.name === 'poncho') this.poncho = o;
      });
    } else {
      const material = new THREE.MeshStandardMaterial({ color: 0x5f7a32, roughness: 0.8 });
      prepare(material);
      const cactus = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.8, 6, 16).translate(0, 0.64, 0), material);
      cactus.castShadow = cactus.receiveShadow = true;
      body.add(cactus);
    }
    for (const name of BONES) {
      const bone = model?.getObjectByName(name) ?? new THREE.Object3D();
      this.bones[name] = bone;
      this.rest[name] = bone.position.clone();
    }
    this.sail = new Sail(prepare);
    this.sail.mesh.position.y = PIVOT - 0.05; // the hands of the flying pose are on its front edge
    this.root.add(this.sail.mesh);
    this.show(false);
  }

  get shown(): boolean { return this.root.visible; }

  show(yes: boolean): void {
    this.root.visible = this.shadow.visible = yes;
  }

  place(x: number, y: number, z: number, heading: number): void {
    this.root.position.set(x, y, z);
    this.root.rotation.y = heading;
  }

  /** The dark spot on the ground: `height` m under the feet, leaning like it. */
  shade(ground: number, normal: THREE.Vector3): void {
    const { shadow, root } = this, height = Math.max(0, root.position.y - ground), size = 0.85 + 0.35 * height;
    shadow.position.set(root.position.x, ground + 0.015, root.position.z);
    shadow.quaternion.setFromUnitVectors(UP, normal);
    shadow.scale.set(size, 1, size);
    shadow.material.opacity = 0.42 * Math.max(0, 1 - height / 3.5);
    shadow.visible = root.visible && shadow.material.opacity > 0.01;
  }

  /** What he wears, unless it is over his head. */
  wear(): void {
    if (this.poncho) this.poncho.visible = this.sail.open < 0.25;
  }

  /** For the loading screen: everything that will be drawn, shown once. */
  samples(): THREE.Object3D[] { return [this.root, this.shadow]; }
}
const UP = new THREE.Vector3(0, 1, 0);
