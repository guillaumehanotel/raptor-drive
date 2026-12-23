import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';

const frames = 16;

// Sample only vertices referenced by the reduced index. Two texture rows per
// pose hold positions and normals in actor space, shared by every distant walker.
function bake(
  mesh: THREE.SkinnedMesh,
  low: THREE.BufferGeometry,
  mixer: THREE.AnimationMixer,
  clips: THREE.AnimationClip[],
) {
  const columns = new Float32Array(low.attributes.position.count);
  const vertices = Array.from(new Set(low.index!.array));
  vertices.forEach((v, i) => (columns[v] = i));
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(low.index);
  geometry.setAttribute('position', low.attributes.position);
  geometry.setAttribute('uv', low.attributes.uv);
  geometry.setAttribute('poseColumn', new THREE.BufferAttribute(columns, 1));

  const width = vertices.length;
  const data = new Float32Array(width * 4 * frames * clips.length * 2);
  const p = new THREE.Vector4();
  let offset = 0;
  for (const clip of clips) {
    const action = mixer.clipAction(clip).reset().play();
    for (let frame = 0; frame < frames; frame++) {
      action.time = (clip.duration * frame) / frames;
      mixer.update(0);
      (mixer.getRoot() as THREE.Object3D).updateMatrixWorld(true);
      for (const v of vertices) {
        for (const [attribute, w, row] of attributes) {
          const a = low.attributes[attribute];
          p.set(a.getX(v), a.getY(v), a.getZ(v), w);
          mesh
            .applyBoneTransform(v, p)
            .applyMatrix4(mesh.matrixWorld)
            .toArray(data, offset + row * width * 4);
        }
        offset += 4;
      }
      offset += width * 4;
    }
    action.stop();
  }
  const poses = new THREE.DataTexture(data, width, frames * clips.length * 2, THREE.RGBAFormat, THREE.FloatType);
  poses.needsUpdate = true;
  const source = mesh.material as THREE.MeshStandardMaterial;
  const material = new THREE.MeshLambertMaterial({ map: source.map, color: source.color });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.poses = { value: poses };
    shader.vertexShader =
      `
      uniform highp sampler2D poses;
      attribute float poseColumn;
      attribute float poseFrame;
    ` +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
        ivec2 texel = ivec2(int(poseColumn), int(poseFrame)*2);
        vec3 objectNormal = normalize(texelFetch(poses, texel + ivec2(0,1), 0).xyz);
      `,
        )
        .replace('#include <begin_vertex>', 'vec3 transformed = texelFetch(poses, texel, 0).xyz;');
  };
  return { geometry, material };
}
const attributes = [
  ['position', 1, 0],
  ['normal', 0, 1],
] as const;

export class Crowd {
  private readonly batches: THREE.InstancedMesh[] = [];
  private readonly frame: THREE.InstancedBufferAttribute;
  protected readonly rows: Map<THREE.AnimationClip, number>;
  protected count = 0;

  constructor(
    group: THREE.Group,
    model: GLTF,
    distant: WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>,
    capacity: number,
    clips: THREE.AnimationClip[],
  ) {
    const mixer = new THREE.AnimationMixer(model.scene);
    this.rows = new Map(clips.map((clip, i) => [clip, i * frames]));
    this.frame = new THREE.InstancedBufferAttribute(new Float32Array(capacity), 1).setUsage(THREE.DynamicDrawUsage);
    model.scene.traverse((mesh) => {
      if (!(mesh instanceof THREE.SkinnedMesh)) return;
      const { geometry, material } = bake(mesh, distant.get(mesh.geometry)!, mixer, clips);
      geometry.setAttribute('poseFrame', this.frame);
      const batch = new THREE.InstancedMesh(geometry, material, capacity);
      batch.count = 0;
      batch.frustumCulled = false;
      batch.receiveShadow = true;
      batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      group.add(batch);
      this.batches.push(batch);
    });
  }

  add(root: THREE.Group, action: THREE.AnimationAction) {
    const frame = Math.floor((frames * action.time) / action.getClip().duration) % frames;
    this.frame.setX(this.count, frame + this.rows.get(action.getClip())!);
    root.updateMatrix();
    for (const batch of this.batches) batch.setMatrixAt(this.count, root.matrix);
    this.count++;
  }

  protected put(matrix: THREE.Matrix4, clip: THREE.AnimationClip, t: number) {
    this.frame.setX(this.count, (Math.floor((frames * t) / clip.duration) % frames) + this.rows.get(clip)!);
    for (const batch of this.batches) batch.setMatrixAt(this.count, matrix);
    this.count++;
  }

  flush() {
    for (const batch of this.batches) {
      batch.count = this.count;
      batch.visible = this.count > 0;
      if (this.count) batch.instanceMatrix.needsUpdate = true;
    }
    if (this.count) this.frame.needsUpdate = true;
    this.count = 0;
  }
}

/** Hundreds of them, far away: no object each, only a place and a moment of a clip. */
export class Mass extends Crowd {
  private readonly clips: Map<string, THREE.AnimationClip>;
  constructor(group: THREE.Group, model: GLTF, low: WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>, private readonly capacity: number, clips: THREE.AnimationClip[]) {
    super(group, model, low, capacity, clips);
    this.clips = new Map(clips.map((clip) => [clip.name, clip]));
  }
  stand(matrix: THREE.Matrix4, clip: { name: string }, t: number): void {
    const wanted = this.clips.get(clip.name);
    if (wanted && this.count < this.capacity) this.put(matrix, wanted, t);
  }
}
