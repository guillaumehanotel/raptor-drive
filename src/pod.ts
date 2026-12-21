import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';

export class Pod {
  readonly model = new THREE.Group();
  readonly engines: THREE.Object3D[] = [];
  private mixer: THREE.AnimationMixer;
  private jets: THREE.Mesh[] = [];
  private arc: THREE.MeshStandardMaterial;

  constructor({ scene, animations }: GLTF) {
    scene.rotation.y = Math.PI;
    scene.scale.setScalar(0.0009);
    scene.position.set(0, 2.45, -2.95);
    this.model.add(scene);
    this.mixer = new THREE.AnimationMixer(scene);
    this.mixer.clipAction(animations[0]).play();
    this.mixer.update(0);
    scene.updateMatrixWorld(true);
    // Keep an unscaled coordinate frame on each animated engine.
    for (const suffix of ['', '001']) {
      const mesh = scene.getObjectByName('Propulsores-001_low' + suffix + '_Propulsores_0')!;
      const marker = new THREE.Group();
      new THREE.Box3().setFromObject(mesh, true).getCenter(marker.position);
      mesh.attach(marker);
      this.engines.push(marker);
    }
    const arc = scene.getObjectByName('Propulsores-001_low002_Rayos_0') as THREE.Mesh;
    this.arc = arc.material as THREE.MeshStandardMaterial;
    this.arc.emissive.set(0x7799ff);
  }

  ignite() {
    const plume = new THREE.ConeGeometry(0.17, 1, 16).translate(0, 0.5, 0).rotateX(-Math.PI / 2);
    const colors = [];
    for (let i = 0; i < plume.attributes.position.count; i++) {
      const t = 1 + plume.attributes.position.getZ(i);
      colors.push(t * 0.12, t * 0.44, t, 0.84 * t);
    }
    plume.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
    const glow = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    for (const engine of this.engines) {
      const jet = new THREE.Mesh(plume, glow);
      jet.position.z = -1.92;
      engine.add(jet);
      this.jets.push(jet);
    }
  }

  update(dt: number, speed: number, boost: number) {
    const power = Math.min(1, Math.abs(speed) / 95) + boost;
    this.mixer.update(dt * (0.65 + power * 0.35));
    this.model.position.y = Math.sin(this.mixer.time * 3) * 0.07;
    this.arc.emissiveIntensity = 1 + Math.random() * 2 + power;
    for (const jet of this.jets) jet.scale.z = (0.55 + power * 0.85) * (0.85 + Math.random() * 0.3);
  }
}
