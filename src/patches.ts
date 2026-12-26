import * as THREE from 'three';

/** m from the camera: where a patch starts to fade, and where it is gone. */
const FADE = 42, FAR = 75;
/** m above the ground, and how dark under a creature close by. */
const LIFT = 0.025, DARK = 0.5;

function disc(): THREE.Texture {
  const size = 64, canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!, fade = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [at, alpha] of [[0, 1], [0.35, 0.86], [0.7, 0.34], [1, 0]]) fade.addColorStop(at, `rgba(255,255,255,${alpha})`);
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/**
 * A soft dark patch on the ground under each creature close enough to be looked at: what ties it to the sand when the sun
 * is low, behind a cloud, or casts no shadow that far. One draw for all of them, nothing kept from one image to the next.
 */
export class Patches {
  static readonly far = FAR;
  private readonly mesh: THREE.InstancedMesh;
  private readonly matrices: Float32Array;
  private readonly shades: Float32Array;
  private count = 0;

  constructor(scene: THREE.Object3D, private readonly size = 160) {
    const material = new THREE.MeshBasicMaterial({ map: disc(), color: 0x140c06, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    // The colour of an instance is how dark it is, not a tint.
    material.onBeforeCompile = (shader) => { shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.a *= vColor.r;'); };
    material.customProgramCacheKey = () => 'patches';
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), material, size);
    this.mesh.setColorAt(0, new THREE.Color(0, 0, 0)); // have the colours before the shader is prepared (warmup.ts)
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1; // under the dust and the splashes
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage);
    this.matrices = this.mesh.instanceMatrix.array as Float32Array;
    this.shades = this.mesh.instanceColor!.array as Float32Array;
    scene.add(this.mesh);
  }

  /**
   * One patch: under `x`, `y`, `z` on the ground, `wide` and `long` m to each side and ahead of something that faces `yaw`,
   * on ground that rises by `rise.x` and `rise.y` m per m along x and z, seen from `distance` m.
   */
  add(x: number, y: number, z: number, wide: number, long: number, yaw: number, rise: THREE.Vector2, distance: number): void {
    if (this.count >= this.size || distance >= FAR) return;
    const m = this.matrices, o = this.count * 16, sin = Math.sin(yaw), cos = Math.cos(yaw);
    const ax = cos * wide, az = -sin * wide, bx = sin * long, bz = cos * long;
    m[o] = ax; m[o + 1] = rise.x * ax + rise.y * az; m[o + 2] = az; m[o + 3] = 0;
    m[o + 4] = 0; m[o + 5] = 1; m[o + 6] = 0; m[o + 7] = 0;
    m[o + 8] = bx; m[o + 9] = rise.x * bx + rise.y * bz; m[o + 10] = bz; m[o + 11] = 0;
    m[o + 12] = x; m[o + 13] = y + LIFT; m[o + 14] = z; m[o + 15] = 1;
    this.shades[this.count * 3] = DARK * Math.min(1, (FAR - distance) / (FAR - FADE));
    this.count++;
  }

  /** How many were asked for since the last image. */
  get used(): number { return this.count; }

  /** Once per image, after the last `add`. */
  flush(): void {
    const { mesh, count } = this;
    mesh.count = count;
    mesh.visible = count > 0;
    this.count = 0;
    if (!count) return;
    mesh.instanceMatrix.clearUpdateRanges();
    mesh.instanceMatrix.addUpdateRange(0, count * 16);
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.clearUpdateRanges();
    mesh.instanceColor!.addUpdateRange(0, count * 3);
    mesh.instanceColor!.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    (this.mesh.material as THREE.MeshBasicMaterial).map?.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.geometry.dispose();
    this.mesh.dispose();
  }
}
