import * as THREE from 'three';
import { playRain } from '../audio/rain';
import { AIR, PUDDLE, puddle } from '../ground';
import { SKY } from '../sky';
import { clamp, smooth } from './climate';
import type { Field } from './field';

const SIZE = new THREE.Vector3(30, 17, 30); // m, the box of rain which goes with the eye
const AHEAD = 8; // m, its middle in front of the eye: nobody sees what falls behind
const PACES = [7.6, 9.2, 11.4]; // m/s, small drops are late
const EXPOSURE = 0.021; // s that a drop leaves on the picture
const LONGEST = 1.05; // m
const DROPS = matchMedia('(pointer: coarse)').matches ? 600 : 1500;
const IMPACTS = 46;
const TUNNEL = { x: 11, z: 61 }; // m, half of the gallery of sites.ts

const wrap = (x: number, size: number) => ((x % size) + size) % size;

/**
 * Drops that belong to the world: they fall at their own speed while the eye goes through them, which stretches and tilts
 * them by itself. One draw, computed by the graphics card.
 */
export class Rain {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  private readonly fallen = [0, 0, 0];
  private readonly blown = new THREE.Vector2();
  private readonly before = new THREE.Vector3();
  private readonly speed = new THREE.Vector3();
  private readonly look = new THREE.Vector3();
  private readonly turn = new THREE.Matrix4();
  private readonly impacts = Array.from({ length: IMPACTS }, () => ({ x: 0, y: 0, z: 0, at: -9, life: 0.2 }));
  private sheltered = 0;
  /** What reaches the vehicle, 0..1. */
  felt = 0;
  private covered = false;
  private asked = 0;
  private splashed = 0;
  private inPuddle = false;

  constructor(scene: THREE.Scene, light: THREE.Color) {
    const geometry = new THREE.InstancedBufferGeometry(), seeds = new Float32Array(DROPS * 4);
    for (let k = 0; k < seeds.length; k++) seeds[k] = Math.random();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    geometry.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    geometry.instanceCount = DROPS;
    this.mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      uniforms: {
        uHaze: SKY.uHaze, uLight: { value: light },
        uEye: { value: new THREE.Vector3() }, uDown: { value: new THREE.Vector3() }, uDrift: { value: new THREE.Vector2() }, uMiddle: { value: new THREE.Vector3() },
        uMotion: { value: new THREE.Vector3() }, uPixel: { value: 0.001 }, uRain: { value: 0 },
        uTruckTurn: { value: new THREE.Matrix3() }, uTruckAt: { value: new THREE.Vector3() }, uTruckMin: { value: new THREE.Vector3() }, uTruckMax: { value: new THREE.Vector3() },
        uLampAt: { value: new THREE.Vector3() }, uLampTo: { value: new THREE.Vector3(0, 0, 1) }, uLamp: { value: 0 },
      },
      vertexShader: VERTEX, fragmentShader: FRAGMENT,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 21;
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  update(field: Field, dt: number, camera: THREE.Camera): void {
    const { weather, eye, truck, vehicle, walker, terrain, sound } = field, { rain, wet } = weather;
    this.shelter(field, dt);
    AIR.uRain.value = rain;
    const open = 1 - this.sheltered, falling = rain > 0.03 && open > 0.02;
    this.mesh.visible = falling;
    this.felt = rain * open;
    // The eye may jump from one place to another: that is no speed.
    this.speed.subVectors(eye, this.before).divideScalar(Math.max(dt, 1e-3));
    if (this.speed.length() > 190) this.speed.set(0, 0, 0);
    this.before.copy(eye);
    const surface = terrain.surface(truck.x, truck.z), contact = walker || vehicle.airborne || vehicle.pod ? 0 : 1;
    const car = walker ? 'verona' : vehicle.car; // no roof over a hat
    if (rain > 0.02 || wet > 0.1) playRain(sound, car, { rain, wet, sheltered: this.sheltered, speed: truck.speed, contact, asphalt: surface.asphalt, inside: sound.inside });
    if (falling) {
      this.fall(field, dt, camera, rain * open);
      this.splatter(field, camera, rain * open);
    }
    if (wet > 0.2 && contact && !this.covered) this.roll(field, dt, wet, surface.asphalt);
  }

  /** Nothing falls in a tunnel. Asked twice a second: it never comes by surprise. */
  private shelter(field: Field, dt: number): void {
    if ((this.asked -= dt) < 0) {
      this.asked = 0.4;
      const { x, z } = field.truck;
      this.covered = field.weather.rain + field.weather.wet > 0.02 && field.land.sites(x, z, 90, (s) => s.kind === 'tunnel').some((s) => {
        const c = Math.cos(s.yaw), n = Math.sin(s.yaw), dx = x - s.x, dz = z - s.z;
        return Math.abs(c * dx - n * dz) < TUNNEL.x && Math.abs(n * dx + c * dz) < TUNNEL.z;
      });
    }
    this.sheltered += ((this.covered ? 1 : 0) - this.sheltered) * (1 - Math.exp(-dt * 7));
  }

  private fall(field: Field, dt: number, camera: THREE.Camera, strength: number): void {
    const { eye, truck, vehicle, walker, weather } = field, { uniforms } = this.mesh.material, wx = weather.direction.x * 1.9 * weather.gust, wz = weather.direction.y * 1.9 * weather.gust;
    this.blown.set(wrap(this.blown.x + wx * dt, SIZE.x), wrap(this.blown.y + wz * dt, SIZE.z));
    camera.getWorldDirection(this.look).setY(0).normalize().multiplyScalar(AHEAD);
    for (let k = 0; k < 3; k++) {
      this.fallen[k] = wrap(this.fallen[k] - PACES[k] * dt, SIZE.y);
      uniforms.uDown.value.setComponent(k, wrap(this.fallen[k] - eye.y + SIZE.y / 2, SIZE.y));
    }
    uniforms.uEye.value.copy(eye);
    uniforms.uMiddle.value.copy(this.look);
    uniforms.uDrift.value.set(wrap(this.blown.x - eye.x - this.look.x + SIZE.x / 2, SIZE.x), wrap(this.blown.y - eye.z - this.look.z + SIZE.z / 2, SIZE.z));
    uniforms.uMotion.value.set(wx - this.speed.x, -this.speed.y, wz - this.speed.z);
    const lens = camera as THREE.PerspectiveCamera;
    uniforms.uPixel.value = (2 * Math.tan(THREE.MathUtils.degToRad(lens.fov / 2))) / Math.max(400, innerHeight);
    uniforms.uRain.value = 0.55 + 0.45 * strength;
    this.mesh.geometry.instanceCount = Math.round(DROPS * Math.min(1, strength) ** 0.75);
    // The body of the vehicle keeps the drops out.
    const { min, max } = field.extent;
    uniforms.uTruckTurn.value.setFromMatrix4(this.turn.makeRotationFromQuaternion(truck.turn).invert());
    uniforms.uTruckAt.value.set(truck.x - eye.x, truck.y - eye.y, truck.z - eye.z);
    uniforms.uTruckMin.value.copy(min); uniforms.uTruckMax.value.copy(max);
    const s = Math.sin(truck.heading), c = Math.cos(truck.heading);
    uniforms.uLampAt.value.set(truck.x + s * max.z - eye.x, truck.y + 0.4 - eye.y, truck.z + c * max.z - eye.z);
    uniforms.uLampTo.value.set(s, -0.05, c).normalize();
    uniforms.uLamp.value = walker || vehicle.pod ? 0 : smooth(0.25, 0.7, Math.max(field.night, weather.gloom)) * (0.35 + 0.65 * field.night);
  }

  /** Small crowns on the ground, each one somewhere else as soon as it is over. */
  private splatter(field: Field, camera: THREE.Camera, strength: number): void {
    const { eye, time, puffs, terrain } = field, shown = Math.round(IMPACTS * Math.min(1, strength));
    camera.getWorldDirection(this.look).setY(0).normalize();
    for (let k = 0; k < shown; k++) {
      const one = this.impacts[k];
      if (time - one.at > one.life || time < one.at) {
        const away = 2.5 + 15 * Math.random(), side = (Math.random() - 0.5) * 1.5 * away;
        one.x = eye.x + this.look.x * away - this.look.z * side + this.speed.x * 0.12;
        one.z = eye.z + this.look.z * away + this.look.x * side + this.speed.z * 0.12;
        one.y = terrain.height(one.x, one.z);
        one.at = time;
        one.life = 0.14 + 0.14 * Math.random();
        continue;
      }
      const u = (time - one.at) / one.life;
      puffs.add(one.x, one.y + 0.05 + 0.06 * u, one.z, { look: 'dust', size: 0.035 + 0.1 * u, spin: k, color: [0.7, 0.75, 0.8], alpha: 0.6 * (1 - u) });
    }
  }

  /** The wheels on wet ground: less grip, and water where the shader keeps its puddles. */
  private roll(field: Field, dt: number, wet: number, asphalt: number): void {
    const { truck, terrain, sound } = field;
    const deep = wet > 0.35 && puddle(truck.x, truck.z) > PUDDLE && field.steep(truck.x, truck.z, 2) < 0.06;
    terrain.slicks.push({ x: truck.x, z: truck.z, radius: 8, strength: (deep ? 0.42 : 0.2 + 0.06 * asphalt) * wet });
    this.splashed -= dt;
    if (deep && truck.speed > 4) {
      field.splash();
      if (!this.inPuddle && this.splashed < 0) {
        this.splashed = 0.5;
        sound.play(`puddle-${1 + Math.floor(Math.random() * 3)}` as 'puddle-1', null, 0.75 * clamp(truck.speed / 14), 1, 0.85 + 0.3 * Math.random());
      }
    }
    this.inPuddle = deep;
  }

  clear(): void {
    this.mesh.visible = this.covered = false;
    this.sheltered = this.asked = this.felt = 0;
    AIR.uRain.value = 0;
  }
}

const glsl = (n: number) => n.toFixed(4);
const VERTEX = `
  attribute vec4 seed; // its place in the box, and what sets it apart
  uniform vec3 uEye, uDown, uMiddle, uMotion, uTruckAt, uTruckMin, uTruckMax, uLampAt, uLampTo;
  uniform vec2 uDrift;
  uniform mat3 uTruckTurn;
  uniform float uPixel, uRain, uLamp;
  varying vec2 vCard;
  varying float vAlpha, vLit;
  void main() {
    const vec3 size = vec3(${glsl(SIZE.x)}, ${glsl(SIZE.y)}, ${glsl(SIZE.z)});
    float down = uDown.z, pace = ${glsl(PACES[2])};
    if (seed.w < 0.34) { down = uDown.x; pace = ${glsl(PACES[0])}; }
    else if (seed.w < 0.72) { down = uDown.y; pace = ${glsl(PACES[1])}; }
    vec3 at = mod(seed.xyz * size + vec3(uDrift.x, down, uDrift.y), size) - 0.5 * size;
    float edge = max(abs(at.x) / (0.5 * size.x), max(abs(at.z) / (0.5 * size.z), abs(at.y) / (0.5 * size.y)));
    at += uMiddle;
    float away = length(at), own = fract(seed.w * 91.7);
    vec3 streak = (uMotion - vec3(0.0, pace, 0.0)) * ${glsl(EXPOSURE)};
    streak *= min(1.0, ${glsl(LONGEST)} / length(streak));
    float real = 0.0032 + 0.0034 * own, wide = max(real, 0.75 * uPixel * away);
    vAlpha = uRain * (0.36 + 0.42 * fract(seed.w * 37.3) + 0.3 * step(0.93, own)) * min(1.0, 0.35 + real / wide) * smoothstep(1.0, 0.72, edge) * smoothstep(0.5, 1.5, away);
    // Neither inside the vehicle nor in the pictures of the mirrors.
    vec3 local = uTruckTurn * (at - uTruckAt);
    if (all(greaterThan(local, uTruckMin)) && all(lessThan(local, uTruckMax)) || distance(cameraPosition, uEye) > 1.0) vAlpha = 0.0;
    vec3 beam = at - uLampAt;
    float far = length(beam);
    vLit = uLamp * smoothstep(0.86, 0.97, dot(beam / max(far, 0.1), uLampTo)) / (1.0 + 0.012 * far * far);
    vCard = position.xy;
    vec3 across = normalize(cross(streak, at) + vec3(1e-6));
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (at + 0.5 * streak * position.y + across * wide * position.x), 1.0);
    if (vAlpha <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }`;
const FRAGMENT = `
  uniform vec3 uHaze, uLight;
  varying vec2 vCard;
  varying float vAlpha, vLit;
  void main() {
    float alpha = clamp(vAlpha * (1.0 + 2.0 * vLit), 0.0, 0.85) * (1.0 - vCard.x * vCard.x) * (1.0 - vCard.y * vCard.y);
    vec3 color = mix(uHaze, uLight * vec3(0.62, 0.72, 0.82), 0.6) + vLit * vec3(1.5, 1.4, 1.2);
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * alpha, alpha);
  }`;
