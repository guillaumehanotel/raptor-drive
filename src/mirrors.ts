import * as THREE from 'three';
import type { Car } from './vehicle';

const HEIGHT = 160; // px
const REACH = 900; // m
const DEG = Math.PI / 180;

/** Where each mirror looks from, in truck axes, and how it is set. Aimed by hand, as a driver does. */
const VIEWS = [
  { side: 1, eye: new THREE.Vector3(1.05, 1.34, 0.72), yaw: -4 * DEG, pitch: -5 * DEG, fov: 24 },
  { side: -1, eye: new THREE.Vector3(-1.05, 1.34, 0.72), yaw: 4 * DEG, pitch: -5 * DEG, fov: 24 },
  // From behind the cab: the seats and the tinted rear window would fill it.
  { side: 0, eye: new THREE.Vector3(0, 1.62, -1.1), yaw: 0, pitch: -5 * DEG, fov: 20 },
];

interface Mirror {
  mesh: THREE.Mesh;
  center: THREE.Vector3;
  camera: THREE.PerspectiveCamera;
  target: THREE.WebGLRenderTarget;
}

/** The three mirrors show what is behind, one of them redrawn per frame. From outside they stay plain. */
export class Mirrors {
  private readonly mirrors: Mirror[] = [];
  private readonly plain: THREE.Mesh;
  private readonly frustum = new THREE.Frustum();
  private readonly ball = new THREE.Sphere();
  private turn = 0;

  /** `shell` is the body of the truck, without its wheels. */
  constructor(private readonly shell: THREE.Object3D, car: Car = 'ranger') {
    const bike = shell.name === 'fork';
    let found: THREE.Mesh | undefined;
    shell.traverse((o) => {
      if (o instanceof THREE.Mesh && o.material.name === 'Miroir') found = o;
    });
    if (!found) throw new Error('Missing mirrors in vehicle model');
    this.plain = found;
    shell.updateWorldMatrix(true, true);
    const toShell = shell.matrixWorld.clone().invert().multiply(found.matrixWorld);
    // Transform into float storage. Quantized positions cannot hold shell coordinates beyond ±1.
    const source = found.geometry.toNonIndexed().getAttribute('position');
    const points = new THREE.Float32BufferAttribute(new Float32Array(source.count * 3), 3);
    const point = new THREE.Vector3();
    for (let i = 0; i < source.count; i++) {
      point.fromBufferAttribute(source, i).applyMatrix4(toShell);
      points.setXYZ(i, point.x, point.y, point.z);
    }
    for (const view of VIEWS) {
      if (bike && !view.side) continue;
      const corners: number[] = [];
      for (let i = 0; i < points.count; i += 3) {
        const x = (points.getX(i) + points.getX(i + 1) + points.getX(i + 2)) / 3;
        if ((!bike && Math.abs(x) < 0.5 ? 0 : Math.sign(x)) === view.side) for (let k = i; k < i + 3; k++) corners.push(points.getX(k), points.getY(k), points.getZ(k));
      }
      if (!corners.length) continue; // The VW has only the two exterior mirrors.
      const geometry = new THREE.BufferGeometry();
      const position = new THREE.Float32BufferAttribute(corners, 3);
      geometry.setAttribute('position', position);
      geometry.computeBoundingBox();
      const { min, max } = geometry.boundingBox!;
      const [width, height] = [max.x - min.x, max.y - min.y];
      // The left edge shows the left side of the truck: a camera looking back has it on its right.
      const uv = Array.from({ length: position.count }, (_, i) => [(position.getX(i) - min.x) / width, (position.getY(i) - min.y) / height]).flat();
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));

      const target = new THREE.WebGLRenderTarget(Math.round((HEIGHT * width) / height), HEIGHT, { type: THREE.HalfFloatType, samples: 2 });
      const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: target.texture, color: 0xd8dde0, fog: false, side: THREE.DoubleSide }));
      mesh.visible = false;
      shell.add(mesh);
      const camera = new THREE.PerspectiveCamera(view.fov, width / height, 0.1, REACH);
      if (bike) camera.position.copy(geometry.boundingBox!.getCenter(new THREE.Vector3())).z -= 0.03;
      else if (car === 'multipla') camera.position.set(view.side * 1.02, view.side ? 1.08 : 1.35, view.side ? 0.7 : -1.95);
      else if (car === 'peugeot') camera.position.set(view.side * 1.04, view.side ? 1.03 : 1.24, view.side ? 0.48 : -2.1);
      else if (car === 'landcruiser') camera.position.set(view.side * 1.05, view.side ? 1.44 : 1.72, view.side ? 0.4 : -3.3);
      else camera.position.copy(view.eye);
      camera.rotation.set(view.pitch, view.yaw, 0, 'YXZ');
      shell.add(camera);
      this.mirrors.push({ mesh, camera, target, center: geometry.boundingBox!.getCenter(new THREE.Vector3()) });
    }
  }

  /** Draws each of them once, while the game loads: the first time is slow. */
  warmUp(renderer: THREE.WebGLRenderer, scene: THREE.Scene): void {
    for (const mirror of this.mirrors) this.draw(mirror, renderer, scene);
  }

  /** `aim` prepares what depends on the camera, then is called again for the main one. */
  update(renderer: THREE.WebGLRenderer, scene: THREE.Scene, driver: THREE.PerspectiveCamera, inside: boolean, aim: (camera: THREE.PerspectiveCamera, pixels: number) => void): void {
    this.plain.visible = !inside;
    for (const { mesh } of this.mirrors) mesh.visible = inside;
    if (!inside) return;
    driver.updateMatrixWorld();
    this.frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(driver.projectionMatrix, driver.matrixWorldInverse));
    const seen = this.mirrors.filter(({ center }) => {
      this.ball.set(center, 0.12).applyMatrix4(this.shell.matrixWorld);
      return this.frustum.intersectsSphere(this.ball);
    });
    if (!seen.length) return;
    const mirror = seen[this.turn++ % seen.length];
    mirror.camera.updateWorldMatrix(true, false);
    aim(mirror.camera, HEIGHT);
    this.draw(mirror, renderer, scene);
    aim(driver, renderer.domElement.height);
  }

  private draw({ camera, target }: Mirror, renderer: THREE.WebGLRenderer, scene: THREE.Scene): void {
    const shown = this.mirrors.map(({ mesh }) => mesh.visible);
    for (const { mesh } of this.mirrors) mesh.visible = false; // none may show itself
    const shadows = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false; // those of the last frame will do
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate = shadows;
    this.mirrors.forEach(({ mesh }, i) => { mesh.visible = shown[i]; });
  }
}
