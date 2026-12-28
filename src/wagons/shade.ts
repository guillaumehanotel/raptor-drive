import * as THREE from 'three';
import { wagon, type WagonId } from './plan';

/** m around a wagon, where its shade dies out. */
const EDGE = 0.55;
/** How much sky the body takes from the ground under it: little, when it is carried high. */
const BELLY: Record<WagonId, number> = { jug: 0.55, oven: 0.42, barge: 0.3, stairs: 0.55, pod: 0.58, grove: 0.4 };
const made = new Map<WagonId, { shape: THREE.PlaneGeometry; paint: THREE.MeshBasicMaterial }>();

/** What stands on the ground darkens it, sun or no sun: a soft stain under the body, a darker one at each wheel. One sheet, drawn once for all those of a kind. */
export function shade(id: WagonId): THREE.Mesh {
  let one = made.get(id);
  if (!one) {
    const { axles } = wagon(id), half = Math.max(...axles.map((axle) => axle.x)), z0 = Math.min(...axles.map((axle) => axle.z - axle.r * 0.6)), z1 = Math.max(...axles.map((axle) => axle.z + axle.r * 0.6)), mid = (z0 + z1) / 2, long = (z1 - z0) / 2;
    const wide = half + EDGE, far = long + EDGE, w = 48, h = Math.round((w * far) / wide), data = new Uint8Array(w * h * 4);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = (((i + 0.5) / w) * 2 - 1) * wide, z = (((j + 0.5) / h) * 2 - 1) * far, dx = Math.abs(x) - half + 0.1, dz = Math.abs(z) - long, out = Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0);
      let light = 1 - BELLY[id] * THREE.MathUtils.smoothstep(-out, -0.4, 0.45);
      for (const axle of axles) for (const s of axle.x ? [-1, 1] : [0]) light *= 1 - 0.72 * Math.exp(-(((x - s * axle.x) / (axle.w * 0.5 + 0.1)) ** 2) - ((z + mid - axle.z) / (axle.r * 0.62)) ** 2);
      const rim = Math.min(1, 6 * Math.min(1 - Math.abs(x) / wide, 1 - Math.abs(z) / far));
      data.set([30, 17, 16, Math.round(255 * (1 - light) * rim)], (j * w + i) * 4);
    }
    const map = new THREE.DataTexture(data, w, h);
    map.colorSpace = THREE.SRGBColorSpace;
    map.magFilter = map.minFilter = THREE.LinearFilter;
    map.needsUpdate = true;
    const shape = new THREE.PlaneGeometry(wide * 2, far * 2);
    // Row 0 of the picture is the tail.
    shape.rotateX(Math.PI / 2).translate(0, 0.035, mid);
    one = { shape, paint: new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }) };
    made.set(id, one);
  }
  const sheet = new THREE.Mesh(one.shape, one.paint);
  sheet.name = 'shade';
  sheet.receiveShadow = sheet.castShadow = false;
  return sheet;
}
