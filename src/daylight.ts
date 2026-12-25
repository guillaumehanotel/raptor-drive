import { render } from './benchmark';
import * as THREE from 'three';
import { SUN_HOUR } from './ground';
import { FAR_LIGHT } from './skyline';
import { cloudMask, createSky, EnvironmentMaker, SKY } from './sky';
import { SUN, sunDirection } from './sun';

/** Game hours per real second. The night is shorter than it should be: there is less to see. */
const PACE = { day: 0.7 / 60, night: 2.2 / 60 };
const GOLDEN = { at: 2, full: 6, none: 11, pace: 0.42 }; // degrees around sunrise and sunset, when time slows down
const DAY = { from: 5.3, to: 18.7, share: 0.8 }; // the sun is up, and this much of the playing time
const STEP = 0.1; // degrees the sun turns between two updates: shadows then hold still in between
const DISTANCE = 58; // m, where the shadow camera stands
const SHADOW_SIZE = 25; // m around the truck
const MOON = { color: new THREE.Color(0x9fb9ea), intensity: 1.5 };
const DEG = 180 / Math.PI;
const VEIL = new THREE.Color();

/** Night comes as often as it lasts on screen, not as often as on the clock. */
export function randomHour(): number {
  const length = DAY.to - DAY.from;
  if (Math.random() < DAY.share) return DAY.from + Math.random() * length;
  return (DAY.to + Math.random() * (24 - length)) % 24;
}

const COLORS = ['zenith', 'middle', 'haze', 'light', 'near', 'far', 'ember', 'belt', 'cloudNear', 'cloudFar'] as const;
type Mood = Record<(typeof COLORS)[number], THREE.Color> & {
  at: number; // elevation of the sun, degrees
  sun: number; // intensity
  bounce: number; // how bright the ground is, 1 = in the afternoon
};

/** Colors in the order of COLORS. What they paint is told in sky.ts. */
const mood = (at: number, sun: number, bounce: number, ...colors: number[]): Mood => ({
  at, sun, bounce, ...(Object.fromEntries(COLORS.map((name, i) => [name, new THREE.Color(colors[i] ?? 0)])) as Record<(typeof COLORS)[number], THREE.Color>),
});
const MOODS = [
  //             zenith    middle    haze      light     near      far       ember     belt      clouds: near, far
  mood(-14, 0, 0.1, 0x0b1430, 0x142046, 0x202b4a, 0xff7a3c, 0x2e3450, 0x1a2342, 0x1b274d, 0x16224a, 0x202a48, 0x1a2340),
  mood(-7, 0, 0.2, 0x15244f, 0x2f3d70, 0x574a70, 0xff6a34, 0xc25a38, 0x2b3560, 0x8f5568, 0x3e4274, 0x9c4a56, 0x3c3d68),
  mood(-1, 0, 0.5, 0x233f7a, 0x6a669c, 0xc07a74, 0xff6a30, 0xff6a24, 0x565c8c, 0xf2955a, 0xb3799c, 0xff5f3e, 0xd87792),
  mood(3, 1.8, 0.65, 0x2b5290, 0x8d8fb8, 0xe0a07e, 0xff9048, 0xff8c34, 0x8580a6, 0xf8b76c, 0xd49db0, 0xff9a5c, 0xeca2a6),
  mood(12, 2.7, 0.85, 0x2f66aa, 0x93b2d2, 0xedc190, 0xffc98a, 0xf8c27a, 0xd4bdb0, 0xe6cfac, 0xbac0ce, 0xffe4bc, 0xf2ded2),
  mood(30, 3.2, 1, 0x2f6fb8, 0x86b6e0, 0xe6cda6, 0xffe2b8, 0xe9cfa4, 0xe2ceae, 0xc2c9c8, 0xb8c7d0, 0xfff8ec, 0xf6f4f0),
  mood(75, 3.5, 1.15, 0x2a69b6, 0x7fb4e4, 0xe2d2b4, 0xfff0d6, 0xe2d2b4, 0xe2d2b4, 0xb9cbd4, 0xb9cbd4, 0xffffff, 0xffffff),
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
  private readonly now = mood(0, 0, 0);
  private elevation = 90; // of the sun, degrees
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
    this.light.castShadow = !!render.shadows;
    shadow.mapSize.setScalar(render.shadows || 2048);
    shadow.camera.left = shadow.camera.bottom = -SHADOW_SIZE;
    shadow.camera.right = shadow.camera.top = SHADOW_SIZE;
    shadow.camera.near = 1;
    shadow.camera.far = 130;
    shadow.normalBias = 0.03;
    const mask = cloudMask(renderer);
    scene.add(createSky(mask), this.light, this.light.target);
    this.environment = new EnvironmentMaker(renderer, mask);
    this.turn();
  }

  update(dt: number, around: THREE.Vector3): void {
    const { lerp, smoothstep } = THREE.MathUtils;
    const golden = 1 - smoothstep(Math.abs(this.elevation - GOLDEN.at), GOLDEN.full, GOLDEN.none);
    this.hour = (this.hour + dt * lerp(PACE.day, PACE.night, this.night) * lerp(1, GOLDEN.pace, golden)) % 24;
    SKY.uTime.value += dt;
    if (Math.abs(this.hour - this.drawnHour) * 15 > STEP) this.turn();

    // Move the shadow camera by whole shadow-map texels, otherwise shadow edges shimmer while driving.
    const texel = (2 * SHADOW_SIZE) / this.light.shadow.mapSize.x;
    const p = this.light.target.position.copy(around).applyQuaternion(this.inverse);
    p.x = Math.round(p.x / texel) * texel;
    p.y = Math.round(p.y / texel) * texel;
    p.applyQuaternion(this.rotation);
    this.light.position.copy(p).add(this.offset);
  }

  private gone = 0;
  private readonly air = { dark: 0, red: 0, sand: 0, ash: 0, eclipse: 0 };
  /** The weather takes light away and colours the haze. Redrawn only when it shows. */
  cover(air: { dark: number; red: number; sand: number; ash: number; eclipse: number }): void {
    const { air: now } = this;
    if (Math.abs(air.dark - now.dark) + Math.abs(air.red - now.red) + Math.abs(air.sand - now.sand) + Math.abs(air.ash - now.ash) + 2 * Math.abs(air.eclipse - now.eclipse) < 0.012) return;
    Object.assign(now, { dark: air.dark, red: air.red, sand: air.sand, ash: air.ash, eclipse: air.eclipse });
    this.turn();
  }
  private veil(): void {
    const { dark, red, sand, ash, eclipse } = this.air;
    this.gone = 0;
    if (dark + red + sand + ash + eclipse < 0.004) return;
    const { now } = this, day = 1 - this.night, gone = Math.min(0.97, Math.max(dark * 0.8, eclipse * 0.96, ash * 0.75, red * 0.7)), light = 1 - gone, tone = VEIL;
    now.sun *= 1 - Math.min(0.99, Math.max(dark, eclipse * 0.985, ash * 0.9, red * 0.85, sand * 0.55));
    this.gone = gone;
    now.bounce *= 1 - 0.8 * gone;
    for (const key of COLORS) if (key !== 'light') {
      now[key].multiplyScalar(light);
      const lum = now[key].r * 0.3 + now[key].g * 0.59 + now[key].b * 0.11;
      now[key].lerp(tone.setRGB(lum * 1.35, lum * 0.9, lum * 0.52), 0.6 * sand * day);
      now[key].lerp(tone.setRGB(lum * 0.85, lum * 0.85, lum * 0.9), Math.max(0.75 * ash, 0.7 * dark));
      now[key].lerp(tone.setRGB(lum * 1.9, lum * 0.34, lum * 0.16), 0.9 * red);
    }
    this.night = Math.max(this.night, eclipse * 0.85);
  }

  /** Hurries toward another hour, the shortest way around the clock. `share` of what is left, 1 = there. */
  hurry(hour: number, share: number): void {
    const left = ((((hour - this.hour) % 24) + 36) % 24) - 12;
    this.hour = (this.hour + left * share + 24) % 24;
    this.turn();
  }

  private turn(): void {
    this.drawnHour = this.hour;
    sunDirection(this.hour, SUN);
    const elevation = Math.asin(SUN.y) * DEG;
    this.elevation = elevation;
    const { now } = this;
    let k = 1;
    while (k < MOODS.length - 1 && MOODS[k].at < elevation) k++;
    const [a, b] = [MOODS[k - 1], MOODS[k]];
    const t = THREE.MathUtils.clamp((elevation - a.at) / (b.at - a.at), 0, 1);
    for (const key of COLORS) now[key].lerpColors(a[key], b[key], t);
    for (const key of ['sun', 'bounce'] as const) now[key] = THREE.MathUtils.lerp(a[key], b[key], t);
    this.night = THREE.MathUtils.smoothstep(-elevation, 0, 10);
    this.veil();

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
    SKY.uNear.value.copy(now.near);
    SKY.uFar.value.copy(now.far);
    SKY.uEmber.value.copy(now.ember);
    SKY.uBelt.value.copy(now.belt);
    SKY.uCloudNear.value.copy(now.cloudNear);
    SKY.uCloudFar.value.copy(now.cloudFar);
    SKY.uLow.value = THREE.MathUtils.smoothstep(elevation, -9, -1) * (1 - THREE.MathUtils.smoothstep(elevation, 5, 17));
    SKY.uGlow.value.copy(now.light).multiplyScalar(THREE.MathUtils.smoothstep(elevation, -8, 3));
    SKY.uNight.value = this.night;
    this.fog.color.copy(now.haze);
    this.scene.environmentIntensity = (1 + 1.3 * this.night) * (1 - 0.65 * this.gone); // shadows stay readable
    FAR_LIGHT.uFarSun.value.copy(this.light.color).multiplyScalar(this.light.intensity / Math.PI);
    FAR_LIGHT.uFarToward.value.copy(this.offset).normalize();
    FAR_LIGHT.uFarShade.value.copy(now.middle).lerp(now.haze, 0.5).multiplyScalar(this.scene.environmentIntensity);
    this.tint.setScalar(now.bounce).lerp(now.light, elevation > 0 ? 0.25 * now.bounce : 0);
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(1.15, 1.8, this.night); // the eye gets used to it

    // Reflections are redrawn less often, except at dusk and dawn when they change fast.
    const precision = elevation < -14 ? 8 : elevation < 12 ? 0.4 : 1.5;
    if (Math.abs(elevation - this.reflected) < precision) return;
    this.reflected = elevation;
    this.scene.environment = this.environment.draw(now.bounce);
  }
}
