import * as THREE from 'three';
import { receiveVolume, type Mood } from '../architecture/material';
import type { Action } from '../labs/actions';
import type { Vehicle } from '../vehicle';
import type { Home } from './home';
import { CHARMS, MIRROR, PAINTS, PIECES, type CharmId, type PaintId, type PieceId } from './kit';

export { CHARMS, PAINTS, PIECES, type CharmId, type PaintId, type PieceId } from './kit';
/** What the truck wears. Written as it is under `KEY`. */
export interface Outfit { version: 1; paint: PaintId; pieces: PieceId[]; charm: CharmId | null }
export const KEY = 'jpl-home-truck-v1';
const PLAIN: Outfit = { version: 1, paint: 'blue', pieces: [], charm: null };
/** Parcels: what the bed holds, with its side boards, with the rack. */
const HOLD = { bed: 6, boards: 6, rack: 2 } as const;

/** Read from what was kept, without trusting it. */
export function readOutfit(from: string | null): Outfit {
  try {
    const { version, paint, pieces, charm } = JSON.parse(from ?? '') as Partial<Outfit>;
    if (version !== 1) return { ...PLAIN, pieces: [] };
    return { version: 1, paint: paint && paint in PAINTS ? paint : 'blue', pieces: Array.isArray(pieces) ? (Object.keys(PIECES) as PieceId[]).filter((id) => pieces.includes(id)) : [], charm: charm && charm in CHARMS ? charm : null };
  } catch { return { ...PLAIN, pieces: [] }; }
}
/** The light under the roofs, for what was not sculpted with them: the truck, Pete. */
export function underLamps(mood: Mood, ...roots: THREE.Object3D[]): void {
  const done = new Set<THREE.Material>();
  for (const root of roots) root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    for (const material of [o.material].flat() as THREE.Material[]) {
      if (done.has(material) || material.defines?.LAMPLIT || !(material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshLambertMaterial)) continue;
      done.add(material);
      const before = material.onBeforeCompile, key = material.customProgramCacheKey.call(material);
      material.onBeforeCompile = (shader, renderer) => { before.call(material, shader, renderer); receiveVolume(shader, mood); };
      material.customProgramCacheKey = () => `${key}-lamps`; material.defines = { ...material.defines, LAMPLIT: 1 }; material.needsUpdate = true;
    }
  });
}

/** What Pete does to his truck: each thing is taken where it waits in the garage, seen on the truck at once, and can be put back. */
export class Rig {
  readonly outfit: Outfit;
  /** Something was put on or taken off. */
  onChange: (() => void) | null = null;
  private readonly coat = { value: new THREE.Color() };
  private readonly fresh = { value: 0 };
  private readonly models = new Map<string, THREE.Group>();
  private readonly plain: { power: number; topSpeed: number; sandDrag: number; mudDrag: number; mudGrip: number; climbSlope: number };
  private readonly wheels: THREE.Object3D[] = [];
  private readonly bare: THREE.Vector3[] = [];
  private readonly beams: { light: THREE.SpotLight; reach: number; angle: number; decay: number }[] = [];
  private readonly hung = new THREE.Group();
  private sway = 0;
  private swing = 0;
  private last = 0;

  private constructor(readonly home: Home, readonly vehicle: Vehicle, private readonly store: Storage | null) {
    this.outfit = readOutfit(store?.getItem(KEY) ?? null);
    const { power, topSpeed, sandDrag, mudDrag, mudGrip, climbSlope } = vehicle.tuning;
    this.plain = { power, topSpeed, sandDrag, mudDrag, mudGrip, climbSlope };
  }
  /** Before the first image: a material changes, and has to be compiled with the others. */
  static async open(home: Home, vehicle: Vehicle, store: Storage | null = localStorage): Promise<Rig> {
    const self = new Rig(home, vehicle, store);
    self.paintable();
    for (const name of ['wheel_FL', 'wheel_FR', 'wheel_RL', 'wheel_RR']) { const wheel = vehicle.body.getObjectByName(name); if (wheel) { self.wheels.push(wheel); self.bare.push(wheel.scale.clone()); } }
    vehicle.body.traverse((o) => { if (o instanceof THREE.SpotLight) self.beams.push({ light: o, reach: o.distance, angle: o.angle, decay: o.decay }); });
    const load = async (name: string) => { const group = await home.piece(name); group.traverse((o) => { o.castShadow = !/charm/.test(name); }); self.models.set(name, group); };
    await Promise.all([...Object.values(PIECES).flatMap(({ idle }, k) => [Object.keys(PIECES)[k], ...(idle ? [idle] : [])]), ...Object.keys(CHARMS).map((id) => `charm-${id}`)].map(load));
    self.hung.position.set(...MIRROR); vehicle.shell.add(self.hung);
    self.apply();
    return self;
  }
  /** Parcels it carries. */
  get capacity(): number { return HOLD.bed + (this.has('boards') ? HOLD.boards : 0) + (this.has('rack') ? HOLD.rack : 0); }
  get winch(): boolean { return this.has('winch'); }
  has(id: PieceId): boolean { return this.outfit.pieces.includes(id); }
  paint(id: PaintId): void { this.outfit.paint = id; this.keep(); }
  toggle(id: PieceId): void { const { pieces } = this.outfit, k = pieces.indexOf(id); if (k < 0) pieces.push(id); else pieces.splice(k, 1); this.keep(); }
  charm(id: CharmId | null): void { this.outfit.charm = this.outfit.charm === id ? null : id; this.keep(); }
  /** Everything back in its place, the truck as it was found. */
  strip(): void { this.outfit.paint = 'blue'; this.outfit.pieces.length = 0; this.outfit.charm = null; this.keep(); }
  private keep(): void { this.store?.setItem(KEY, JSON.stringify(this.outfit)); this.apply(); this.onChange?.(); }

  private apply(): void {
    const { tuning, shell } = this.vehicle, { plain } = this;
    this.coat.value.set(PAINTS[this.outfit.paint].color); this.fresh.value = this.outfit.paint === 'blue' ? 0 : 1;
    for (const [id, { on, rest, idle }] of Object.entries(PIECES) as [PieceId, (typeof PIECES)[PieceId]][]) {
      const model = this.models.get(id)!, worn = this.has(id), waits = idle ? this.models.get(idle)! : model;
      if (worn && on) { const [at, yaw = 0, pitch = 0, roll = 0] = on; shell.add(model); model.position.set(...at); model.rotation.set(pitch, yaw, roll, 'YXZ'); model.visible = true; }
      if (idle) { waits.visible = !worn; model.visible = worn; }
      if (!worn || !on) { const [at, yaw, pitch, roll] = rest; this.home.group.add(waits); this.home.lay(waits, at, yaw, pitch, roll); waits.visible = !worn; }
    }
    for (const id of Object.keys(CHARMS) as CharmId[]) { const model = this.models.get(`charm-${id}`)!; if (this.outfit.charm === id) { this.hung.add(model); model.position.set(0, 0, 0); model.rotation.set(0, 0, 0); } else { this.home.group.add(model); this.home.lay(model, CHARMS[id].at, Math.PI); } }
    // Four more headlights: the same beam, wider and farther, not one light more to draw.
    const bright = this.has('lamps'); for (const { light, reach, angle, decay } of this.beams) { light.distance = reach * (bright ? 1.55 : 1); light.angle = Math.min(1.2, angle * (bright ? 1.3 : 1)); light.decay = decay * (bright ? 0.88 : 1); }
    // Broad tyres float on sand and mud and cost speed on a road; the engine gives it back.
    const broad = this.has('tyres'), strong = this.has('engine');
    this.wheels.forEach((wheel, k) => wheel.scale.copy(this.bare[k]).multiply(broad ? BROAD : ONE));
    tuning.power = plain.power * (strong ? 1.18 : 1); tuning.topSpeed = plain.topSpeed + (strong ? 7 : 0) - (broad ? 3 : 0); tuning.climbSlope = plain.climbSlope * (strong ? 1.12 : 1);
    tuning.sandDrag = plain.sandDrag * (broad ? 0.45 : 1); tuning.mudDrag = plain.mudDrag * (broad ? 0.55 : 1); tuning.mudGrip = Math.min(1, plain.mudGrip * (broad ? 4 : 1));
  }
  /** The blue of its sheets gives way to a coat; rust, roof and what shows of the metal stay as they are. */
  private paintable(): void {
    const done = new Set<THREE.Material>();
    this.vehicle.body.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      for (const material of [o.material].flat() as THREE.Material[]) {
        if (material.name !== 'Carrosserie' || done.has(material)) continue;
        done.add(material);
        const before = material.onBeforeCompile, key = material.customProgramCacheKey.call(material), { coat, fresh } = this;
        material.onBeforeCompile = (shader, renderer) => {
          before.call(material, shader, renderer);
          shader.uniforms.uCoat = coat; shader.uniforms.uFresh = fresh;
          shader.fragmentShader = `uniform vec3 uCoat;\nuniform float uFresh;\n${shader.fragmentShader}`.replace('#include <map_fragment>', `#include <map_fragment>
            { vec3 was = diffuseColor.rgb; float blue = smoothstep(0.02, 0.3, (was.b - was.r) / max(was.b, 0.02)), light = dot(was, vec3(0.3, 0.5, 0.2)) / 0.17;
              diffuseColor.rgb = mix(was, uCoat * clamp(light, 0.25, 1.7), blue * uFresh); }`);
        };
        material.customProgramCacheKey = () => `${key}-coat`; material.needsUpdate = true;
      }
    });
  }
  /** One verb per thing, where the thing is: of two that are side by side, the one he looks at. `say`: a line at the foot of the screen, if there is one. */
  actions(add: (action: Action) => unknown, say: (line: string) => void = () => {}): void {
    const place = (x: number, y: number, z: number) => this.home.out(x, y, z), near = () => this.near;
    const far = 'Le camion est trop loin.', bed = () => `${this.capacity} colis`;
    for (const id of Object.keys(PAINTS) as PaintId[]) { const { name, at: [x, , z] } = PAINTS[id]; add({ at: place(x, 0.06, z), reach: 1.05, hold: 0.7, label: () => `Repeindre ${name}`, ready: () => this.outfit.paint !== id, run: () => { if (!near()) return say(far); this.paint(id); } }); }
    for (const id of Object.keys(PIECES) as PieceId[]) { const { put, take, rest: [[x, , z]] } = PIECES[id]; add({ at: place(x, 0.06, z), reach: id === 'engine' || id === 'boards' ? 1.5 : 1.25, hold: 0.5, label: () => (this.has(id) ? take : put), run: () => { if (!near()) return say(far); this.toggle(id); if (id === 'boards' || id === 'rack') say(bed()); } }); }
    for (const id of Object.keys(CHARMS) as CharmId[]) { const { name, at: [x, , z] } = CHARMS[id]; add({ at: place(x, 0.06, z), reach: 1.1, label: () => (this.outfit.charm === id ? `Décrocher ${name}` : `Accrocher ${name}`), run: () => { if (!near()) return say(far); this.charm(id); } }); }
  }
  /** Is the truck in the yard? */
  get near(): boolean { return this.vehicle.body.position.distanceTo(this.home.at) < 22; }
  /** What hangs in the cab lags behind. */
  live(dt: number): void {
    if (!this.outfit.charm) return;
    const { speed } = this.vehicle, push = THREE.MathUtils.clamp((speed - this.last) / Math.max(dt, 0.001), -12, 12); this.last = speed;
    this.swing += (-this.sway * 60 - this.swing * 2.2 - push * 1.6) * dt; this.sway += this.swing * dt;
    this.hung.rotation.x = THREE.MathUtils.clamp(this.sway, -0.8, 0.8);
  }
}
const ONE = new THREE.Vector3(1, 1, 1), BROAD = new THREE.Vector3(1.32, 1.06, 1.06);
