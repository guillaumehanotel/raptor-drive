import * as THREE from 'three';
import { paced } from '../architecture/pace';
import { MOONLIT, VOLUME_GLSL, type Mood } from '../architecture/material';
import { CLOUDS, CLOUD_SHADE_GLSL } from '../clouds';
import { dimSun } from '../ground';
import { linkSky } from '../sky';
import { BARE, blank, ease, GOING, ONE_HAND, pose, SOCIAL, type Act, type Pose } from './acts';
import { carve, carveAside, type Shape } from './carving';
import { castOf, CROWNS, dyes, HAT_UNIT, SNUG } from './cast';
import { BONE, BONES, DYES, type V3 } from './sculpt';
import { SPECIES, type Kind, type Thing, type Who } from './species';

/** A place where somebody goes, and what they do there. */
export interface Stop { at: [x: number, z: number, y?: number]; /** Rad, or a point to look at. Without it: the way they came. */ face?: number | [x: number, z: number]; act?: Act; /** s. 0 = only passes. */ time?: number; holds?: Thing | null; /** m over the ground, when they sit. */ seat?: number; /** How they come here. */ gait?: Gait }
export type Gait = 'walk' | 'run' | 'hop' | 'haul';
export interface Life {
  who: Who;
  /** One stop: stays there. Several: goes round. */
  stops: Stop[];
  /** m/s. */
  pace?: number;
  /** How they go, when it is not on foot like everybody. */
  gait?: Gait;
  /** The height of their stops is the height of their way: nobody asks the ground. */
  level?: boolean;
  /** Who they follow, and how far behind, m. Only their first stop counts then. */
  after?: Person; behind?: number;
  /** Rad: bent, on top of their costume. */
  bow?: number;
  /** On a stool, on a step: nobody pushes them aside, not even him. */
  fixed?: boolean;
  /** Eyes closed, whatever they do. */
  shut?: boolean;
  size?: number;
  /** Hours between which they are out. */
  hours?: [from: number, to: number];
  /** Out only when it is true: after a place has been brought back. */
  present?: () => boolean;
}
/** Who walks among them: Pete on his feet, or a vehicle and its speed. */
export interface Passer { at: THREE.Vector3; velocity: THREE.Vector3; driving: boolean }

const ROOM = 256, WIDE = BONES * 3 + DYES;
/** m: seen at all; whoever is farther than CALM moves one image in three. */
const NEAR = 170, CALM = 42, SIGHT = 5.2;
/** m: how close one stands to talk. */
const COMPANY = 2.3;
/** m: from here one sees a person without the last of their folds. Moved surfaces, m: for whoever is that far, then in the shadows. */
const PLAIN = 10, FAR = 32;
const DOWN = new THREE.Vector3(0, -1, 0), AHEAD = new THREE.Vector3(0, 0, 1);

const SKIN_GLSL = `
  attribute vec3 tint;
  attribute vec4 bind;
  attribute float person;
  uniform highp sampler2D uJoints;
  mat4 joint(float n) {
    int k = int(n + 0.5) * 3, row = int(person + 0.5);
    return transpose(mat4(texelFetch(uJoints, ivec2(k, row), 0), texelFetch(uJoints, ivec2(k + 1, row), 0), texelFetch(uJoints, ivec2(k + 2, row), 0), vec4(0.0, 0.0, 0.0, 1.0)));
  }`;
const MOVE_GLSL = 'float dyed = floor(bind.x / 16.0); mat4 moved = joint(bind.y); if (bind.w > 0.0) moved = moved * (1.0 - bind.w / 255.0) + joint(bind.z) * (bind.w / 255.0);';

/** Soft spots in the paint of a skin, held by the resting shape. */
const MOTTLE_GLSL = `
  float grain(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float mottle(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(grain(i), grain(i + vec3(1, 0, 0)), f.x), mix(grain(i + vec3(0, 1, 0)), grain(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(grain(i + vec3(0, 0, 1)), grain(i + vec3(1, 0, 1)), f.x), mix(grain(i + vec3(0, 1, 1)), grain(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }`;

function skin(mood: Mood, joints: THREE.IUniform<THREE.DataTexture>): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  material.defines!.LAMPLIT = 1;
  material.onBeforeCompile = (shader) => {
    linkSky(shader);
    Object.assign(shader.uniforms, CLOUDS, mood.uniforms, { uJoints: joints });
    shader.vertexShader = `${SKIN_GLSL}\nvarying vec3 vPaint, vPlace, vFacing, vRest;\nvarying float vStuff, vCloud, vGleam;\n${CLOUD_SHADE_GLSL}\n${shader.vertexShader}`
      .replace('#include <beginnormal_vertex>', `${MOVE_GLSL}\n vec3 objectNormal = normalize(mat3(moved) * normal);`)
      .replace('#include <begin_vertex>', 'vec3 transformed = (moved * vec4(position, 1.0)).xyz;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vPaint = tint; vStuff = bind.x - dyed * 16.0;
        if (dyed > 0.5) vPaint = min(vec3(1.0), vPaint * texelFetch(uJoints, ivec2(${BONES * 3 - 1} + int(dyed + 0.5), int(person + 0.5)), 0).rgb); vRest = position + vec3(0.0, bind.y > 13.5 && abs(bind.y - 15.5) > 0.9 ? 1.0 : 0.0, 0.0); vFacing = objectNormal;
        // Whoever carries a lantern is lit by it.
        vGleam = texelFetch(uJoints, ivec2(${BONES * 3}, int(person + 0.5)), 0).a;
        if (vGleam > 0.0) { vec3 near = (joint(${BONE.hold}.0) * vec4(0.0, -0.18, 0.06, 1.0)).xyz - transformed; float far = dot(near, near); vGleam *= clamp(0.35 + 0.65 * dot(objectNormal, near / sqrt(far + 1e-4)), 0.0, 1.0) / (1.0 + far * 7.0); }
        vPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vCloud = cloudShade(vPlace.xz);`);
    shader.fragmentShader = dimSun(`varying vec3 vPaint, vPlace, vFacing, vRest;\nvarying float vStuff, vCloud, vGleam;\nuniform vec3 uSand;\nuniform float uGrime;\n${MOTTLE_GLSL}\n${VOLUME_GLSL}\n${shader.fragmentShader}`
      .replace('#include <color_fragment>', `
        vec3 facing = normalize(vFacing), seenFrom = normalize(cameraPosition - vPlace);
        float stuff = floor(vStuff + 0.5), rough = 0.62, away = length(vViewPosition), near = 1.0 - smoothstep(2.0, 6.0, away);
        vec3 paint = pow(vPaint, vec3(2.2));
        if (abs(stuff - 1.0) < 0.5) { // cloth: threads over and under
          vec2 thread = vec2(atan(vRest.x, vRest.z) * 46.0, vRest.y * 190.0);
          float weave = sin(thread.x * 3.14159) * sin(thread.y * 3.14159);
          paint *= 1.0 + 0.16 * weave * near;
          rough = 0.95;
        } else if (abs(stuff - 2.0) < 0.5) rough = 0.12;
        else if (abs(stuff - 3.0) < 0.5) { paint *= 0.9 + 0.2 * sin(vRest.x * 91.0 + sin(vRest.y * 77.0) * 2.0) * sin(vRest.z * 83.0 + vRest.y * 40.0) * near; rough = 0.7; }
        else if (abs(stuff - 4.0) < 0.5) rough = 0.5;
        else if (abs(stuff - 5.0) < 0.5) rough = 0.35;
        else if (abs(stuff - 6.0) < 0.5) { float turn = length(vRest.xz) * 260.0 + vRest.y * 300.0; paint *= 1.0 + 0.2 * sin(turn) * near; rough = 0.85; }
        else if (abs(stuff - 7.0) < 0.5) { paint *= 0.72 + 0.5 * mottle(vec3(vRest.x * 9.0, vRest.y * 130.0, vRest.z * 60.0)); rough = 0.85; }
        else if (stuff > 7.5) rough = 0.4;
        float broad = 0.5, fine = 0.5;
        if (away < 26.0) { broad = mottle(vRest * vec3(17.0, 11.0, 17.0)); fine = mottle(vRest * vec3(70.0, 38.0, 70.0)); }
        paint *= mix(vec3(0.86, 0.8, 0.78), vec3(1.1, 1.1, 1.06), broad) * (0.93 + 0.14 * fine);
        rough = clamp(rough + (fine - 0.5) * 0.25, 0.08, 1.0);
        // Dust from the road on what is near the ground.
        paint = mix(paint, uSand * 0.8, smoothstep(0.16, 0.0, vRest.y) * (0.18 + 0.4 * uGrime));
        diffuseColor.rgb = paint;
        vec4 around = volumeAt(vPlace, facing);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rough;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        ${MOONLIT}
        reflectedLight.indirectDiffuse *= mix(0.25, 1.0, around.z);
        // The flesh of a vegetable lets some light through: its edges glow, its shade is never black.
        float flesh = stuff < 0.5 || abs(stuff - 4.0) < 0.5 ? 1.0 : 0.35, rim = pow(1.0 - clamp(dot(seenFrom, facing), 0.0, 1.0), 3.0);
        reflectedLight.indirectDiffuse += diffuseColor.rgb * (0.12 + 0.55 * rim) * flesh * around.z * (1.0 - uPower * 0.8) * (irradiance * RECIPROCAL_PI + vec3(0.25, 0.17, 0.1) * vCloud * (1.0 - uPower));
        reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1.0, 0.44, 0.12) * (around.w * 3.4 + vGleam * 9.0) * uPower;
        if (stuff > 7.5) reflectedLight.indirectDiffuse += vec3(1.0, 0.4, 0.075) * (0.1 + 3.6 * uPower);
        #ifdef TONE_MAPPING
        moonlight = 1.0 - smoothstep(0.0, 0.12, around.w * uPower);
        #endif`), 'vCloud');
  };
  material.customProgramCacheKey = () => 'jpl-folk-2';
  return material;
}
function shadow(joints: THREE.IUniform<THREE.DataTexture>): THREE.MeshDepthMaterial {
  const material = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uJoints = joints;
    shader.vertexShader = `${SKIN_GLSL}\n${shader.vertexShader}`.replace('#include <begin_vertex>', `${MOVE_GLSL}\n vec3 transformed = (moved * vec4(position, 1.0)).xyz;`);
  };
  material.customProgramCacheKey = () => 'jpl-folk-shadow';
  return material;
}

/** Somebody, where they are and what goes through their head. */
export class Person {
  readonly at = new THREE.Vector3();
  heading = 0;
  act: Act = 'stand';
  holds: Thing | null = null;
  /** Shown at all: far or absent people cost nothing. */
  out = true;
  readonly now: Pose = blank();
  readonly next: Pose = blank();
  readonly whim: number;
  readonly size: number;
  readonly cast: ReturnType<typeof castOf>;
  /** Width and height of theirs, for the usual ones. */
  readonly build: readonly [wide: number, tall: number];
  /** Rad. Whoever wakes up straightens it. */
  bow: number;
  /** Who they are with, if anybody: looked for now and then. */
  mate: Person | null = null;
  /** Drawn at the last image; seconds lived since then. */
  fresh = false; debt = 0;
  /** On the way to the next stop. */
  private going = false;
  time: number;
  stride = 0;
  pace = 0;
  seat = 0;
  /** Turn of the face toward somebody, rad. */
  look = 0;
  /** An act that covers the others for a while. */
  private sudden: Act | null = null;
  private left = 0;
  private stop = 0;
  private wait: number;
  private greeted = -1e3;
  readonly push = new THREE.Vector2();
  blink = 1;
  lag = 0;
  private before = 0;

  constructor(readonly life: Life, readonly slot: number) {
    this.whim = (Math.sin(slot * 12.9898 + life.stops[0].at[0] * 7.1) * 43758.5453) % 1; if (this.whim < 0) this.whim += 1;
    this.time = this.whim * 60;
    this.size = (life.size ?? 1) * (0.94 + 0.12 * this.whim);
    const [first] = life.stops, { act } = first;
    this.cast = castOf(life.who, first.at[0], first.at[1], act === 'serve' || act === 'tell' || act === 'hark' || act === 'offer');
    const { wide = 1, tall = 1, bow = 0 } = this.cast.costume;
    this.build = [wide, tall]; this.bow = life.bow ?? bow;
    this.at.set(first.at[0], first.at[2] ?? 0, first.at[1]);
    this.wait = first.time ?? 0;
    this.arrive(first);
    if (life.stops.length > 1) this.wait *= this.whim;
    this.heading = this.goal(first) ?? (life.stops[1] ? Math.atan2(life.stops[1].at[0] - this.at.x, life.stops[1].at[1] - this.at.z) : 0);
    if (life.after) { const { at, heading } = life.after, gap = life.behind ?? 1.5; this.at.set(at.x - Math.sin(heading) * gap, at.y, at.z - Math.cos(heading) * gap); this.heading = heading; }
  }
  get frame() { return SPECIES[this.cast.kind].frame; }
  private goal({ face }: Stop): number | null { return face === undefined ? null : typeof face === 'number' ? face : Math.atan2(face[0] - this.at.x, face[1] - this.at.z); }
  private arrive({ act = 'stand', holds, seat = 0 }: Stop): void { this.act = act; if (holds !== undefined) this.holds = holds; this.seat = seat; }
  /** Does this at once, for so long. */
  suddenly(act: Act, time: number): void { this.sudden = act; this.left = time; }
  get doing(): Act { return this.sudden ?? this.act; }

  live(dt: number, height: (x: number, z: number, y: number) => number, passer: Passer | null): void {
    const { life, at, push } = this, stop = life.stops[this.stop];
    this.time += dt;
    if (this.sudden && (this.left -= dt) <= 0) this.sudden = null;
    let turnTo = this.goal(stop), speed = 0;
    if (life.after) speed = this.trail(life.after, life.behind ?? 1.5, dt);
    else if (!this.sudden) {
      const dx = stop.at[0] - at.x, dz = stop.at[1] - at.z, far = Math.hypot(dx, dz);
      if (far > 0.12) {
        // Somebody in the way: waits.
        const blocked = passer && Math.hypot(passer.at.x - at.x, passer.at.z - at.z) < 1.1 && (passer.at.x - at.x) * dx + (passer.at.z - at.z) * dz > 0;
        turnTo = Math.atan2(dx, dz);
        const facing = Math.cos(turnTo - this.heading);
        speed = blocked ? 0 : (life.pace ?? 0.85) * Math.max(0, facing) * Math.min(1, far / 0.35 + 0.3);
        this.act = stop.gait ?? life.gait ?? (this.holds && !ONE_HAND.has(this.holds) ? 'carry' : 'walk'); this.seat = 0; this.going = true;
        at.x += Math.sin(this.heading) * speed * dt; at.z += Math.cos(this.heading) * speed * dt;
      } else {
        if (this.going) { this.going = false; this.arrive(stop); this.wait = stop.time ?? 0; }
        if (life.stops.length > 1 && (this.wait -= dt) <= 0) this.stop = (this.stop + 1) % life.stops.length;
      }
    }
    this.pace += (Math.min(1, speed / 0.6) - this.pace) * Math.min(1, dt * 9);
    if (life.after) turnTo = null;
    this.stride = (this.stride + (speed * dt) / (Math.min(0.24, this.frame.hip[1] * 0.75) * this.size * 0.64)) % (Math.PI * 4);
    // Pushed aside, or out of the way of a bumper.
    if (push.lengthSq() > 1e-4) { at.x += push.x * dt; at.z += push.y * dt; push.multiplyScalar(Math.exp(-dt * 5)); }
    this.notice(passer);
    if (turnTo !== null) { const off = Math.atan2(Math.sin(turnTo - this.heading), Math.cos(turnTo - this.heading)); this.heading += Math.max(-dt * 4.5, Math.min(dt * 4.5, off * Math.min(1, dt * 8))); }
    if (life.after) at.y += (life.after.at.y - at.y) * Math.min(1, (speed * dt) / (life.behind ?? 1.5));
    else if (life.level && stop.at[2] !== undefined) { const left = Math.hypot(stop.at[0] - at.x, stop.at[1] - at.z), step = Math.max(0, speed) * dt; at.y += (stop.at[2] - at.y) * (left > 0.13 ? Math.min(1, step / left) : 1); }
    else if (stop.at[2] === undefined || speed > 0) at.y = height(at.x, at.z, at.y); else at.y = stop.at[2];
    // Leaves and hats follow late.
    this.lag += ((this.heading - this.before) / Math.max(dt, 1e-3) * 0.09 - this.lag) * Math.min(1, dt * 7);
    this.before = this.heading;
    const wink = (this.time * (0.27 + 0.1 * this.whim)) % 1;
    this.blink = this.doing === 'sleep' || this.life.shut ? 0.1 : wink < 0.035 ? 0.12 : 1;
  }
  /** Behind somebody, as a trailer: where they turned, one turns too. */
  private trail({ at: to, pace, life }: Person, gap: number, dt: number): number {
    const { at } = this, dx = to.x - at.x, dz = to.z - at.z, far = Math.hypot(dx, dz) || 1, go = far - gap;
    this.heading += Math.atan2(Math.sin(Math.atan2(dx, dz) - this.heading), Math.cos(Math.atan2(dx, dz) - this.heading)) * Math.min(1, dt * 9);
    at.x += (dx / far) * go; at.z += (dz / far) * go;
    this.act = this.life.gait ?? 'walk';
    return pace * (life.pace ?? 0.85);
  }
  private notice(passer: Passer | null): void {
    let want = 0;
    // Whoever talks has eyes for the one they talk to.
    const { mate } = this;
    if (mate && SOCIAL.has(this.doing)) want = Math.atan2(mate.at.x - this.at.x, mate.at.z - this.at.z) - this.heading;
    if (passer) {
      const dx = passer.at.x - this.at.x, dz = passer.at.z - this.at.z, far = Math.hypot(dx, dz), speed = Math.hypot(passer.velocity.x, passer.velocity.z);
      if (passer.driving && speed > 4) {
        // Where it passes nearest, and when.
        const t = Math.max(0, -(dx * passer.velocity.x + dz * passer.velocity.z) / (speed * speed)), nx = dx + passer.velocity.x * t, nz = dz + passer.velocity.z * t, near = Math.hypot(nx, nz);
        if (t < 0.9 && near < 2.1 && far < 22 && this.sudden !== 'startle') { const side = Math.sign(dx * passer.velocity.z - dz * passer.velocity.x) || 1; this.push.set((passer.velocity.z / speed) * -side, (passer.velocity.x / speed) * side).multiplyScalar(-9); this.suddenly('startle', 0.9); }
        else if (far < 14) want = Math.atan2(dx, dz) - this.heading;
      } else if (far < SIGHT) {
        want = Math.atan2(dx, dz) - this.heading;
        if (!passer.driving && far < 4.4 && this.time - this.greeted > 40 && this.act !== 'sleep' && !this.holds && !this.life.after && !this.seat && !SEDENTARY.has(this.act) && this.whim > 0.25) { this.greeted = this.time; this.suddenly('wave', 1.7); }
        if (!passer.driving && far < 0.62 && !this.seat && !this.life.fixed && this.act !== 'sleep') this.push.set(-dx, -dz).multiplyScalar(2.4 / Math.max(far, 0.05));
      }
    }
    want = Math.atan2(Math.sin(want), Math.cos(want));
    if (Math.abs(want) > 1.9) want = 0;
    this.look += (Math.max(-1.05, Math.min(1.05, want)) - this.look) * 0.09;
  }
}

/** Too busy, too well seated or too far away in their sleep to greet anybody. */
const SEDENTARY: ReadonlySet<Act> = new Set<Act>(['doze', 'tell', 'hark', 'chat', 'sip', 'haul', 'hop', 'run', 'offer', 'take', 'counter', 'haggle', 'scoff', 'bathe', 'sit', 'tend', 'till']);
const GONE = new THREE.Matrix4().makeScale(0, 0, 0).setPosition(0, -1e3, 0), foothold = new THREE.Vector3();
const trunk = new THREE.Matrix4(), head = new THREE.Matrix4(), base = new THREE.Matrix4(), hull = new THREE.Matrix4(), local = new THREE.Matrix4(), pivot = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), s0 = new THREE.Vector3(), h0 = new THREE.Vector3(), elbow = new THREE.Vector3(), hint = new THREE.Vector3(), way = new THREE.Vector3(), scale = new THREE.Vector3(), other = new THREE.Vector3(), sphere = new THREE.Sphere(new THREE.Vector3(), 1.3), frustum = new THREE.Frustum(), view = new THREE.Matrix4();

/** Of the drawings of a shape, the one that casts the shadows; m: beyond, nobody sees them. */
const CASTS = 3, SHADED = 80;
interface Drawing { mesh: THREE.Mesh<THREE.InstancedBufferGeometry>; slots: THREE.InstancedBufferAttribute }
const cast = function (this: THREE.Mesh) { this.geometry.drawRange.count = Infinity; }, hide = function (this: THREE.Mesh) { this.geometry.drawRange.count = 0; };
/** All the people of a place: one drawing for each kind, whatever their number. */
export class Crowd {
  readonly group = new THREE.Group();
  readonly people: Person[] = [];
  private readonly data = new Float32Array(WIDE * ROOM * 4);
  private readonly joints: THREE.IUniform<THREE.DataTexture>;
  private readonly material: THREE.MeshStandardMaterial;
  private readonly depth: THREE.MeshDepthMaterial;
  /** For each kind: drawn from close by, from away, and what casts the shadow of all of them. */
  private readonly meshes = new Map<Shape, Drawing[]>();
  private image = 0;
  /** Drawn at the last image, and their triangles. */
  readonly stats = { people: 0, triangles: 0 };

  constructor(mood: Mood, private readonly height: (x: number, z: number, y: number) => number) {
    this.joints = { value: this.table(32) };
    this.material = skin(mood, this.joints);
    this.depth = shadow(this.joints);
  }

  private table(rows: number): THREE.DataTexture { return new THREE.DataTexture(this.data.subarray(0, rows * WIDE * 4), WIDE, rows, THREE.RGBAFormat, THREE.FloatType); }
  add(life: Life): Person { if (this.people.length >= ROOM) throw new Error('Too many people'); const person = new Person(life, this.people.length); dyes(person.cast, this.data, (person.slot * WIDE + BONES * 3) * 4); person.at.y = life.after?.at.y ?? life.stops[0].at[2] ?? this.height(person.at.x, person.at.z, 1e4); this.people.push(person); return person; }
  remove(person: Person): void { person.out = false; }

  /** Everybody's shape before they are seen, a little per image: for a place that is reached without a loading screen. */
  async prepare(): Promise<void> {
    const wanted = new Set<Shape>();
    for (const { cast: { kind, costume }, holds, life: { stops } } of this.people) for (const one of [kind, holds, costume.hat, costume.pack, ...stops.map(({ holds: thing }) => thing)]) if (one) wanted.add(one);
    await carveAside(wanted);
    for (const key of wanted) await paced(() => this.drawings(key));
  }
  private drawings(key: Shape): Drawing[] {
    let entry = this.meshes.get(key);
    if (!entry) {
      const { from, lists } = carve(key), points = Object.entries(from.attributes).map(([name, a]) => [name, new THREE.BufferAttribute(a.array, a.itemSize, a.normalized)] as const);
      entry = lists.map((list, level) => {
        const geometry = new THREE.InstancedBufferGeometry();
        // (It starts at Infinity: a crowd that is ready but that nobody has moved yet would be drawn as many times as there is room.)
        geometry.instanceCount = 0;
        for (const [name, attribute] of points) geometry.setAttribute(name, attribute);
        geometry.setIndex(new THREE.BufferAttribute(list, 1));
        const slots = new THREE.InstancedBufferAttribute(new Float32Array(ROOM), 1).setUsage(THREE.DynamicDrawUsage), mesh = new THREE.Mesh(geometry, this.material);
        geometry.setAttribute('person', slots);
        mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.castShadow = level === CASTS;
        if (level === CASTS) { mesh.customDepthMaterial = this.depth; mesh.onBeforeShadow = cast; mesh.onBeforeRender = hide; }
        this.group.add(mesh);
        return { mesh, slots };
      });
      this.meshes.set(key, entry);
    }
    return entry;
  }
  private show(key: Shape, slot: number, away: number): void {
    const all = this.drawings(key), seen = away < PLAIN ? 0 : away < FAR ? 1 : 2;
    for (let level = seen; level <= CASTS; level += CASTS - seen) { if (level === CASTS && away > SHADED) break; const { mesh, slots } = all[level]; slots.setX(mesh.geometry.instanceCount++, slot); if (level < CASTS) this.stats.triangles += mesh.geometry.index!.count / 3; }
  }

  update(dt: number, camera: THREE.Camera, hour: number, passer: Passer | null): void {
    const { people, stats } = this;
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const all of this.meshes.values()) for (const { mesh } of all) mesh.geometry.instanceCount = 0;
    stats.people = stats.triangles = 0;
    this.image++;
    for (const person of people) {
      const { life: { hours, present }, at, cast: { kind, costume } } = person, away = Math.hypot(at.x - camera.position.x, at.y - camera.position.y, at.z - camera.position.z);
      const awake = person.out && (!present || present()) && (!hours || (hours[0] < hours[1] ? hour >= hours[0] && hour < hours[1] : hour >= hours[0] || hour < hours[1]));
      if (!awake || away > NEAR * 1.2) { person.fresh = false; continue; }
      const slot = person.slot;
      if ((this.image + slot * 7) % 45 === 0) this.meet(person);
      person.debt += dt;
      // Far away, one image in three is enough; whoever is out of the picture keeps going too.
      const rests = away > CALM && (this.image + slot) % 3 !== 0, since = person.debt;
      if (!rests) { person.debt = 0; person.live(Math.min(0.12, since), this.height, passer); }
      sphere.center.set(at.x, at.y + 0.6, at.z);
      // Out of sight but close: the shadow may still be seen.
      if (away > NEAR || (away > 9 && !frustum.intersectsSphere(sphere))) { person.fresh = false; continue; }
      if (passer && this.hides(person, camera, passer)) { person.fresh = false; continue; }
      if (!rests || !person.fresh) this.write(person, since);
      person.fresh = true;
      this.show(kind, slot, away);
      if (person.holds) this.show(person.holds, slot, away);
      if (costume.hat) this.show(costume.hat, slot, away);
      if (costume.pack) this.show(costume.pack, slot, away);
      stats.people++;
    }
    for (const all of this.meshes.values()) for (const { mesh, slots } of all) { mesh.visible = mesh.geometry.instanceCount > 0; if (!mesh.visible) continue; slots.clearUpdateRanges(); slots.addUpdateRange(0, mesh.geometry.instanceCount); slots.needsUpdate = true; }
    // Only the rows of those who are there go to the card, by 32.
    const rows = Math.max(32, Math.ceil(people.length / 32) * 32);
    if (this.joints.value.image.height < rows) { this.joints.value.dispose(); this.joints.value = this.table(rows); }
    this.joints.value.needsUpdate = true;
  }
  /** Between the eye and the one it follows, one steps aside; whoever is still in the way is not drawn: never a hat as wide as the street. */
  private hides(person: Person, { position: eye }: THREE.Camera, { at: to }: Passer): boolean {
    const { at } = person, wx = to.x - eye.x, wz = to.z - eye.z, long = wx * wx + wz * wz, dx = at.x - eye.x, dz = at.z - eye.z;
    if (long < 0.5 || long > 400 || eye.y > at.y + 2.6) return false;
    const t = (dx * wx + dz * wz) / long;
    if (t < -0.15 || t > 0.86) return false;
    const far = Math.sqrt(long), aside = (dx * wz - dz * wx) / far, near = Math.abs(aside);
    if (near < 1.35 && t > 0.05 && person.pace > 0.2) { const side = aside < 0 ? -1 : 1; person.push.set((wz / far) * side, (-wx / far) * side).multiplyScalar(1.1); }
    // Close to the eye the picture is narrow: half a metre there hides a house.
    return near < 0.42 + 0.3 * person.build[0] * person.size - 0.1 * t || dx * dx + dz * dz < 1.44;
  }
  /** Who is with somebody: the closest one in front of them, seated beside them, or whose hands they reach for. */
  private meet(person: Person): void {
    const { at, heading } = person; let best = COMPANY; person.mate = null;
    for (const one of this.people) {
      const dx = one.at.x - at.x, dz = one.at.z - at.z;
      if (one === person || Math.abs(dx) > COMPANY || Math.abs(dz) > COMPANY || Math.abs(one.at.y - at.y) > 1.2 || !one.out) continue;
      const far = Math.hypot(dx, dz), front = (dx * Math.sin(heading) + dz * Math.cos(heading)) / (far || 1), score = far * (1.35 - 0.35 * front);
      if (front > -0.35 && score < best) { best = score; person.mate = one; }
    }
  }

  private put(slot: number, bone: number, m: THREE.Matrix4): void {
    const { elements: v } = m, { data } = this, k = (slot * WIDE + bone * 3) * 4;
    for (let r = 0; r < 3; r++) { data[k + r * 4] = v[r]; data[k + r * 4 + 1] = v[r + 4]; data[k + r * 4 + 2] = v[r + 8]; data[k + r * 4 + 3] = v[r + 12]; }
  }
  /** A turn about a point of the resting shape, in the frame of `parent`. */
  private about(parent: THREE.Matrix4, [x, y, z]: V3, rx: number, ry: number, rz: number, to: THREE.Matrix4, sx = 1, sy = 1, sz = 1): THREE.Matrix4 {
    to.compose(way.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), scale.set(sx, sy, sz)).multiply(pivot.makeTranslation(-x, -y, -z));
    return to.premultiply(parent);
  }
  /** Two lengths between a joint and a point: where the middle one goes. Rest shape: straight down from `rest`. */
  private reach(slot: number, bones: readonly [number, number], from: THREE.Vector3, rest: V3, to: THREE.Vector3, a: number, b: number): void {
    way.subVectors(to, from);
    const far = Math.min(way.length(), (a + b) * 0.998), along = Math.max(-a, Math.min(a, (a * a - b * b + far * far) / (2 * Math.max(far, 1e-3)))), off = Math.sqrt(Math.max(0, a * a - along * along));
    way.normalize();
    hint.addScaledVector(way, -hint.dot(way)).normalize();
    elbow.copy(from).addScaledVector(way, along).addScaledVector(hint, off);
    const end = hint.copy(from).addScaledVector(way, far);
    for (const [k, start, next, down] of [[0, from, elbow, 0], [1, elbow, end, a]] as const) {
      q.setFromUnitVectors(DOWN, way.subVectors(next, start).normalize());
      local.compose(start, q, one).multiply(pivot.makeTranslation(-rest[0], -rest[1] + down, -rest[2]));
      this.put(slot, bones[k], local.premultiply(base));
    }
  }

  private write(person: Person, dt: number): void {
    const { slot, now, next, frame, whim, seat, size, build: [girth, height], cast: { kind, costume } } = person, { hip, shoulder, arm, neck, stiff } = frame, act = person.doing, walking = GOING.has(act), tall = size * height;
    pose(next, act, person.time, frame, person.stride, person.pace, whim, person.holds, person.mate ? Math.max(-1, Math.min(1, person.look * 1.4)) : 0);
    next.lean += person.bow; next.nod -= person.bow * 0.6;
    this.data[(slot * WIDE + BONES * 3) * 4 + 3] = person.holds === 'lantern' ? 1 : 0;
    ease(now, next, Math.min(1, dt * (walking ? 16 : act === 'startle' ? 20 : 10)));
    base.compose(person.at, q.setFromEuler(e.set(0, person.heading, 0)), scale.set(size * girth, tall, size * girth));
    const low = seat ? seat / tall - hip[1] + 0.02 : 0, wide = 1 / Math.sqrt(1 + now.stretch);
    // The belly turns about the hips and squeezes.
    hull.compose(way.set(0, hip[1] + now.up + low, 0), q.setFromEuler(e.set(now.lean + (stiff ? now.nod * 0.45 : 0), now.twist + person.look * (stiff ? 0.72 : 0.3) + (stiff ? now.turn * 0.6 : 0), now.tilt + (stiff ? now.roll * 0.5 : 0), 'YXZ')), scale.set(wide, 1 + now.stretch, wide)).multiply(pivot.makeTranslation(0, -hip[1], 0));
    trunk.copy(hull).premultiply(base);
    this.put(slot, BONE.body, trunk);
    this.about(trunk, [0, neck, 0], now.nod, now.turn + person.look * (stiff ? 0.2 : 0.65), now.roll, head);
    this.put(slot, BONE.head, head);
    const sway = 0.035 * Math.sin(person.time * 1.9 + whim * 9) + (walking ? 0.05 * Math.sin(person.stride * 2) * person.pace : 0);
    this.put(slot, BONE.lace, this.about(head, [0, neck, 0], -now.lean * 0.5 + sway, 0, Math.max(-0.35, Math.min(0.35, person.lag)) - now.tilt * 0.6, local));
    if (costume.hat) {
      const snug = SNUG[costume.hat], [y, r] = CROWNS[kind][snug ? 1 : 0], k = r / HAT_UNIT;
      // A hat keeps straighter than the head it is on, and slips a little.
      this.put(slot, BONE.hat, pivot.compose(way.set(0, y, 0), q.setFromEuler(e.set(snug ? 0 : -now.lean * 0.12 + sway * 0.4, snug ? 0 : whim * 3 - 1.5, snug ? 0 : 0.1 * (whim - 0.5) + person.lag * 0.25)), scale.set(k, snug ? k * 0.9 : 0.6 + 0.4 * k, k)).premultiply(head));
    }
    if (costume.pack) this.put(slot, BONE.pack, pivot.makeTranslation(0, shoulder[1] - 0.03, -frame.belly).premultiply(trunk));
    this.put(slot, BONE.eyes, this.about(head, [0, EYES[kind], 0], 0, 0, 0, local, 1, person.blink, 1));
    // Hands and feet have a place; what holds them follows.
    for (const side of [1, -1]) {
      const rest: V3 = [side * shoulder[0], shoulder[1], shoulder[2]], hand = side > 0 ? now.left : now.right;
      s0.set(...rest).applyMatrix4(hull);
      h0.set(hand[0], hand[1], hand[2]).applyMatrix4(hull);
      hint.set(side * (0.4 + now.elbows), -0.75, -0.55);
      this.reach(slot, side > 0 ? [BONE.armL, BONE.foreL] : [BONE.armR, BONE.foreR], s0, rest, h0, arm[0], arm[1]);
      const foot = side > 0 ? now.footL : now.footR, toe = side > 0 ? now.toeL : now.toeR, top: V3 = [side * hip[0], hip[1] + 0.05, 0], ankle = 0.07, long = top[1] - ankle;
      s0.set(...top).applyMatrix4(hull);
      h0.set(foot[0], foot[1] + ankle + low, foot[2]);
      way.subVectors(h0, s0); if (way.length() > long * 0.99) h0.copy(s0).addScaledVector(way, (long * 0.99) / way.length());
      foothold.copy(h0);
      hint.set(side * 0.25, 0, 1);
      this.reach(slot, side > 0 ? [BONE.thighL, BONE.shinL] : [BONE.thighR, BONE.shinR], s0, top, h0, long * 0.52, long * 0.48);
      local.compose(foothold, q.setFromEuler(e.set(toe, side * 0.16, 0, 'YXZ')), one).multiply(pivot.makeTranslation(-side * hip[0], -ankle, 0));
      local.premultiply(base);
      const bare = BARE.has(act);
      this.put(slot, side > 0 ? BONE.footL : BONE.footR, bare ? GONE : local);
      this.put(slot, side > 0 ? BONE.rootL : BONE.rootR, bare ? local : GONE);
    }
    const { holds } = person;
    if (holds === 'yoke') this.pole(person);
    else if (holds) {
      const one = ONE_HAND.has(holds) || holds === 'wrench', across = holds === 'broom' ? 0.36 + 0.75 * person.frame.belly : holds === 'hoe' ? 0.42 : 0;
      if (one) s0.set(...now.right); else if (holds === 'broom') s0.set(now.right[0] + 0.14 * Math.sin(across), now.right[1] - 0.14 * Math.cos(across), now.right[2] + 0.04); else s0.set((now.left[0] + now.right[0]) / 2, (now.left[1] + now.right[1]) / 2, (now.left[2] + now.right[2]) / 2);
      // What hangs from a hand hangs straight; what is held turns with it.
      const hangs = ONE_HAND.has(holds) && holds !== 'cup', swing = hangs ? -now.lean * (holds === 'parasol' ? 0.6 : 1) + (holds === 'cane' ? 0 : 0.12 * Math.sin(person.stride) * person.pace) : now.hold;
      // A broom is as long as it takes to touch the ground.
      this.put(slot, BONE.hold, local.compose(s0, q.setFromEuler(e.set(swing, 0, hangs ? -now.tilt : across)), scale.set(1, holds === 'cane' ? Math.max(0.3, (s0.y + now.up) / 0.4) : holds === 'broom' && act === 'sweep' ? Math.max(0.3, Math.min(1.1, (s0.y + now.up - 0.02 - 0.295 * Math.sin(swing) - (s0.z + 0.3) * Math.sin(now.lean)) / (0.61 * Math.cos(across) * Math.cos(swing)))) : 1, 1)).premultiply(trunk));
    }
  }
  /** A pole from the shoulder of somebody to the shoulder of who comes behind. */
  private pole({ slot, at, heading, frame, size, build: [, tall], now }: Person): void {
    const mate = this.people.find(({ life }) => life.after?.slot === slot);
    if (!mate) return;
    const top = (y: number, turn: number, out: number, to: THREE.Vector3, from: THREE.Vector3) => to.set(from.x - Math.cos(turn) * out, from.y + y, from.z + Math.sin(turn) * out);
    top((frame.shoulder[1] + 0.05 + now.up) * size * tall, heading, frame.shoulder[0] * size * 0.95, s0, at);
    top((mate.frame.shoulder[1] + 0.05 + mate.now.up) * mate.size * mate.build[1], mate.heading, mate.frame.shoulder[0] * mate.size * 0.95, other, mate.at);
    const long = way.subVectors(other, s0).length();
    this.put(slot, BONE.hold, local.compose(s0, q.setFromUnitVectors(AHEAD, way.normalize()), scale.set(1, 1, long / 1.5)));
  }

  dispose(): void { this.group.removeFromParent(); for (const all of this.meshes.values()) for (const { mesh } of all) mesh.geometry.dispose(); this.material.dispose(); this.depth.dispose(); this.joints.value.dispose(); }
}
const EYES: Record<Kind, number> = { mushroom: 0.76, onion: 0.55, beet: 0.54, pumpkin: 0.64, leek: 0.87, tomato: 0.47, garlic: 0.51, carrot: 0.88, aubergine: 0.82, potato: 0.68, pear: 0.43 };
