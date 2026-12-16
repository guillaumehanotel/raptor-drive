import * as THREE from 'three';
import { SUN_HOUR } from './ground';
import { createSky, EnvironmentMaker, SKY } from './sky';
import { SUN, sunDirection } from './sun';

/** Game hours per real second. The night is shorter than it should be: there is less to see. */
const PACE = { day: 0.7 / 60, night: 2.2 / 60 };
const DAY = { from: 5.3, to: 18.7, share: 0.8 }; // the sun is up, and this much of the playing time
const STEP = 0.1; // degrees the sun turns between two updates: shadows then hold still in between
const DISTANCE = 58; // m, where the shadow camera stands
const SHADOW_SIZE = 25; // m around the truck
const MOON = { color: new THREE.Color(0x9fb9ea), intensity: 1.5 };
const DEG = 180 / Math.PI;

/** Night comes as often as it lasts on screen, not as often as on the clock. */
export function randomHour(): number {
  const length = DAY.to - DAY.from;
  if (Math.random() < DAY.share) return DAY.from + Math.random() * length;
  return (DAY.to + Math.random() * (24 - length)) % 24;
}

interface Mood {
  at: number; // elevation of the sun, degrees
  zenith: THREE.Color;
  middle: THREE.Color;
  haze: THREE.Color;
  light: THREE.Color;
  sun: number; // intensity
  bounce: number; // how bright the ground is, 1 = in the afternoon
}

const mood = (at: number, zenith: number, middle: number, haze: number, light: number, sun: number, bounce: number): Mood => ({
  at, zenith: new THREE.Color(zenith), middle: new THREE.Color(middle), haze: new THREE.Color(haze), light: new THREE.Color(light), sun, bounce,
});
const MOODS = [
  mood(-14, 0x0b1430, 0x18254c, 0x24304f, 0xff7a3c, 0, 0.1),
  mood(-7, 0x1a2b5c, 0x3c4678, 0x73597a, 0xff7a3c, 0, 0.2),
  mood(-1, 0x274479, 0x7d6c92, 0xdc8560, 0xff7a3c, 0, 0.5),
  mood(3, 0x2f5590, 0xa897a6, 0xf0a36c, 0xff9a52, 1.8, 0.65),
  mood(12, 0x2f66aa, 0x9db4cc, 0xedc190, 0xffc98a, 2.7, 0.85),
  mood(30, 0x2f6fb8, 0x8fbbe0, 0xe6cda6, 0xffe2b8, 3.2, 1),
  mood(75, 0x2a69b6, 0x86b8e4, 0xe2d2b4, 0xfff0d6, 3.5, 1.15),
];

/** Time goes by: the sun and the moon turn, and everything they light follows. */
export class Daylight {
  hour: number;
  /** 0 = broad daylight, 1 = deep night. */
  night = 0;
  /** Light received by things which are not lit by the scene, such as flying sand. */
  readonly tint = new THREE.Color();
  private readonly light = new THREE.DirectionalLight();
  private readonly environment: EnvironmentMaker;
  private readonly offset = new THREE.Vector3();
  private readonly rotation = new THREE.Quaternion();
  private readonly inverse = new THREE.Quaternion();
  private readonly now = mood(0, 0, 0, 0, 0, 0, 0);
  private drawnHour = Infinity;
  private reflected = Infinity; // elevation of the sun in the current reflections

  constructor(
    private readonly scene: THREE.Scene,
    private readonly fog: THREE.Fog,
    private readonly renderer: THREE.WebGLRenderer,
    startHour: number,
  ) {
    this.hour = startHour;
    const { shadow } = this.light;
    this.light.castShadow = true;
    shadow.mapSize.set(2048, 2048);
    shadow.camera.left = shadow.camera.bottom = -SHADOW_SIZE;
    shadow.camera.right = shadow.camera.top = SHADOW_SIZE;
    shadow.camera.near = 1;
    shadow.camera.far = 130;
    shadow.normalBias = 0.03;
    scene.add(createSky(), this.light, this.light.target);
    this.environment = new EnvironmentMaker(renderer);
    this.turn();
  }

  update(dt: number, around: THREE.Vector3): void {
    this.hour = (this.hour + dt * THREE.MathUtils.lerp(PACE.day, PACE.night, this.night)) % 24;
    if (Math.abs(this.hour - this.drawnHour) * 15 > STEP) this.turn();

    // Move the shadow camera by whole shadow-map texels, otherwise shadow edges shimmer while driving.
    const texel = (2 * SHADOW_SIZE) / this.light.shadow.mapSize.x;
    const p = this.light.target.position.copy(around).applyQuaternion(this.inverse);
    p.x = Math.round(p.x / texel) * texel;
    p.y = Math.round(p.y / texel) * texel;
    p.applyQuaternion(this.rotation);
    this.light.position.copy(p).add(this.offset);
  }

  private turn(): void {
    this.drawnHour = this.hour;
    sunDirection(this.hour, SUN);
    const elevation = Math.asin(SUN.y) * DEG;
    const { now } = this;
    let k = 1;
    while (k < MOODS.length - 1 && MOODS[k].at < elevation) k++;
    const [a, b] = [MOODS[k - 1], MOODS[k]];
    const t = THREE.MathUtils.clamp((elevation - a.at) / (b.at - a.at), 0, 1);
    for (const key of ['zenith', 'middle', 'haze', 'light'] as const) now[key].lerpColors(a[key], b[key], t);
    for (const key of ['sun', 'bounce'] as const) now[key] = THREE.MathUtils.lerp(a[key], b[key], t);
    this.night = THREE.MathUtils.smoothstep(-elevation, 0, 10);

    // One light for both: the full moon faces the sun, and neither shines while they change over.
    const moonlit = elevation < -1;
    this.offset.copy(SUN as THREE.Vector3).multiplyScalar(moonlit ? -DISTANCE : DISTANCE);
    this.rotation.setFromRotationMatrix(new THREE.Matrix4().lookAt(this.offset, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)));
    this.inverse.copy(this.rotation).invert();
    this.light.color.copy(moonlit ? MOON.color : now.light);
    this.light.intensity = moonlit ? MOON.intensity * THREE.MathUtils.smoothstep(-elevation, 5, 14) : now.sun;
    SUN_HOUR.value = moonlit ? 12 : this.hour; // the relief casts no shadow under the moon

    SKY.uSun.value.copy(SUN as THREE.Vector3);
    SKY.uZenith.value.copy(now.zenith);
    SKY.uMiddle.value.copy(now.middle);
    SKY.uHaze.value.copy(now.haze);
    SKY.uGlow.value.copy(now.light).multiplyScalar(THREE.MathUtils.smoothstep(elevation, -8, 3));
    SKY.uNight.value = this.night;
    this.fog.color.copy(now.haze);
    this.scene.environmentIntensity = 1 + 1.3 * this.night; // shadows stay readable
    this.tint.setScalar(now.bounce).lerp(now.light, elevation > 0 ? 0.25 * now.bounce : 0);
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(1.15, 1.8, this.night); // the eye gets used to it

    // Reflections are redrawn less often, except at dusk and dawn when they change fast.
    const precision = elevation < -14 ? 8 : elevation < 12 ? 0.4 : 1.5;
    if (Math.abs(elevation - this.reflected) < precision) return;
    this.reflected = elevation;
    this.scene.environment = this.environment.draw(now.bounce);
  }
}
