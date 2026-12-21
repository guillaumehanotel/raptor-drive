import * as THREE from 'three';

const up = new THREE.Vector3(0, 1, 0);
const point = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** A seated rider in the bike's local coordinates. The hands follow the grips. */
export class Rider extends THREE.Group {
  private readonly arms: ((fork: THREE.Object3D) => void)[] = [];

  private readonly legs: ((angle: number) => void)[] = [];

  constructor(cyclist = false) {
    super();
    if (cyclist) this.position.set(0, 0.245, 0.045);
    const leather = new THREE.MeshStandardMaterial({ color: 0x242126, roughness: 0.62 });
    const boots = new THREE.MeshStandardMaterial({ color: 0x151619 });
    const denim = new THREE.MeshStandardMaterial({ color: 0x293345 });
    const paint = new THREE.MeshStandardMaterial({ color: 0xd3541e, roughness: 0.32 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x172230, metalness: 0.45, roughness: 0.16 });
    const sphere: THREE.BufferGeometry = new THREE.SphereGeometry(1, 24, 16);
    const capsule = new THREE.CapsuleGeometry(1, 2, 6, 14);
    const shape = (material: THREE.Material, at: THREE.Vector3, x: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(sphere, material);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.position.copy(at);
      mesh.scale.set(x, y, z);
      this.add(mesh);
      return mesh;
    };
    const limb = (material: THREE.Material, radius: number) => {
      const mesh = shape(material, point(0, 0, 0), radius, 1, radius);
      mesh.geometry = capsule;
      return (a: THREE.Vector3, b: THREE.Vector3) => {
        mesh.position.lerpVectors(a, b, 0.5);
        mesh.scale.y = (a.distanceTo(b) + radius * 1.4) / 4;
        mesh.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
      };
    };
    shape(denim, point(0, 0.808, -0.29), 0.168, 0.12, 0.15);
    shape(leather, point(0, 1.058, -0.215), 0.196, 0.325, 0.139).rotation.x = 0.31;
    shape(leather, point(0, 1.244, -0.155), 0.234, 0.126, 0.142);
    shape(boots, point(0, 1.355, -0.125), 0.085, 0.135, 0.09);
    shape(paint, point(0, 1.5, -0.093), 0.143, 0.17, 0.164);
    shape(glass, point(0, 1.51, -0.02), 0.141, 0.08, 0.122);
    shape(boots, point(0, 1.392, -0.056), 0.123, 0.057, 0.15);
    for (const s of [-1, 1]) {
      const knee = point(s * 0.188, 0.675, 0.075);
      const hip = point(s * 0.094, 0.83, -0.302);
      const thigh = limb(denim, 0.089);
      const shin = limb(denim, 0.067);
      const foot = shape(boots, point(s * 0.218, 0.276, 0.073), 0.063, 0.075, 0.155);
      if (cyclist) this.legs.push(angle => {
        foot.position.set(s * 0.13, 0.365 + s * 0.17 * Math.sin(angle), -0.096 - s * 0.17 * Math.cos(angle)).sub(this.position);
        const ankle = foot.position.clone().add(point(0, 0.035, -0.055));
        const axis = ankle.clone().sub(hip);
        const bend = Math.sqrt(Math.max(0, 0.445 ** 2 - axis.lengthSq() / 4));
        knee.lerpVectors(hip, ankle, 0.5).addScaledVector(point(s * 0.12, axis.z, -axis.y).normalize(), bend);
        thigh(hip, knee);
        shin(knee, ankle);
      });
      else {
        thigh(hip, knee);
        shin(knee, point(s * 0.217, 0.31, 0.009));
      }
      const shoulder = point(s * 0.184, 1.25, -0.16);
      const upper = limb(leather, 0.069);
      const lower = limb(leather, 0.058);
      const glove = shape(boots, shoulder, 0.066, 0.055, 0.074);
      this.arms.push(fork => {
        const hand = cyclist ? point(s * 0.26, 1.15, 0.22) : point(s * 0.363, 1.025, 0.258);
        hand.sub(fork.position).applyQuaternion(fork.quaternion).add(fork.position).sub(this.position);
        const elbow = shoulder.clone().lerp(hand, 0.44).add(point(0.09 * s, -0.15, -0.033));
        upper(shoulder, elbow);
        lower(elbow, hand);
        glove.position.copy(hand);
      });
    }
  }

  steer(fork: THREE.Object3D, angle: number): void {
    for (const pose of this.legs) pose(angle);
    for (const pose of this.arms) pose(fork);
  }
}
