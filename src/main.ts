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
import { Debris } from './debris';
import { bakeDirtMap, Dirt } from './dirt';
import { Props } from './props';
import { RadioPlayer, type Station } from './radio/player';
import { RadioWheel } from './radio/wheel';
import { createGroundMaterial, dustColor, shadeTruck } from './ground';
import { Spray } from './spray';
import { Terrain, VIEW_DISTANCE } from './terrain';
import { Tracks } from './tracks';
import { GRAVITY, Vehicle } from './vehicle';

const FIXED_DT = 1 / 60;
const TUNING_SPEED = 0.25; // the world slows down while a station is being chosen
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

function newWorld(): void {
  const url = new URL(location.href);
  url.searchParams.delete('seed');
  url.searchParams.delete('hour');
  location.href = url.href;
}

/** The tracks are not part of the project: without them there is simply no radio. */
async function loadStations(): Promise<Station[]> {
  const response = await fetch('/radio/stations.json');
  return response.ok && response.headers.get('Content-Type')?.includes('json') ? response.json() : [];
}

async function main(): Promise<void> {
  await RAPIER.init();

  const canvas = document.querySelector<HTMLCanvasElement>('#scene')!;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const fog = new THREE.Fog(0, 80, 600);
  scene.fog = fog;
  const daylight = new Daylight(scene, fog, renderer, startHour());

  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.2, VIEW_DISTANCE * 1.4);
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  const world = new RAPIER.World({ x: 0, y: -GRAVITY, z: 0 });
  const tracks = new Tracks();
  const spray = new Spray(scene, fog);
  const terrain = new Terrain(scene, world, createGroundMaterial(tracks), worldSeed());
  terrain.follow(0, 0);
  const debris = new Debris(scene, world);
  const props = await Props.load(scene, world, terrain, debris);

  const gltf = await new GLTFLoader().loadAsync('/models/raptor.glb');
  bakeDirtMap(gltf.scene);
  const dirt = new Dirt();
  const vehicle = new Vehicle(gltf.scene, world, scene, terrain);
  const follow = new FollowCamera(camera, canvas, (x, z) => terrain.height(x, z));
  const controls = new Controls({
    reset: () => { vehicle.reset(); dirt.wash(); },
    recenter: () => follow.recenter(),
    view: () => follow.toggle(),
    newWorld,
    mute: () => audio.toggle(),
    help: () => hud.toggleHelp(),
  }, (pad) => document.body.classList.toggle('pad', pad));
  const input = controls.drive;
  const ears = new Ears(vehicle, world, terrain);
  props.onKnock = (strength, at) => ears.hit('crate', strength, at);
  const soundState = document.querySelector('#sound-state')!;
  const stations = await loadStations();
  const player = stations.length ? new RadioPlayer(stations) : null;
  const radio = player && new RadioWheel(player);
  const audio = new GameAudio(player, (muted) => { soundState.textContent = muted ? 'Son coupé' : 'Son activé'; });
  document.querySelector('#sound')!.addEventListener('click', () => audio.toggle());
  document.querySelector('#new-world')!.addEventListener('click', newWorld);
  // A focused button would be pressed again by the space bar, which is the handbrake.
  document.querySelector('#actions')!.addEventListener('click', (e) => (e.target as HTMLElement).closest('button')?.blur());
  const sunlight = { value: 1 };
  shadeTruck(vehicle.body, sunlight, dirt);

  // The canvases need these before their first drawing; the page alone would load them later.
  await Promise.all(['700', '600'].map((weight) => document.fonts.load(`${weight} 16px "Barlow Condensed"`)));
  const hud = new Hud(terrain);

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

  let last: number | null = null;
  let acc = 0;
  let pace = 1;
  const frame = (now: number) => {
    const elapsed = last === null ? 0 : THREE.MathUtils.clamp((now - last) / 1000, 0, 0.1);
    last = now;
    controls.poll();
    const { look, zoom } = controls.pad;
    radio?.update(controls.radio, look, zoom, elapsed);
    const tuning = radio?.isOpen ?? false;
    pace += ((tuning ? TUNING_SPEED : 1) - pace) * (1 - Math.exp(-12 * elapsed));
    const dt = elapsed * pace;
    acc += dt;
    if (controls.pad.active) audio.wake();
    while (acc >= FIXED_DT) {
      vehicle.update(input, FIXED_DT);
      world.step(ears.events);
      vehicle.capture();
      ears.step(input, FIXED_DT);
      touchSand();
      const { x, z } = vehicle.chassis.translation();
      debris.capture(x, z);
      props.step(vehicle);
      acc -= FIXED_DT;
    }
    // Physics runs at 60 Hz whatever the screen does: draw in between the last two steps.
    const alpha = acc / FIXED_DT;
    vehicle.sync(alpha);
    debris.sync(alpha);
    follow.steer(tuning ? { x: 0, y: 0 } : look, tuning ? 0 : zoom, elapsed);
    vehicle.clearWindows(follow.inside);
    if (follow.inside) follow.ride(vehicle.shell, vehicle.viewHeading - vehicle.drawnHeading, vehicle.speed, dt);
    else follow.update(vehicle.body, vehicle.viewHeading, vehicle.speed, dt);
    const { telemetry, hits } = ears.listen(input, camera);
    audio.update(telemetry, hits);
    const rough = Math.min(1, telemetry.speed / 40) * telemetry.contact * (0.1 + 0.25 * telemetry.gravel + 0.1 * telemetry.firm);
    controls.rumble(Math.max(0, ...hits.map((hit) => hit.strength)), rough + 0.35 * telemetry.slide * telemetry.contact, dt);
    daylight.update(dt, vehicle.body.position);
    vehicle.lights.night = daylight.night;
    const { x, z } = vehicle.body.position;
    terrain.follow(x, z);
    props.update(x, z);
    // The haze hides what is not loaded yet, and draws back as the desert comes in.
    const clear = Math.max(terrain.loadedDistance, 300) - 10;
    fog.far = clear < fog.far ? clear : Math.min(clear, fog.far + 500 * dt);
    sunlight.value += (terrain.sunlight(x, z) - sunlight.value) * (1 - Math.exp(-10 * dt));
    spray.update(dt, camera, renderer.domElement.height, vehicle.body);
    tracks.render(renderer, x, z);

    const nose = new THREE.Vector3(0, 0, 1).applyQuaternion(vehicle.body.quaternion);
    const left = new THREE.Vector3(1, 0, 0).applyQuaternion(vehicle.body.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(vehicle.body.quaternion);
    hud.update({
      hour: daylight.hour,
      x, z, view: vehicle.viewHeading, heading: vehicle.drawnHeading,
      speed: vehicle.speed, rpm: ears.drivetrain.rpm, gear: ears.drivetrain.gear,
      reversing: vehicle.speed < -0.5 || (input.reverse > 0 && vehicle.speed < 1),
      pitch: Math.asin(THREE.MathUtils.clamp(nose.y, -1, 1)), roll: Math.asin(THREE.MathUtils.clamp(left.y, -1, 1)), upright: up.y,
      grip: vehicle.grip, surface: terrain.surface(x, z),
      drifting: vehicle.drifting, slip: vehicle.slipAngle, airborne: vehicle.airborne,
      steer: vehicle.steering, contacts: vehicle.wheelContacts,
      driving: input.throttle > 0 || input.reverse > 0,
    }, dt);
    renderer.render(scene, camera);
  };

  // Wait for the whole view, otherwise the first seconds show the desert popping up.
  const waiting = setInterval(() => terrain.follow(0, 0), 16);
  await terrain.ready();
  clearInterval(waiting);
  document.querySelector('#loading')!.classList.add('hidden');
  renderer.setAnimationLoop(frame);

  // Hooks for automated checks (headless browser).
  (window as unknown as { __game: unknown }).__game = { daylight, vehicle, dirt, controls, input, world, camera, renderer, frame, terrain, tracks, follow, ears, audio, hud, props, debris, scene, radio, player, RAPIER };
}

main().catch((err) => {
  console.error(err);
  document.querySelector('#loading-text')!.textContent = `Erreur : ${err.message ?? err}`;
});
