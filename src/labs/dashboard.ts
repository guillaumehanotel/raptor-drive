import * as THREE from 'three';
import type { Vehicle } from '../vehicle';

/** What Pete has before him at the wheel of his truck, too fine for the painted model: two dials that work, a postcard, a gourd that nods. */
const BIG = { x: 0.37, y: 1.325, r: 0.068 }, SMALL = { x: 0.2, y: 1.315, r: 0.045 }, FACE = 0.458; // m, in the frame of the truck
const SWEEP = 2.3, FASTEST = 160; // rad on each side of straight up, km/h
/** The eye, a little behind the model's wheel: the dials show between its spokes. */
export const EYE = new THREE.Vector3(0.37, 1.56, -0.08);
const INK = '#3a2a22', CREAM = '#efe3c4', RED = '#b5402c';

function drawn(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  draw(canvas.getContext('2d')!);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return map;
}
/** 512 px across. `marks`: how many long ones, `label`: what is written by each. */
const dialFace = (marks: number, label: (k: number) => string, word: string, danger: number) => drawn(512, 512, (c) => {
  c.fillStyle = CREAM; c.fillRect(0, 0, 512, 512);
  const shade = c.createRadialGradient(256, 256, 120, 256, 256, 256);
  shade.addColorStop(0, 'rgba(120,80,40,0)'); shade.addColorStop(1, 'rgba(120,80,40,0.45)');
  c.fillStyle = shade; c.fillRect(0, 0, 512, 512);
  c.translate(256, 256); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.strokeStyle = RED; c.lineWidth = 16; c.beginPath(); c.arc(0, 0, 214, -Math.PI / 2 + SWEEP * (2 * danger - 1), -Math.PI / 2 + SWEEP); c.stroke();
  c.strokeStyle = c.fillStyle = INK; c.font = 'bold 50px Georgia, serif';
  for (let k = 0; k <= (marks - 1) * 4; k++) {
    const a = SWEEP * (k / ((marks - 1) * 2) - 1), long = k % 4 === 0;
    c.save(); c.rotate(a); c.fillRect(long ? -5 : -2, -226, long ? 10 : 4, long ? 40 : 22); c.restore();
    if (long) c.fillText(label(k / 4), Math.sin(a) * 152, -Math.cos(a) * 152);
  }
  c.font = 'italic 38px Georgia, serif'; c.fillText(word, 0, 110);
});
/** The great collector of La Corolle, as printed for those who left. */
const postcard = () => drawn(384, 256, (c) => {
  c.fillStyle = '#f3ead2'; c.fillRect(0, 0, 384, 256);
  const sky = c.createLinearGradient(0, 16, 0, 190); sky.addColorStop(0, '#6fa9b5'); sky.addColorStop(1, '#f2c48d');
  c.fillStyle = sky; c.fillRect(16, 16, 352, 224);
  c.fillStyle = '#b9583a'; c.beginPath(); c.moveTo(16, 170); c.lineTo(60, 128); c.lineTo(130, 126); c.lineTo(160, 172); c.lineTo(250, 170); c.lineTo(290, 140); c.lineTo(350, 138); c.lineTo(368, 168); c.lineTo(368, 240); c.lineTo(16, 240); c.fill();
  c.strokeStyle = '#f6efe0'; c.lineCap = 'round';
  for (const [x, y, w] of [[0, 62, 20], [-62, 88, 11], [64, 84, 11], [-34, 56, 9], [36, 54, 9]]) { c.lineWidth = w; c.beginPath(); c.moveTo(196, 206); c.quadraticCurveTo(196, 130, 196 + x, y); c.stroke(); }
  c.fillStyle = '#3f8076'; for (const [x, y, r] of [[0, 56, 46], [-66, 84, 32], [68, 80, 32], [-36, 52, 26], [40, 48, 26]]) { c.beginPath(); c.ellipse(196 + x, y, r, r * 0.26, 0, 0, 7); c.fill(); }
  const roofs = ['#d9a45c', '#c96f4a', '#e6cf9f', '#4d8d86']; for (let k = 0; k < 26; k++) { c.fillStyle = roofs[(k * 7) % 4]; const h = 14 + ((k * 13) % 17); c.fillRect(18 + k * 13.4, 226 - h, 15, h + 14); }
  c.fillStyle = '#7a2f22'; c.font = 'italic bold 34px Georgia, serif'; c.fillText('La Corolle', 34, 54);
});

export class Dashboard {
  readonly group = new THREE.Group();
  private readonly needles: THREE.Object3D[] = [];
  private readonly gourd = new THREE.Group();
  private readonly shown = [0, 0];
  private sway = 0; private pace = 0; private nod = 0; private rate = 0;
  private speed = 0; private heading = 0;

  constructor(private readonly vehicle: Vehicle) {
    const { group } = this, brass = new THREE.MeshStandardMaterial({ color: 0xa9782f, roughness: 0.45, metalness: 0.35 }), ink = new THREE.MeshStandardMaterial({ color: 0xa8321f, roughness: 0.6 });
    for (const [at, map] of [[BIG, dialFace(9, (k) => String(k * 20), 'km/h', 0.8)], [SMALL, dialFace(3, (k) => ['0', '½', '1'][k], 'élan', 0.75)]] as const) {
      // They face the driver, who looks along +z.
      const dial = new THREE.Group(); dial.position.set(at.x, at.y, FACE); dial.rotation.set(-0.05, Math.PI, 0, 'YXZ');
      const face = new THREE.Mesh(new THREE.CircleGeometry(at.r, 40), new THREE.MeshStandardMaterial({ map, roughness: 0.85, emissive: 0xffc070, emissiveMap: map, emissiveIntensity: 0.05 }));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(at.r, at.r * 0.1, 10, 40), brass), needle = new THREE.Group(), hand = new THREE.Mesh(new THREE.BoxGeometry(at.r * 0.05, at.r * 0.92, 0.002), ink), cap = new THREE.Mesh(new THREE.CylinderGeometry(at.r * 0.11, at.r * 0.13, 0.006, 16).rotateX(Math.PI / 2), brass);
      hand.position.y = at.r * 0.3; needle.add(hand, cap); needle.position.z = 0.005;
      dial.add(face, ring, needle); group.add(dial); this.needles.push(needle);
    }
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.107), new THREE.MeshStandardMaterial({ map: postcard(), roughness: 0.9, side: THREE.DoubleSide }));
    card.position.set(-0.16, 1.452, 0.54); card.rotation.set(0.3, Math.PI + 0.22, 0.05, 'YXZ'); group.add(card);
    // The gourd: a body on a spring, its hat, what is left of its smile.
    const skin = new THREE.MeshStandardMaterial({ color: 0xd98a2e, roughness: 0.7 }), straw = new THREE.MeshStandardMaterial({ color: 0xdcb765, roughness: 0.95 }), dark = new THREE.MeshStandardMaterial({ color: 0x2e1c14, roughness: 0.8 }), put = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) => { const one = new THREE.Mesh(geometry, material); one.position.set(x, y, z); return one; };
    const spring = put(new THREE.CylinderGeometry(0.012, 0.018, 0.014, 14), brass, 0, 0.007, 0), { gourd } = this;
    const outline = [[0, 0], [0.018, 0.002], [0.025, 0.014], [0.022, 0.028], [0.013, 0.037], [0.016, 0.047], [0.014, 0.057], [0, 0.063]].map(([x, y]) => new THREE.Vector2(x, y));
    gourd.add(put(new THREE.LatheGeometry(outline, 22), skin, 0, 0, 0), put(new THREE.CylinderGeometry(0.03, 0.031, 0.003, 24), straw, 0, 0.056, 0), put(new THREE.CylinderGeometry(0.011, 0.015, 0.014, 18), straw, 0, 0.064, 0), ...[-1, 1].map((s) => put(new THREE.SphereGeometry(0.0022, 8, 6), dark, s * 0.006, 0.05, -0.0145)), put(new THREE.TorusGeometry(0.007, 0.0016, 6, 14, Math.PI).rotateZ(Math.PI), dark, 0, 0.025, -0.0235));
    gourd.position.y = 0.012;
    const stand = new THREE.Group(); stand.position.set(0.045, 1.404, 0.52); stand.rotation.y = -0.35; stand.scale.setScalar(1.2); stand.add(spring, gourd); group.add(stand);
    vehicle.shell.add(group);
  }

  /** Only while the driver's eyes are ours. */
  update(dt: number, inside: boolean): void {
    this.group.visible = inside;
    if (!inside || !dt) return;
    const { speed, drawnHeading, boostLevel } = this.vehicle;
    [Math.min(1, (Math.abs(speed) * 3.6) / FASTEST), Math.min(1, boostLevel)].forEach((share, k) => { this.shown[k] += (share - this.shown[k]) * (1 - Math.exp(-7 * dt)); this.needles[k].rotation.z = -SWEEP * (2 * this.shown[k] - 1); });
    // It leans against what the truck does: a spring, hardly damped.
    const turn = Math.atan2(Math.sin(drawnHeading - this.heading), Math.cos(drawnHeading - this.heading)) / dt, side = THREE.MathUtils.clamp(turn * speed * 0.05, -0.5, 0.5), back = THREE.MathUtils.clamp(((speed - this.speed) / dt) * 0.035, -0.5, 0.5), step = Math.min(dt, 1 / 30);
    this.speed = speed; this.heading = drawnHeading;
    this.pace += (130 * (side - this.sway) - 3.2 * this.pace) * step; this.sway += this.pace * step;
    this.rate += (130 * (-back - this.nod) - 3.2 * this.rate) * step; this.nod += this.rate * step;
    this.gourd.rotation.set(this.nod, 0, this.sway);
  }
}
