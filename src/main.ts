import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow/latin-700.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-700-italic.css';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GameAudio } from './audio';
import { Ears } from './audio/ears';
import { FollowCamera } from './camera';
import { Hud } from './hud';
import { Controls } from './input';
import { Daylight, randomHour } from './daylight';
import { Menu } from './menu';
import { MenuCamera } from './menu-camera';
import { Debris } from './debris';
import { bakeDirtMap, Dirt } from './dirt';
import { Props, WIND_TIME } from './props';
import { RADIO_URL, RadioPlayer, type Station } from './radio/player';
import { RadioWheel } from './radio/wheel';
import { createGroundMaterial, dustColor, shadeTruck } from './ground';
import { Regions } from './regions';
import { Spray } from './spray';
import { Terrain } from './terrain';
import { Perf } from './perf';
import { Resolution } from './resolution';
import { Tracks } from './tracks';
import { Cabin } from './cabin';
import { Glare } from './glare';
import { Head } from './head';
import { Mirrors } from './mirrors';
import { Sandstorm } from './sandstorm';
import { GRAVITY, Vehicle } from './vehicle';
import { WIND } from './worldgen';

const FIXED_DT = 1 / 60;
const RADIO_PATIENCE = 4000; // ms, then the game starts without it
const TRAVEL_DISTANCE = 420; // m of the next desert, loaded before the sand settles
const TUNING_SPEED = 0.25; // the world slows down while a station is being chosen
const BREEZE = { rate: 45, reach: 14, speed: 3.5 }; // puffs per second, m around the parked truck, m/s
const FRONT_SPRAY = 2.2; // m/s, sideways

/** The world seed lives in the URL: reloading keeps the same desert, sharing the link shares it. */
function worldSeed(): number {
  const url = new URL(location.href);
  const given = Number.parseInt(url.searchParams.get('seed') ?? '', 10);
  if (Number.isInteger(given) && given >= 0) return given % 1_000_000;
  const seed = Math.floor(Math.random() * 1_000_000);
  url.searchParams.set('seed', String(seed));
  history.replaceState(null, '', url);
  return seed;
}

/** Any time of the day, unless the URL asks for one: `?hour=19` starts in the evening. */
function startHour(): number {
  const hour = Number.parseFloat(new URL(location.href).searchParams.get('hour') ?? '');
  return hour >= 0 && hour < 24 ? hour : randomHour();
}

/** Another seed, also in the URL: this desert can be reloaded and shared too. */
function drawSeed(): number {
  const url = new URL(location.href);
  url.searchParams.delete('seed');
  url.searchParams.delete('hour');
  history.replaceState(null, '', url);
  return worldSeed();
}

/** The tracks are not part of the project, and their server may be down: without them there is simply no radio. */
async function loadStations(): Promise<Station[]> {
  try {
    const response = await fetch(`${RADIO_URL}stations.json`, { signal: AbortSignal.timeout(RADIO_PATIENCE) });
    return response.ok && response.headers.get('Content-Type')?.includes('json') ? await response.json() : [];
  } catch (err) {
    console.warn('No radio', err);
    return [];
  }
}

async function main(): Promise<void> {
  await RAPIER.init();

  const canvas = document.querySelector<HTMLCanvasElement>('#scene')!;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  const perf = new Perf(renderer);
  const resolution = new Resolution(renderer, (scale) => { perf.scale = scale; });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const fog = new THREE.Fog(0, 80, 600);
  scene.fog = fog;
  const daylight = new Daylight(scene, fog, renderer, startHour());

  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.2, 2000); // far: set with the view distance
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  const world = new RAPIER.World({ x: 0, y: -GRAVITY, z: 0 });
  const tracks = new Tracks();
  const spray = new Spray(scene, fog);
  const terrain = new Terrain(scene, world, createGroundMaterial(tracks), worldSeed());
  const setViewDistance = (distance: number) => {
    terrain.setViewDistance(distance);
    camera.far = terrain.viewDistance * 1.4;
    camera.updateProjectionMatrix();
  };
  setViewDistance(terrain.viewDistance);
  terrain.follow(0, 0);
  const debris = new Debris(scene, world);
  const props = await Props.load(scene, world, terrain, debris);

  const gltf = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}models/raptor.glb`);
  bakeDirtMap(gltf.scene);
  const dirt = new Dirt();
  const vehicle = new Vehicle(gltf.scene, world, scene, terrain);
  const follow = new FollowCamera(camera, canvas, (x, z) => terrain.height(x, z));
  const storm = new Sandstorm(scene, fog, daylight);
  const leaveWorld = () => storm.blow(randomHour(), async () => {
    terrain.change(drawSeed());
    await terrain.ready(TRAVEL_DISTANCE);
    props.reset();
    tracks.clear();
    spray.clear();
    vehicle.arrive();
  }, () => hud.arrive());
  const glare = new Glare(scene, (x, z) => terrain.height(x, z));
  const controls = new Controls({
    reset: () => { vehicle.reset(); dirt.wash(); },
    recenter: () => follow.recenter(),
    view: () => follow.toggle(),
    newWorld: leaveWorld,
    help: () => hud.toggleHelp(),
  }, (pad) => document.body.classList.toggle('pad', pad));
  const input = controls.drive;
  const ears = new Ears(vehicle, world, terrain);
  props.onKnock = (strength, at) => ears.hit('crate', strength, at);
  const stations = await loadStations();
  const player = stations.length ? new RadioPlayer(stations) : null;
  const radio = player && new RadioWheel(player);
  const audio = new GameAudio(player);
  document.querySelector('#new-world')!.addEventListener('click', leaveWorld);
  // A focused button would be pressed again by the space bar, which is the handbrake.
  document.querySelector('#actions')!.addEventListener('click', (e) => (e.target as HTMLElement).closest('button')?.blur());
  const sunlight = { value: 1 };
  shadeTruck(vehicle.body, sunlight, dirt);
  const mirrors = new Mirrors(vehicle.shell);

  // The canvases need these before their first drawing; the page alone would load them later.
  await Promise.all(['700', '600'].map((weight) => document.fonts.load(`${weight} 16px "Barlow Condensed"`)));
  const hud = new Hud(terrain);
  const cabin = new Cabin(vehicle.body, player);
  const head = new Head();
  const menu = new Menu(controls.pad, new Regions(terrain), player, audio, {
    get inside() { return follow.inside; },
    toggle: () => follow.toggle(),
  }, {
    get value() { return terrain.viewDistance; },
    set: setViewDistance,
  }, resolution, () => ears.drivetrain.start(), () => { controls.enabled = true; });

  const dust = new THREE.Color();
  const touchSand = () => {
    const { amount, velocity } = vehicle.churn(input);
    const t = vehicle.chassis.translation();
    const surface = terrain.surface(t.x, t.z);
    dustColor(surface, dust);
    dirt.spin(vehicle.speed);
    if (!vehicle.airborne) dirt.gather(amount, vehicle.speed, 1 - Math.max(surface.rock, 0.6 * surface.salt), dust, FIXED_DT);
    dust.multiplyScalar(0.35 + 0.65 * sunlight.value).multiply(daylight.tint);
    const toLeft = new THREE.Vector3(1, 0, 0).applyQuaternion(vehicle.body.quaternion);
    for (let i = 0; i < 4; i++) {
      const contact = vehicle.contact(i);
      tracks.mark(i, contact);
      if (!contact) continue;
      const at = new THREE.Vector3(contact.x, contact.y, contact.z);
      // The front wheels throw it outward: the flares keep it off the doors.
      const thrown = i < 2 ? velocity.clone().addScaledVector(toLeft, (i === 0 ? 1 : -1) * FRONT_SPRAY) : velocity;
      spray.emit(at, thrown, amount * (i < 2 ? 0.5 : 1.6), 0.5 + amount, dust);
      if (vehicle.impact > 3) spray.emit(at, velocity.clone().setY(1 + vehicle.impact * 0.3), vehicle.impact * 4, 4, dust);
    }
    vehicle.impact = vehicle.bottomed = 0;
  };

  /** Sand carried by the wind around the parked truck. */
  let puffs = 0;
  const breeze = (dt: number) => {
    const { x, z } = vehicle.body.position;
    for (puffs += BREEZE.rate * dt; puffs >= 1; puffs--) {
      const around = () => (Math.random() - 0.5) * 2 * BREEZE.reach;
      const [px, pz] = [x + around() - WIND.x * 5, z + around() - WIND.z * 5];
      const surface = terrain.surface(px, pz);
      if (Math.random() < surface.rock + surface.salt) continue;
      dustColor(surface, dust).multiplyScalar(0.35 + 0.65 * terrain.sunlight(px, pz)).multiply(daylight.tint);
      const speed = BREEZE.speed * (0.7 + 0.6 * Math.random());
      spray.drift(new THREE.Vector3(px, terrain.height(px, pz), pz), new THREE.Vector3(WIND.x * speed, 0.1, WIND.z * speed), dust);
    }
  };

  const step = () => {
    vehicle.update(input, FIXED_DT);
    world.step(ears.events);
    vehicle.capture();
    ears.step(input, FIXED_DT);
    touchSand();
    const { x, z } = vehicle.chassis.translation();
    debris.capture(x, z);
    props.step(vehicle);
  };

  let last: number | null = null;
  let lastTime = 0;
  let acc = 0;
  let pace = 1;
  let wasRunning = false;
  const frame = (now: number) => {
    const real = last === null ? 0 : (now - last) / 1000;
    const elapsed = THREE.MathUtils.clamp(real, 0, 0.1);
    last = now;
    resolution.update(real);
    perf.frame(real);
    controls.poll();
    const { look, zoom } = controls.pad;
    if (menu.started) radio?.update(controls.radio, look, zoom, elapsed);
    const tuning = radio?.isOpen ?? false;
    pace += ((tuning ? TUNING_SPEED : 1) - pace) * (1 - Math.exp(-12 * elapsed));
    const dt = elapsed * pace;
    acc += dt;
    if (controls.pad.active) audio.wake();
    if (storm.blind) acc = 0;
    perf.begin('physics');
    while (acc >= FIXED_DT) {
      step();
      acc -= FIXED_DT;
    }
    perf.end('physics');
    // Physics runs at 60 Hz whatever the screen does: draw in between the last two steps.
    const alpha = acc / FIXED_DT;
    vehicle.sync(alpha);
    debris.sync(alpha);
    const { x, z } = vehicle.body.position;
    menu.update(x, z, daylight.hour, elapsed);
    const driving = menu.progress >= 1;
    const { inside } = follow;
    const idle = tuning || !menu.started;
    follow.steer(idle ? { x: 0, y: 0 } : look, idle ? 0 : zoom, elapsed);
    const seated = inside && menu.progress > 0.6;
    vehicle.clearWindows(seated);
    document.body.classList.toggle('cockpit', seated);
    if (inside) follow.ride(vehicle.shell, head, vehicle.viewHeading - vehicle.drawnHeading, vehicle.speed, dt);
    else follow.update(vehicle.body, vehicle.viewHeading, vehicle.speed, dt);
    if (!driving) {
      if (inside) menuCamera.enter(vehicle.body, menu.progress, elapsed);
      else menuCamera.update(vehicle.body.position, follow.look, menu.progress, elapsed);
      breeze(dt);
    }
    WIND_TIME.value += dt;
    if (ears.drivetrain.running && !wasRunning) {
      wasRunning = true;
      vehicle.lean.shudder();
    }
    const { telemetry, hits } = ears.listen(input, camera);
    audio.update(telemetry, hits);
    const gear = vehicle.speed < -0.5 || (input.reverse > 0 && vehicle.speed < 1) ? 'R' : String(ears.drivetrain.gear);
    if (inside) cabin.update({ speed: vehicle.speed, rpm: ears.drivetrain.rpm, gear, hour: daylight.hour });
    const rough = Math.min(1, telemetry.speed / 40) * telemetry.contact * (0.1 + 0.25 * telemetry.gravel + 0.1 * telemetry.firm);
    head.update(vehicle.felt, rough * 3, ears.drivetrain.rpm / 6000, dt);
    controls.rumble(Math.max(0, ...hits.map((hit) => hit.strength)), rough + 0.35 * telemetry.slide * telemetry.contact, dt);
    daylight.update(dt, vehicle.body.position);
    vehicle.lights.night = daylight.night;
    glare.update(camera, vehicle.body, inside && driving, dt);
    perf.time('terrain', () => terrain.follow(x, z));
    perf.time('props', () => props.update(x, z));
    // The haze hides what is not loaded yet, and draws back as the desert comes in.
    const clear = Math.max(terrain.loadedDistance, 300) - 10;
    fog.far = clear < fog.far ? clear : Math.min(clear, fog.far + 500 * dt);
    storm.update(elapsed);
    sunlight.value += (terrain.sunlight(x, z) - sunlight.value) * (1 - Math.exp(-10 * dt));
    spray.update(dt, camera, renderer.domElement.height, vehicle.body);
    perf.gpuBegin();
    tracks.render(renderer, x, z);

    const nose = new THREE.Vector3(0, 0, 1).applyQuaternion(vehicle.body.quaternion);
    const left = new THREE.Vector3(1, 0, 0).applyQuaternion(vehicle.body.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(vehicle.body.quaternion);
    if (menu.started && !storm.blind) perf.time('hud', () => hud.update({
      hour: daylight.hour,
      x, z, view: vehicle.viewHeading, heading: vehicle.drawnHeading,
      speed: vehicle.speed, rpm: ears.drivetrain.rpm, gear,
      pitch: Math.asin(THREE.MathUtils.clamp(nose.y, -1, 1)), roll: Math.asin(THREE.MathUtils.clamp(left.y, -1, 1)), upright: up.y,
      grip: vehicle.grip, surface: terrain.surface(x, z),
      drifting: vehicle.drifting, slip: vehicle.slipAngle, airborne: vehicle.airborne,
      steer: vehicle.steering, contacts: vehicle.wheelContacts,
      driving: input.throttle > 0 || input.reverse > 0,
    }, dt));
    mirrors.update(renderer, scene, camera, seated, (eye, pixels) => {
      glare.hidden = eye !== camera;
      spray.aim(eye, pixels);
      storm.aim(seated && eye === camera);
    });
    storm.aim(seated);
    perf.time('render', () => renderer.render(scene, camera));
    perf.gpuEnd();
  };

  // Wait for the whole view, otherwise the first seconds show the desert popping up.
  const waiting = setInterval(() => terrain.follow(0, 0), 16);
  await terrain.ready();
  clearInterval(waiting);
  for (let i = 0; i < 90; i++) step(); // settled on its wheels before anybody looks
  ears.silence();
  spray.clear();
  vehicle.sync(1);
  mirrors.warmUp(renderer, scene);
  const menuCamera = new MenuCamera(camera, (x, z) => terrain.height(x, z), vehicle.drawnHeading);
  document.querySelector('#loading')!.classList.add('hidden');
  menu.open();
  renderer.setAnimationLoop(frame);

  // Hooks for automated checks (headless browser).
  (window as unknown as { __game: unknown }).__game = { storm, cabin, head, mirrors, glare, menu, daylight, vehicle, dirt, controls, input, world, camera, renderer, frame, terrain, tracks, perf, resolution, follow, ears, audio, hud, props, debris, scene, radio, player, RAPIER };
}

main().catch((err) => {
  console.error(err);
  document.querySelector('#loading-text')!.textContent = `Erreur : ${err.message ?? err}`;
});
