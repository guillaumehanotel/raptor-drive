import { render } from './benchmark';
import { meteor, turbulence } from './atmosphere';
import * as THREE from 'three';
import { CLOUDS, makeClouds, moveClouds } from './clouds';
import { refreshGrade } from './grade';
import { AIR, SUN_HOUR } from './ground';
import { type Air, look, lookState, MOOD_COLORS, type Tint } from './look';
import { FAR_LIGHT } from './skyline';
import { cloudMask, createSky, EnvironmentMaker, HAZE, SAND_LOOK, SKY } from './sky';
import { SUN, sunDirection } from './sun';
import { groundColor } from './tones';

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

const COLORS = MOOD_COLORS;
type Mood = Record<(typeof COLORS)[number], THREE.Color> & {
  at: number; // elevation of the sun, degrees
  sun: number; // intensity
  bounce: number; // how bright the ground is, 1 = in the afternoon
};
const mood = (at: number, sun: number, bounce: number, colors?: Record<(typeof COLORS)[number], number>): Mood => ({
  at, sun, bounce, ...(Object.fromEntries(COLORS.map((name) => [name, new THREE.Color(colors?.[name] ?? 0)])) as Record<(typeof COLORS)[number], THREE.Color>),
});
/** What the bounce was everywhere, before each place gave its own. */
const SAND = new THREE.Color(0xb98450);
const scale = (color: THREE.Color, [r, g, b]: Tint) => color.setRGB(color.r * r, color.g * g, color.b * b);
const REDRAWN = 2; // s at least between two drawings of the reflections for a change of place
/** What the weather asks of the sky: clouds that pass, 0..1. */
export const ASKED = { clouds: 0 };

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
  private moods: Mood[] = [];
  private revision = -1; // of the look these moods were made from
  /** Share of each desert around the eye, and what they make of the air together. */
  private readonly shares: number[] = [];
  private readonly here: Air = { sky: [1, 1, 1], haze: [1, 1, 1], sun: [1, 1, 1], cirrus: 1, cumulus: 0, towers: 400, ranges: [0, 0] };
  private readonly sand = new THREE.Color().copy(SAND);
  private placed = true; // the look has something that depends on the place
  private moved = 0; // how much the place has changed since the reflections were drawn
  private waited = REDRAWN;
  private elevation = 90; // of the sun, degrees
  private drawnHour = Infinity;
  private reflected = Infinity; // elevation of the sun in the current reflections

  constructor(
    private readonly scene: THREE.Scene,
    private readonly fog: THREE.Fog,
    private readonly renderer: THREE.WebGLRenderer,
    startHour: number,
    /** m around the player that cast a shadow, m to the lamp: the labs show buildings, the desert a truck. */
    private readonly shade = { size: SHADOW_SIZE, distance: DISTANCE },
  ) {
    this.hour = startHour;
    const { shadow } = this.light;
    this.light.castShadow = !!render.shadows;
    shadow.mapSize.setScalar(render.shadows || 2048);
    shadow.camera.left = shadow.camera.bottom = -shade.size;
    shadow.camera.right = shadow.camera.top = shade.size;
    shadow.camera.near = 1;
    shadow.camera.far = 14 + 2 * shade.distance;
    shadow.normalBias = 0.03;
    const mask = cloudMask(renderer);
    scene.add(createSky(mask), this.light, this.light.target);
    this.environment = new EnvironmentMaker(renderer, mask);
    // Shared for the lifetime of the scene, including across world changes.
    SKY.uTurbulence.value = turbulence(renderer);
    if (render.clouds) makeClouds(renderer);
    this.turn();
  }

  update(dt: number, around: THREE.Vector3): void {
    const { lerp, smoothstep } = THREE.MathUtils;
    const golden = 1 - smoothstep(Math.abs(this.elevation - GOLDEN.at), GOLDEN.full, GOLDEN.none);
    this.hour = (this.hour + dt * lerp(PACE.day, PACE.night, this.night) * lerp(1, GOLDEN.pace, golden)) % 24;
    SKY.uTime.value += dt;
    if (SKY.uStarlight.value > 0) meteor(SKY.uTime.value, SKY.uStreak.value);
    else SKY.uStreak.value.w = 0;
    SKY.uScorch.value = render.mist ? AIR.uAir.value.z * Math.min(1, (this.shares[0] ?? 0) + 0.7 * (this.shares[4] ?? 0) + 0.45 * (this.shares[2] ?? 0)) : 0;
    this.waited += dt;
    // Clouds the weather asks for come on top of those of the place; under the moon they cast nothing.
    const cover = Math.min(0.85, look.sky.cumulus * this.here.cumulus + 0.5 * ASKED.clouds), lit = THREE.MathUtils.smoothstep(this.elevation, 0, 9);
    moveClouds(dt, around, SUN, cover, Math.min(0.95, look.sky.shade + 0.15 * ASKED.clouds) * lit, this.here.towers + 500 * ASKED.clouds);
    if (Math.abs(this.hour - this.drawnHour) * 15 > STEP || this.revision !== lookState.revision) this.turn();

    // Move the shadow camera by whole shadow-map texels, otherwise shadow edges shimmer while driving.
    const texel = (2 * this.shade.size) / this.light.shadow.mapSize.x;
    const p = this.light.target.position.copy(around).applyQuaternion(this.inverse);
    p.x = Math.round(p.x / texel) * texel;
    p.y = Math.round(p.y / texel) * texel;
    p.applyQuaternion(this.rotation);
    this.light.position.copy(p).add(this.offset);
  }

  /** The deserts around the eye, each for its share: the air and the bounce of the ground follow. */
  place(shares: ArrayLike<number>): void {
    let change = 0;
    for (let n = 0; n < shares.length; n++) change += Math.abs(shares[n] - (this.shares[n] ?? 0));
    if (change < 0.02) return;
    // (Kept even under a look that makes nothing of them: another one may be put on without moving.)
    for (let n = 0; n < shares.length; n++) this.shares[n] = shares[n];
    if (!this.placed) return;
    this.moved += change;
    this.settle();
    this.turn();
  }

  /** What the deserts around make of the air together. */
  private settle(): void {
    const { here, shares } = this, total = shares.reduce((sum, share) => sum + share, 0);
    for (const key of ['sky', 'haze', 'sun'] as const) here[key].fill(total ? 0 : 1);
    here.cirrus = total ? 0 : 1;
    here.cumulus = 0;
    here.towers = total ? 0 : 400;
    here.ranges.fill(0);
    for (let n = 0; n < shares.length && total; n++) {
      const air = look.airs[n], share = shares[n] / total;
      if (!air || !share) continue;
      for (const key of ['sky', 'haze', 'sun'] as const) for (let i = 0; i < 3; i++) here[key][i] += share * air[key][i];
      here.cirrus += share * air.cirrus;
      here.cumulus += share * air.cumulus;
      here.towers += share * air.towers;
      for (let i = 0; i < 2; i++) here.ranges[i] += share * air.ranges[i];
    }
    this.sand.copy(SAND);
    if (total && look.ambient.ground > 0) {
      const [r, g, b] = groundColor(0, 0, 0.25, 0.4, shares.map((share) => share / total));
      this.sand.lerp(new THREE.Color().setRGB(r, g, b), look.ambient.ground);
    }
  }

  private golden: { sun: number; sky: number } | null = null;
  /** Asked for by the Adventure only: near the horizon the sun gains, and the sky fills less, times so much each. Long shadows are then seen. */
  lowSun(golden: { sun: number; sky: number }): void { this.golden = golden; this.turn(); }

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
    const changed = this.revision !== lookState.revision;
    if (changed) {
      this.revision = lookState.revision;
      this.moods = look.moods.map(({ at, sun, bounce, ...colors }) => mood(at, sun, bounce, colors));
      this.placed = look.ambient.ground > 0 || look.sky.cumulus > 0 || look.sky.ranges > 0 || look.airs.some(({ sky, haze, sun, cirrus }) => cirrus !== 1 || [...sky, ...haze, ...sun].some((share) => share !== 1));
      this.settle();
      refreshGrade();
    }
    this.drawnHour = this.hour;
    sunDirection(this.hour, SUN);
    const elevation = Math.asin(SUN.y) * DEG;
    this.elevation = elevation;
    const { now, here, moods } = this;
    let k = 1;
    while (k < moods.length - 1 && moods[k].at < elevation) k++;
    const [a, b] = [moods[k - 1], moods[k]];
    const t = THREE.MathUtils.clamp((elevation - a.at) / (b.at - a.at), 0, 1);
    for (const key of COLORS) now[key].lerpColors(a[key], b[key], t);
    for (const key of ['sun', 'bounce'] as const) now[key] = THREE.MathUtils.lerp(a[key], b[key], t);
    // A cold blue hour before sunrise. The sunset keeps its long copper afterglow.
    if (this.hour < 12 && look.sky.dawn > 0) {
      const dawn = look.sky.dawn * THREE.MathUtils.smoothstep(elevation, -14, -5) * (1 - THREE.MathUtils.smoothstep(elevation, 2, 14));
      for (const key of ['middle', 'haze', 'near', 'ember', 'belt', 'cloudNear'] as const) {
        now[key].r *= 1 - 0.19 * dawn;
        now[key].g *= 1 + 0.19 * dawn;
        now[key].b *= 1 + 0.32 * dawn;
      }
    }
    if (this.placed) {
      for (const key of ['zenith', 'middle'] as const) scale(now[key], here.sky);
      for (const key of ['haze', 'near', 'far', 'ember', 'belt'] as const) scale(now[key], here.haze);
      scale(now.light, here.sun);
    }
    this.night = THREE.MathUtils.smoothstep(-elevation, 0, 10);
    const low = this.golden ? THREE.MathUtils.smoothstep(elevation, -0.5, 2.5) * (1 - THREE.MathUtils.smoothstep(elevation, 9, 24)) : 0;
    if (low) now.sun *= THREE.MathUtils.lerp(1, this.golden!.sun, low);
    this.veil();

    // One light for both: the full moon faces the sun, and neither shines while they change over.
    const moonlit = elevation < -1;
    this.offset.copy(SUN as THREE.Vector3).multiplyScalar(moonlit ? -this.shade.distance : this.shade.distance);
    this.rotation.setFromRotationMatrix(new THREE.Matrix4().lookAt(this.offset, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)));
    this.inverse.copy(this.rotation).invert();
    this.light.color.copy(moonlit ? MOON.color : now.light);
    if (moonlit) { const [r, g, b] = look.ambient.moon; this.light.color.setRGB(this.light.color.r * r, this.light.color.g * g, this.light.color.b * b); }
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
    SKY.uStarlight.value = render.nightSky ? (look.sky.stars ?? 0) * THREE.MathUtils.smoothstep(-elevation, 4, 13) * (1 - this.gone) : 0;
    SKY.uCirrus.value = look.sky.cirrus * here.cirrus;
    SKY.uRanges.value.set(here.ranges[0], here.ranges[1], render.ranges ? look.sky.ranges : 0, 0);
    SKY.uRangeStone.value.fromArray(look.sky.stone ?? [1, 1, 1]);
    // Heaps of cloud: their sunny side takes the light of the hour, their base the colour of the sky they hide.
    // (Only while the sun is up: by night its colour is still that of the last ember, and nothing lights them.)
    CLOUDS.uCloudLit.value.copy(now.cloudNear).lerp(now.light, 0.25 * Math.min(1, now.sun / 2)).multiplyScalar(1.06);
    CLOUDS.uCloudDark.value.copy(now.middle).lerp(now.zenith, 0.3).lerp(now.cloudFar, 0.3).multiplyScalar(0.7);
    this.fog.color.copy(now.haze);
    const { ambient, fog, grade } = look;
    this.scene.environmentIntensity = THREE.MathUtils.lerp(THREE.MathUtils.lerp(ambient.low, ambient.day, THREE.MathUtils.smoothstep(elevation, 0, 14)), ambient.night, this.night) * (1 - 0.65 * this.gone); // shadows stay readable
    if (low) this.scene.environmentIntensity *= THREE.MathUtils.lerp(1, this.golden!.sky, low);
    HAZE.uHazeLook.value.set(fog.clear, fog.dust, fog.reach, fog.blue);
    // Under a low moon, slopes drawn steeper than they are turn every ripple and pebble into a hard spot of light.
    SAND_LOOK.uSandRelief.value = THREE.MathUtils.lerp(look.sand.relief, 1, 0.75 * this.night);
    // Dust in the air: the ground of the place, lit as the ground is, a little of the sky in it.
    HAZE.uDust.value.copy(now.middle).multiplyScalar(0.35).add(VEIL.copy(this.sand).multiply(this.light.color).multiplyScalar(0.3 * this.light.intensity)).lerp(now.haze, 0.35);
    HAZE.uAerial.value.copy(now.middle).lerp(now.zenith, 0.25);
    FAR_LIGHT.uFarSun.value.copy(this.light.color).multiplyScalar(this.light.intensity / Math.PI);
    FAR_LIGHT.uFarToward.value.copy(this.offset).normalize();
    FAR_LIGHT.uFarShade.value.copy(now.middle).lerp(now.haze, 0.5).multiplyScalar(this.scene.environmentIntensity);
    FAR_LIGHT.uDuskFill.value.copy(FAR_LIGHT.uFarShade.value).multiplyScalar(1 - THREE.MathUtils.smoothstep(elevation, 0, 14));
    this.tint.setScalar(now.bounce).lerp(now.light, elevation > 0 ? 0.25 * now.bounce : 0);
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(grade.exposure, grade.night, this.night); // the eye gets used to it

    // Reflections are redrawn less often, except at dusk and dawn when they change fast, and when the place has changed.
    const precision = elevation < -14 ? 8 : elevation < 12 ? 0.4 : 1.5;
    if (Math.abs(elevation - this.reflected) < precision && !changed && !(this.moved > 0.12 && this.waited > REDRAWN)) return;
    this.reflected = elevation;
    this.moved = this.waited = 0;
    const late = ambient.dusk ? THREE.MathUtils.smoothstep(elevation, 2, 14) : 1, tint = ambient.tint.map((v, k) => THREE.MathUtils.lerp(ambient.dusk?.[k] ?? v, v, late)) as Tint;
    this.scene.environment = this.environment.draw(now.bounce, tint, this.sand);
  }
}
