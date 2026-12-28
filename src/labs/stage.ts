import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { Head } from '../head';
import { GameAudio } from '../audio';
import { Ears } from '../audio/ears';
import { WorldAudio } from '../audio/world';
import { FollowCamera } from '../camera';
import { bakeDirtMap, Dirt } from '../dirt';
import { Daylight } from '../daylight';
import { Flames } from '../flames';
import type { Gilbert } from '../gilbert';
import { installGrade } from '../grade';
import { dustColor, shadeTruck } from '../ground';
import { Controls, type Command } from '../input';
import { fetchModel, loadModel, parseModel } from '../loading';
import { WeaponModel } from '../player/combat/weapon-model';
import { Figure } from '../player/figure';
import { Hero } from '../player/player';
import type { Props } from '../props';
import { dressForStory } from '../player/attire';
import { Detail } from '../lighten';
import { Rider } from '../rider';
import { Spray } from '../spray';
import type { Terrain } from '../terrain';
import type { Tracks } from '../tracks';
import { GRAVITY, Vehicle, type Car } from '../vehicle';
import { advanceWind } from '../wind';
import type { Zombies } from '../zombies';
import { Actions } from './actions';
import type { Arena, Part } from './contract';
import { LabGround, type Land } from './ground';
import { SUN } from '../sun';
import { Dashboard, EYE } from './dashboard';
import { Orbit } from './orbit';

export interface StageOptions {
  land: Land;
  /** Another way to draw that land and to stand on it: a whole country does not come in one go. */
  ground?(scene: THREE.Scene, world: RAPIER.World): LabGround;
  /** m, what the camera sees, from there to there. */
  lens?: [near: number, far: number];
  hour?: number;
  car?: Car;
  /** Where Pete, or his vehicle, appears. */
  start?: { x: number; z: number; heading?: number };
  /** On foot next to the vehicle, at the wheel, or seen from above. */
  mode?: Mode;
  /** The revolver in his hand: only the labs that need it. */
  armed?: boolean;
  /** What that revolver may aim at (src/adventure/foes/quarry.ts). Nobody without it. */
  foes?: Zombies;
  /** m around the player that cast shadows. 25 in the game, 70 here: buildings. */
  shade?: number;
  /** The hour goes by. Off by default: a comparison needs the same light. */
  clock?: boolean;
}
export type Mode = 'walk' | 'drive' | 'orbit';

const MAX_LATE = 0.1; // s
export const FIXED_DT = 1 / 60;

/** The game without its desert: the same light, vehicle, Pete, camera and controls, on a land given as a function. */
export class Stage implements Arena {
  readonly focus = new THREE.Vector3();
  readonly orbit: Orbit;
  readonly actions: Actions;
  mode: Mode = 'walk';
  /** Rate of the hour: 0 = stopped. */
  clock = 0;
  /** 0..1: the headlights, whatever the hour, for whoever is under a rock. Null: as the day wants. */
  beams: number | null = null;
  private beam?: THREE.SpotLight;
  private readonly spread = { full: 0, shown: 0 };
  /** Of whoever looks from the driver's seat: still, here. */
  private readonly head = new Head();
  private dashboard: Dashboard | null = null;
  /** Images per second and time spent in them, for who measures. */
  readonly pace = { ms: 0, fps: 60 };
  private readonly parts = new Set<Part>();
  private readonly dust = new THREE.Color();
  private readonly line = document.getElementById('lab-say')!;
  private readonly dial = document.getElementById('lab-speed')!;
  private readonly detail: Detail;
  private silence = 0;
  private late = 0;
  private last = 0;
  /** Stands still: a dialog covers it. */
  paused = false;

  private constructor(
    readonly scene: THREE.Scene, readonly fog: THREE.Fog, readonly camera: THREE.PerspectiveCamera, readonly world: RAPIER.World,
    /** The air of the lab. `wet`: what the ground keeps of the rain. */
    readonly wind: { wind: number; gust: number; direction: THREE.Vector2; wet: number },
    readonly renderer: THREE.WebGLRenderer, readonly ground: LabGround, readonly daylight: Daylight, readonly controls: Controls, readonly spray: Spray,
    readonly sound: WorldAudio, readonly audio: GameAudio, readonly ears: Ears, readonly follow: FollowCamera, readonly vehicle: Vehicle, readonly hero: Hero, private readonly flames: Flames | null,
  ) {
    this.detail = new Detail(vehicle.body);
    vehicle.body.traverse((o) => { if (o instanceof THREE.SpotLight) this.beam = o; });
    this.orbit = new Orbit(this.camera, renderer.domElement, (x, z) => ground.height(x, z));
    this.actions = new Actions(controls);
  }

  static async open(options: StageOptions): Promise<Stage> {
    await RAPIER.init();
    const canvas = document.querySelector<HTMLCanvasElement>('#scene')!, renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: new URLSearchParams(location.search).has('shots') });
    renderer.setPixelRatio(Math.min(1.5, devicePixelRatio));
    renderer.setSize(innerWidth, innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    installGrade(renderer);
    const scene = new THREE.Scene(), fog = new THREE.Fog(0, 80, 600), size = options.shade ?? 70;
    scene.fog = fog;
    const daylight = new Daylight(scene, fog, renderer, options.hour ?? 16, { size, distance: size * 2.3 }), world = new RAPIER.World({ x: 0, y: -GRAVITY, z: 0 });
    const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, ...(options.lens ?? [0.2, 4000]));
    const ground = options.ground?.(scene, world) ?? new LabGround(scene, world, options.land), terrain = ground as unknown as Terrain, spray = new Spray(scene, fog);
    const start = options.start ?? { x: 0, z: 0 }, eye = { x: start.x, z: start.z };
    while (ground.follow(eye, 200) > 0) await new Promise((next) => setTimeout(next));

    const audio = new GameAudio(null), sound = new WorldAudio(audio), follow = new FollowCamera(camera, canvas, (x, z) => ground.height(x, z)), sunlight = { value: 1 };
    try {
      const pete = await loadModel('pete.glb');
      await dressForStory(pete.scene);
      Rider.pete = { model: pete.scene, shoulders: pete.scene.userData.shoulders, width: pete.scene.userData.width };
    } catch (error) { console.warn('Pete', error); }
    const car = options.car ?? 'oldtimer', [figure, gltf] = await Promise.all([Figure.load(), fetchModel(`${car}.glb`).then(parseModel)]);
    const weapon = options.armed ? await WeaponModel.load(figure) : null;
    scene.add(...figure.samples());
    await bakeDirtMap(gltf.scene);
    const vehicle = new Vehicle(gltf.scene, world, terrain, car);
    shadeTruck(vehicle.body, sunlight, new Dirt());
    const flames = car === 'verona' ? null : new Flames(vehicle.shell, car), person = vehicle.rider ?? vehicle.driver;
    if (person) vehicle.shell.add(person);
    scene.add(vehicle.body);
    follow.bike = !!vehicle.rider;
    const ears = new Ears(vehicle, world, terrain);

    let self: Stage | null = null;
    const commands: Record<Command, () => void> = {
      reset: () => self?.putBack(), recenter: () => { if (self?.hero.out) self.hero.recenter(); else follow.recenter(); }, view: () => { if (!self?.hero.out) follow.toggle(); },
      horn: () => { if (self?.hero.out) self.hero.whistle(); }, newWorld() {}, help() {}, pause() {}, photo() {}, map() {}, radio() {},
    } as Record<Command, () => void>;
    const controls = new Controls(commands, canvas, (device) => {
      document.body.classList.toggle('pad', device === 'pad');
      document.body.classList.toggle('touch', device === 'touch');
    });
    for (const id of ['touch-radio', 'touch-pause']) document.getElementById(id)!.hidden = true;
    const weather = { wind: 1, gust: 1, direction: new THREE.Vector2(1, 0.45).normalize(), wet: 0 };
    // Nothing of the desert that Pete asks about: no trunk, no creature, no cactus seller.
    const nobody = { enabled: false, around: () => 0, find: () => false, trace: () => Infinity, shoot: () => null } as unknown as Zombies;
    const nothing = { block: () => false, trunk: () => Infinity } as unknown as Props;
    const hero = new Hero({
      world, terrain, camera, canvas, controls, follow, props: nothing, tracks: { stamp() {} } as unknown as Tracks, spray, sound, drivetrain: ears.drivetrain, weather, tint: daylight.tint, daylight,
      zombies: options.foes ?? nobody, gilbert: { struck: () => 0 } as unknown as Gilbert, weapon, onEscape() {},
    }, vehicle, figure);
    hero.camera.nimble = true; // the labs of the adventure only: their streets have walls
    if (hero.combat) scene.add(...hero.combat.samples);

    self = new Stage(scene, fog, camera, world, weather, renderer, ground, daylight, controls, spray, sound, audio, ears, follow, vehicle, hero, flames);
    self.clock = options.clock ? 1 : 0;
    if (car === 'oldtimer') { self.dashboard = new Dashboard(vehicle); follow.eye.copy(EYE); }
    self.place(start.x, start.z, start.heading ?? 0);
    world.step();
    self.setMode(options.mode ?? 'walk');
    addEventListener('resize', () => self!.resize());
    self.resize();
    controls.enabled = self.mode !== 'orbit';
    const wake = () => audio.wake();
    addEventListener('pointerdown', wake);
    addEventListener('keydown', wake);
    return self;
  }

  get terrain(): Terrain { return this.ground as unknown as Terrain; }

  resize(): void {
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(innerWidth, innerHeight);
  }

  setMode(mode: Mode): void {
    const before = this.mode;
    this.mode = mode;
    document.body.classList.toggle('orbiting', mode === 'orbit');
    this.controls.enabled = mode !== 'orbit';
    if (mode === 'orbit') { this.orbit.start(before === 'orbit' ? null : this.focus); return; }
    this.orbit.enabled = false;
    if (mode === 'drive' && this.hero.out) { this.hero.embark(); this.ears.drivetrain.start(); }
    if (mode === 'walk' && !this.hero.out) this.stepOut();
    this.follow.resume();
  }

  /** Pete stands next to his vehicle at once, without the door. */
  private stepOut(): void {
    const { vehicle } = this, side = new THREE.Vector3(vehicle.extent.max.x + 0.9, 0, 0.4).applyQuaternion(vehicle.body.quaternion).add(vehicle.body.position);
    this.putPete(side.x, side.z, vehicle.drawnHeading);
  }

  /** Pete on his feet at a place, wherever he was. */
  putPete(x: number, z: number, heading = 0, y?: number): void {
    const at = new THREE.Vector3(x, y ?? this.ground.height(x, z), z);
    this.hero.stand(at, heading);
    this.mode = 'walk';
    this.focus.copy(at);
  }

  /** The vehicle at a place, at rest, Pete at the wheel or not as he is. */
  place(x: number, z: number, heading = 0, y = this.ground.height(x, z)): void {
    this.vehicle.deliver(x, z, heading, y);
    this.vehicle.capture();
    this.vehicle.capture();
    this.vehicle.sync(1);
    if (!this.hero.out) this.focus.copy(this.vehicle.body.position);
  }

  putBack(): void { if (this.hero.out) this.hero.rescue(); else this.vehicle.reset(); }

  say(text: string, time = 4): void {
    this.line.textContent = text;
    this.line.hidden = false;
    this.silence = time;
  }
  add(part: Part): void { this.parts.add(part); }
  remove(part: Part): void { if (this.parts.delete(part)) part.dispose?.(); }

  /** Starts once the card has compiled every paint of the scene, away from the page: asked for by the first image, it would freeze it for seconds. */
  run(): void {
    const start = () => { this.last = performance.now(); this.renderer.setAnimationLoop((now) => this.frame(now)); };
    void this.renderer.compileAsync(this.scene, this.camera).then(start, start);
  }

  /** So many steps at once, without a picture: for the tests. */
  advance(seconds: number): void { for (let t = 0; t < seconds; t += FIXED_DT) this.tick(); }

  private tick(): void {
    const { hero, vehicle, controls, world, ears } = this;
    for (const part of this.parts) part.step?.(FIXED_DT);
    hero.step(controls.drive, FIXED_DT);
    world.step(ears.events);
    vehicle.capture();
    hero.after(FIXED_DT);
    ears.step(controls.drive, FIXED_DT);
    for (const part of this.parts) part.after?.(FIXED_DT);
    if (!hero.parked.asleep) this.throwSand();
  }

  private throwSand(): void {
    const { vehicle, ground, controls, dust, spray, daylight } = this, { amount, velocity } = vehicle.churn(controls.drive), t = vehicle.chassis.translation(), surface = ground.surface(t.x, t.z, t.y);
    if (amount > 0.01) {
      dustColor(surface, dust).multiply(daylight.tint);
      for (let i = 0; i < 4; i++) {
        const contact = vehicle.contact(i);
        if (contact) spray.emit(new THREE.Vector3(contact.x, contact.y, contact.z), velocity, amount * (i < 2 ? 0.5 : 1.6) * (1 - 0.95 * surface.asphalt), 0.5 + amount, dust);
      }
    }
    vehicle.impact = vehicle.bottomed = 0;
  }

  private frame(now: number): void {
    const real = (now - this.last) / 1000, dt = Math.min(MAX_LATE, Math.max(0, real)), start = performance.now();
    this.last = now;
    if (this.paused) return;
    const { hero, vehicle, controls, follow, camera, focus, scene, fog, ground, daylight, orbit, ears, sound } = this, above = this.mode === 'orbit';
    if (!above) this.mode = hero.out ? 'walk' : 'drive';
    controls.poll();
    hero.control(controls.enabled, dt);
    for (this.late += dt; this.late >= FIXED_DT; this.late -= FIXED_DT) this.tick();
    const alpha = this.late / FIXED_DT;
    vehicle.sync(alpha);
    hero.sync(alpha, dt);
    focus.copy(hero.out ? hero.position : vehicle.body.position);
    const person = vehicle.rider ?? vehicle.driver, inside = follow.inside && !hero.out && !above;
    if (person) person.visible = !hero.out && !inside;
    vehicle.clearWindows(inside);
    this.dashboard?.update(dt, inside, this.daylight.night);
    if (above) orbit.update(dt, controls);
    else {
      follow.steer(hero.out ? { x: 0, y: 0 } : controls.look, controls.pad.zoom, dt);
      if (!hero.out && !inside) follow.update(vehicle.body, vehicle.viewHeading, vehicle.speed, vehicle.boostLevel, dt);
      if (!hero.out && inside) follow.ride(vehicle.pod?.seat ?? vehicle.shell, this.head, vehicle.viewHeading - vehicle.drawnHeading, vehicle.speed, vehicle.boostLevel, dt);
      hero.shoot(dt);
    }
    hero.invite(null, dt);
    for (const part of this.parts) part.update?.(dt, alpha);
    this.actions.update(dt, focus, hero.out ? hero.heading : vehicle.drawnHeading, hero.out, !above && controls.enabled);
    advanceWind(dt, this.wind.direction, 1, hero.out ? 0 : vehicle.speed);
    sound.begin(camera.position, Math.atan2(camera.getWorldDirection(new THREE.Vector3()).x, camera.getWorldDirection(new THREE.Vector3()).z), inside);
    const { telemetry, hits } = ears.listen(controls.drive, camera, dt, hero.out, inside);
    this.audio.update(telemetry, hits);
    sound.end();
    const eye = above ? orbit.target : focus;
    daylight.update(dt * (this.clock || 1e-6), eye);
    vehicle.lights.night = this.beams ?? Math.max(daylight.night, THREE.MathUtils.smoothstep(-SUN.y, -0.14, -0.03)); // on as the sun gets low, before it is dark
    // Lit so early, they hardly show on the ground: full strength there would be a yellow pool with an edge, brighter than the sky.
    // (The vehicle writes it at its own steps, and not at all when it sleeps.)
    const { beam } = this;
    if (beam && beam.intensity !== this.spread.shown) this.spread.full = beam.intensity;
    if (beam) beam.intensity = this.spread.shown = this.spread.full * Math.max(this.beams ?? 0, THREE.MathUtils.lerp(0.2, 1, THREE.MathUtils.smoothstep(-SUN.y, 0.01, 0.16)));
    this.flames?.update(vehicle.boostLevel, daylight.night, dt);
    ground.follow(camera.position, above ? 8 : 2);
    daylight.place(ground.surface(camera.position.x, camera.position.z).biomes as ArrayLike<number>);
    daylight.cover({ dark: 0, red: 0, sand: 0, ash: 0, eclipse: 0 });
    // From above one looks down at the whole place: the haze starts farther.
    const reach = ground.viewDistance;
    fog.far = above ? reach * 3 : reach;
    fog.near = above ? reach : ground.haze;
    const pixels = this.renderer.domElement.height;
    this.spray.aim(camera, pixels);
    this.spray.update(dt, camera, pixels, vehicle.body);
    this.dial.hidden = hero.out || above;
    this.dial.textContent = `${Math.round(Math.abs(vehicle.speed) * 3.6)} km/h`;
    if ((this.silence -= dt) <= 0) this.line.hidden = true;
    controls.forgetStruck();
    this.detail.update(Math.max(0, camera.position.distanceTo(this.vehicle.body.position) - 3) * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / this.renderer.domElement.height);
    this.renderer.render(scene, camera);
    this.pace.ms += (performance.now() - start - this.pace.ms) * 0.05;
    if (real > 0) this.pace.fps += (1 / real - this.pace.fps) * 0.05;
  }
}
