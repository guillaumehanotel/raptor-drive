import * as THREE from 'three';
import { characterLight } from '../character-light';
import type { Mode } from './anatomy';
import type { Blueprint } from './blueprint';
import { materials, type Look } from './paint';

/** Moments kept of each thing they do, and those things in the order of the rows. */
export const FRAMES = 16;
export const MODES: readonly Mode[] = ['idle', 'walk', 'chase', 'roar', 'attack'];

const A = new THREE.Vector3(), B = new THREE.Vector3();

/**
 * Where every vertex is, and where it faces, at each kept moment: two rows of a picture per moment, read by the graphics card.
 * The creatures drawn from it have no bones of their own. It pauses twice in each thing they do: under a millisecond a step.
 */
export function* bake(blueprint: Blueprint, geometry: THREE.BufferGeometry): Generator<void, THREE.DataTexture, void> {
  const { poser, design, frames = FRAMES } = blueprint, { position, normal, skinIndex, skinWeight } = geometry.attributes;
  const width = position.count, data = new Uint16Array(width * 4 * frames * MODES.length * 2), half = THREE.DataUtils.toHalfFloat;
  let row = 0;
  for (const mode of MODES) {
    const pace = mode === 'walk' ? blueprint.pace.walk : mode === 'chase' ? blueprint.pace.chase : 0;
    for (let frame = 0; frame < frames; frame++, row += 2) {
      blueprint.pose({ mode, phase: frame / frames, pace, drift: 0 });
      poser.settle();
      const at = row * width * 4, facing = at + width * 4;
      for (let v = 0; v < width; v++) {
        const a = skinIndex.getX(v), b = skinIndex.getY(v), w = skinWeight.getY(v);
        A.fromBufferAttribute(position, v).sub(design.bones[a].at).applyQuaternion(poser.wq[a]).add(poser.wp[a]);
        if (w > 0) A.lerp(B.fromBufferAttribute(position, v).sub(design.bones[b].at).applyQuaternion(poser.wq[b]).add(poser.wp[b]), w);
        data[at + v * 4] = half(A.x); data[at + v * 4 + 1] = half(A.y); data[at + v * 4 + 2] = half(A.z); data[at + v * 4 + 3] = half(1);
        A.fromBufferAttribute(normal, v).applyQuaternion(poser.wq[a]);
        if (w > 0) A.lerp(B.fromBufferAttribute(normal, v).applyQuaternion(poser.wq[b]), w);
        data[facing + v * 4] = half(A.x); data[facing + v * 4 + 1] = half(A.y); data[facing + v * 4 + 2] = half(A.z);
      }
      if (frame % 8 === 7) yield;
    }
  }
  const poses = new THREE.DataTexture(data, width, frames * MODES.length * 2, THREE.RGBAFormat, THREE.HalfFloatType);
  poses.needsUpdate = true;
  return poses;
}

function matter(poses: THREE.DataTexture, look: Look): THREE.Material {
  const material = new THREE.MeshLambertMaterial({ name: 'Chiendent en foule', map: look.map, vertexColors: true, side: look.far.side });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.poses = { value: poses };
    shader.vertexShader = `
      uniform highp sampler2D poses;
      attribute float poseFrame;
    ` + shader.vertexShader
      .replace('#include <beginnormal_vertex>', `
        ivec2 texel = ivec2(gl_VertexID, int(poseFrame) * 2);
        vec3 objectNormal = normalize(texelFetch(poses, texel + ivec2(0, 1), 0).xyz);
      `)
      .replace('#include <begin_vertex>', 'vec3 transformed = texelFetch(poses, texel, 0).xyz;');
    characterLight(shader);
  };
  // One program for every herd: only the picture of the poses differs, and each mesh brings its own.
  material.customProgramCacheKey = () => 'chiendent-herd';
  material.onBeforeRender = () => { /* the uniform is bound per material */ };
  return material;
}

/** Many creatures of one genome, each only a place and a moment: one draw for all of them. */
export class Herd {
  readonly batch: THREE.InstancedMesh;
  private readonly frame: THREE.InstancedBufferAttribute;
  private readonly poses: THREE.DataTexture;
  private count = 0;

  constructor(group: THREE.Group, source: THREE.BufferGeometry, poses: THREE.DataTexture, readonly capacity: number, look = materials(), private readonly frames = FRAMES) {
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(source.index);
    for (const name of ['position', 'color', 'uv']) geometry.setAttribute(name, source.attributes[name]);
    this.frame = new THREE.InstancedBufferAttribute(new Float32Array(capacity), 1).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('poseFrame', this.frame);
    this.poses = poses;
    this.batch = new THREE.InstancedMesh(geometry, matter(poses, look), capacity);
    this.batch.count = 0;
    this.batch.visible = false;
    this.batch.frustumCulled = false;
    this.batch.receiveShadow = true;
    this.batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(this.batch);
  }

  /** One more for this image. `phase`: 0..1 within what it does. */
  put(matrix: THREE.Matrix4, mode: Mode, phase: number): void {
    if (this.count >= this.capacity) return;
    const { frames } = this, frame = Math.floor(frames * (phase - Math.floor(phase))) % frames;
    this.frame.setX(this.count, frame + MODES.indexOf(mode) * frames);
    this.batch.setMatrixAt(this.count++, matrix);
  }

  flush(): void {
    this.batch.count = this.count;
    this.batch.visible = this.count > 0;
    if (this.count) { this.batch.instanceMatrix.needsUpdate = true; this.frame.needsUpdate = true; }
    this.count = 0;
  }

  dispose(): void {
    this.batch.removeFromParent();
    this.batch.geometry.dispose();
    (this.batch.material as THREE.Material).dispose();
    this.poses.dispose();
    this.batch.dispose();
  }
}
