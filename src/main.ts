import { installGrade } from './grade';
import { Landscape } from './landscape';
import { LAB, look, lookName, LOOKS, setLook } from './look';
import '@fontsource/atkinson-hyperlegible/latin-400.css';
import '@fontsource/atkinson-hyperlegible/latin-700.css';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow/latin-700.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-700-italic.css';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { fetchModel, loadModel, parseModel, prefetch, stock, tidyModels } from './loading';
import { count, failLoading, megabytes, reveal, Step } from './loading-screen';
import { CHARACTERS } from './bestiary/characters';
import { Zombies } from './zombies';
import { BREEDS } from './breeds';
import { Rider } from './rider';
import { Figure, PETE_FILE } from './player/figure';
import { Hero } from './player/player';
import { REVOLVER_FILE, WeaponModel } from './player/combat/weapon-model';
import { Journal } from './journal';
import { Visits } from './visits';
import { compile, prepareAside, siteSamples, warmUp } from './warmup';
import { GameAudio } from './audio';
import { Ears } from './audio/ears';
import { MOTORS } from './audio/motors';
import { FollowCamera } from './camera';
import { Dressing, StandIns } from './dressing';
import { FrameRate } from './frame-rate';
import { ControlHints, newFacts } from './control-hints';
import { Help } from './help';
import { HintList } from './hint-list';
import { Hud } from './hud';
import { WorldMap } from './world-map';
import { PHONE } from './device';
import { TouchSettings } from './touch-settings';
import { Mute } from './mute';
import { keepPicture, Photo } from './photo';
import { Controls } from './input';
import { onTap } from './touch';
import { Daylight, randomHour } from './daylight';
import { Menu } from './menu';
import { drawIcons } from './icons';
import { Session } from './session';
import { Settings } from './settings';
import { Carousel } from './carousel';
import { NAMES } from './cars';
import { Entrance } from './entrance';
import { MenuCamera } from './menu-camera';
import { Debris } from './debris';
import { bakeDirtMap, Dirt } from './dirt';
import { Cover } from './cover';
import { Props } from './props';
import { Gilbert } from './gilbert';
import { pileSamples } from './gilbert/pile';
import { RADIO_URL, RadioPlayer, type Station } from './radio/player';
import { RadioWheel } from './radio/wheel';
import { blend, type Generation, generationOf, LATEST } from './biome-map';
import { cloudShade } from './clouds';
import { GroundMaterials, type Spare, dustColor, shadeTruck } from './ground';
import { Regions } from './regions';
import { Ride } from './ride';
import { Pod } from './pod';
import { Flames, unlitGlow } from './flames';
import { SpeedBlur } from './speed-blur';
import { Skyline } from './skyline';
import { MUD, Spray, WATER } from './spray';
import { hide, Terrain } from './terrain';
import { Detail } from './lighten';
import { loadSiteModels, SITE_FILES } from './site-models';
import { KIT_FILES, kitSamples, loadKit } from './kit';
import { addRamps } from './ramps';
import { KitDebris } from './kit-debris';
import { bench, render, ride as rules } from './benchmark';
import { random } from './noise';
import { Perf } from './perf';
import { Reconstruction } from './reconstruction';
import { Resolution } from './resolution';
import { Tracks } from './tracks';
import { Cabin } from './cabin';
import { Glare } from './glare';
import { Head } from './head';
import { Mirrors } from './mirrors';
import { HOP, Sandstorm } from './sandstorm';
import { Events } from './events';
import { FAUNA_FILE, loadBeasts } from './events/beasts';
import { CARS, type Car, GRAVITY, Vehicle } from './vehicle';
import { advanceWind, gustAt } from './wind';
import { Plumes } from './plumes';

const CAR_KEY = 'raptor-drive:car';
const FIXED_DT = 1 / 60;
const MAX_LATE = 0.1; // s, beyond that the game slows down instead of catching up
const RADIO_PATIENCE = 4000; // ms, then the game starts without it
const TRAVEL_DISTANCE = 420; // m of the next desert, loaded before the sand settles
const TUNING_SPEED = 0.25; // the world slows down while a station is being chosen
const BREEZE = { rate: 45, reach: 14, speed: 3.5 }; // puffs per second, m around the parked truck, m/s
const FRONT_SPRAY = 2.2; // m/s, sideways

/**
 * The world lives in the URL: reloading keeps it, sharing the link shares it. Links older than `gen` have a seed alone,
 * and still open the single desert they were shared for.
 */
function worldLink(): { seed: number; gen: Generation } {
  const url = new URL(location.href);
  const given = Number.parseInt(url.searchParams.get('seed') ?? '', 10);
  if (Number.isInteger(given) && given >= 0) return { seed: given % 1_000_000, gen: generationOf(url.searchParams.get('gen')) };
  const seed = Math.floor(Math.random() * 1_000_000);
  url.searchParams.set('seed', String(seed));
  url.searchParams.set('gen', String(LATEST));
  history.replaceState(null, '', url);
  return { seed, gen: LATEST };
}

/** Any time of the day, unless the URL asks for one: `?hour=19` starts in the evening. */
function startHour(): number {
  const hour = Number.parseFloat(new URL(location.href).searchParams.get('hour') ?? '');
  return hour >= 0 && hour < 24 ? hour : randomHour();
}

/** Another world, also in the URL: it can be reloaded and shared too. */
function drawWorld(): { seed: number; gen: Generation } {
  const url = new URL(location.href);
  url.searchParams.delete('seed');
  url.searchParams.delete('hour');
  history.replaceState(null, '', url);
  return worldLink();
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

const PHOTO = { least: 2560, most: 4096 }; // points on the long side of a picture
const STILL_TIME = 400; // ms a waiting game keeps drawing after a change
const TOGETHER = 18; // m between Pete and his vehicle: closer, the menu shows the vehicle
const STANDING = new THREE.Box3(new THREE.Vector3(-0.9, 0, -0.9), new THREE.Vector3(0.9, 1.9, 0.9));

async function main(): Promise<void> {
  const key = CAR_KEY;
  let car: Car = bench ? 'ranger' : rules ? rules.car : CARS.find(id => id === localStorage.getItem(key)) ?? 'landcruiser';
  // Everything downloads at once, while the rest is being set up.
  const steps = {
    scenery: new Step('download', 'Décor', megabytes),
    car: new Step('download', NAMES[car].full, megabytes),
    // The Chiendent grows here, from nothing: those of Bestiarium, and the old ones, are downloaded.
    zombies: Zombies.wanted(!!bench) && Zombies.kind() !== 'chiendent' ? new Step('download', 'Créatures', megabytes) : null,
    terrain: new Step('terrain', 'Terrain', count('zones')),
    materials: new Step('materials', 'Matières', count('compilées')),
    display: new Step('display', 'Premier affichage', count('objets')),
  };
  for (const file of ['props.glb', ...SITE_FILES, ...KIT_FILES, FAUNA_FILE]) prefetch(file, steps.scenery);
  prefetch(`${car}.glb`, steps.car);
  prefetch('pete.glb', steps.car);
  if (!bench && !rules) for (const file of [PETE_FILE, REVOLVER_FILE]) prefetch(file, steps.car);
  if (steps.zombies) for (const file of Zombies.kind() === 'classic' ? BREEDS.map((breed) => breed.file) : CHARACTERS.map(({ id }) => `bestiary/${id}.glb`)) prefetch(file, steps.zombies);
  const tuning = bench || rules ? Promise.resolve([]) : loadStations();
  await RAPIER.init();

  const canvas = document.querySelector<HTMLCanvasElement>('#scene')!;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: render.msaa });
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (render.sharpen && !renderer.extensions.has('EXT_color_buffer_float') && !renderer.extensions.has('EXT_color_buffer_half_float')) render.sharpen = false;
  const reconstruction = render.sharpen ? new Reconstruction(render.temporal, render.glow) : null;
  if (reconstruction) window.addEventListener('pagehide', event => { if (!event.persisted) reconstruction.dispose(); });
  const perf = new Perf(renderer);
  // Filled in once the game objects exist; F8 downloads the journal.
  let describe: () => Record<string, string | number | boolean> = () => ({ phase: 'chargement' });
  const journal = new Journal(() => describe());
  const frameRate = new FrameRate();
  const visits = new Visits();
  let atWheel = false;
  perf.onFrame = (ms, js, gpu) => {
    journal.frame(ms, js, gpu);
    frameRate.frame(ms);
    if (atWheel) visits.frame(ms, car);
  };
  const landscape = new Landscape();
  const resolution = new Resolution(renderer, (scale) => { perf.scale = scale; }, landscape);
  perf.onCard = (ms) => resolution.drawn(ms / 1000);
  renderer.shadowMap.enabled = !!render.shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  installGrade(renderer);
  const scene = new THREE.Scene();
  const HAZE = { near: 80, share: 0.25, least: 150 }; // m where it begins, at most this share of the sight, m always left by the weather
  const fog = new THREE.Fog(0, HAZE.near, 600);
  scene.fog = fog;
  /** Builds something, and keeps it out of every picture when the address says so: `render=no-sky`, `no-props`… */
  const shown = <T>(wanted: boolean, build: () => T): T => {
    const before = scene.children.length, built = build();
    if (!wanted) for (const o of scene.children.slice(before)) hide(o);
    return built;
  };
  const daylight = shown(render.sky, () => new Daylight(scene, fog, renderer, bench?.hour ?? rules?.hour ?? startHour()));

  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.2, 2000); // far: set with the view distance
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  const world = new RAPIER.World({ x: 0, y: -GRAVITY, z: 0 });
  const tracks = new Tracks();
  const { seed, gen } = bench ?? rules ?? worldLink();
  let dustSample = 0;
  const spray = shown(render.spray, () => new Spray(scene, fog, bench ? () => random(dustSample++, 0, seed) : Math.random));
  await Promise.all([loadSiteModels(), loadKit().then(addRamps), loadBeasts()]);
  const terrain = new Terrain(scene, world, new GroundMaterials(tracks, renderer), seed, gen);
  if (render.skyline) terrain.skyline = new Skyline(scene);
  /** Share of the view distance left by the haze: it follows the eye through the borders. */
  const clearness = (x: number, z: number) => blend(terrain.generator.biomesAt(x, z), (biome) => biome.visibility);
  const setViewDistance = (distance: number) => {
    terrain.setViewDistance(distance);
    camera.far = terrain.viewDistance * 1.4;
    camera.updateProjectionMatrix();
  };
  setViewDistance(bench ? 1200 : rules?.view ?? terrain.viewDistance);
  terrain.follow(0, 0);
  const debris = new Debris(scene, world);
  const scenery = scene.children.length, props = await Props.load(scene, world, terrain, debris);
  const cover = new Cover(scene, terrain);
  if (!render.props) for (const o of scene.children.slice(scenery)) hide(o);
  const plumes = new Plumes(scene, terrain);

  const leftovers = new KitDebris(terrain, debris);

  steps.scenery.done();

  const stations = await tuning;
  const player = stations.length ? new RadioPlayer(stations) : null;
  const radio = player && new RadioWheel(player);
  const sunlight = { value: 1 };
  const standIns = new StandIns(sunlight);
  const follow = new FollowCamera(camera, canvas, (x, z) => terrain.height(x, z));
  const fordEye = follow.eye.clone();
  const speedBlur = new SpeedBlur();
  await Promise.all(['700', '600'].map((weight) => document.fonts.load(`${weight} 16px "Barlow Condensed"`)));

  const cars = CARS;
  type Kit = Awaited<ReturnType<typeof prepareCar>>;
  const garage = new Map<Car, Kit>();
  const pending = new Map<Car, Promise<Kit>>();
  let wanted: Car | undefined;
  const halted = new Map<Car, () => void>(); // vehicles stopped between two stages

  // One speculative job starts at a time, but a choice given up joins it. Each stage waits for a new menu frame.
  // Selecting the car releases it immediately, even when the frame loop is paused.
  const yieldToMenu = (id: Car) => wanted === id ? undefined :
    new Promise<void>(resolve => { halted.set(id, resolve); });

  function release(id: Car) {
    const next = halted.get(id);
    halted.delete(id);
    next?.();
  }

  function loadCar(id: Car): Promise<Kit> {
    const kit = garage.get(id); // never build one twice
    if (kit) return Promise.resolve(kit);
    const loading = pending.get(id);
    if (loading) return loading;
    const job = prepareCar(id).finally(() => pending.delete(id));
    pending.set(id, job);
    return job;
  }

  async function prepareCar(car: Car, boot = false) {
    const bytes = await fetchModel(`${car}.glb`);
    if (!boot) await yieldToMenu(car);
    const gltf = await parseModel(bytes);
    if (!boot) await yieldToMenu(car);
    const pod = car === 'teemto' ? new Pod(gltf) : null;
    const model = pod?.model ?? gltf.scene;
    await bakeDirtMap(model, boot ? undefined : () => yieldToMenu(car));
    if (!boot) await yieldToMenu(car);
    const dirt = new Dirt();
    const vehicle = new Vehicle(model, world, terrain, car, pod);
    try {
      if (!boot) vehicle.chassis.setEnabled(false);
      shadeTruck(vehicle.body, sunlight, dirt);
      pod?.ignite();
      const flames = pod || car === 'verona' ? null : new Flames(vehicle.shell, car);
      if (!flames) vehicle.shell.add(unlitGlow());
      const person = vehicle.rider ?? vehicle.driver;
      if (person) vehicle.shell.add(person);
      const mirrors = pod || ['verona', 'tuktuk', 'sandshark', 'hopper', 'barbie', 'impala', 'delorean', 'citroen', 'sv650', 'gti', 'nissan', 'forklift', 'boomlift'].includes(car) ? null : new Mirrors(vehicle.shell.getObjectByName('fork') ?? vehicle.shell, car);
      const cabin = car !== 'ranger' ? null : new Cabin(vehicle.body, player);
      const kit = { vehicle, dirt, flames, mirrors, cabin, detail: null as Detail | null };
      garage.set(car, kit);
      return kit;
    } catch (error) {
      world.removeVehicleController(vehicle.controller);
      world.removeRigidBody(vehicle.chassis);
      throw error;
    }
  }

  // Prickly Pete rides the two-wheelers and drives the tuk-tuk. Without his file, the plain biker does.
  try {
    const pete = await loadModel('pete.glb');
    const { shoulders, width } = pete.scene.userData;
    Rider.pete = { model: pete.scene, shoulders, width };
  } catch (error) {
    console.warn('Pete', error);
  }
  // Out of his vehicle he is someone else: standing, with legs. The measures only drive.
  const figure = bench || rules ? null : await Figure.load();
  const weapon = figure && await WeaponModel.load(figure);
  if (figure) scene.add(...figure.samples());
  let { vehicle, dirt, flames, mirrors, cabin } = await prepareCar(car, true);
  let detail: Detail;
  steps.car.done();
  scene.add(vehicle.body);
  const credit = document.getElementById('credit')!;
  const fordCredit = credit.textContent;
  function showCar() {
    detail = garage.get(car)!.detail ??= new Detail(vehicle.body); // the others may never be chosen
    const peugeot = car === 'peugeot';
    follow.bike = !!vehicle.rider;
    follow.pod = !!vehicle.pod;
    if (follow.pod) follow.eye.set(0, 2.91, -2.72);
    else if (car === 'verona') follow.eye.set(0, 1.63, -0.22);
    else if (car === 'vw') follow.eye.set(0.39, 1.49, 1.42);
    else if (car === 'tuktuk') follow.eye.set(0, 1.35, 0.36);
    else if (car === 'sandshark') follow.eye.set(0.215, 1.24, 0);
    else if (car === 'hopper') follow.eye.set(0.247, 1.33, -0.22);
    else if (car === 'multipla') follow.eye.set(-0.405, 1.3, 0.12);
    else if (car === 'barbie') follow.eye.set(0.36, 1.1, -0.3);
    else if (car === 'impala') follow.eye.set(0.488, 1.13, -0.05);
    else if (car === 'delorean') follow.eye.set(0.462, 0.96, -0.08);
    else if (car === 'citroen') follow.eye.set(0.255, 1.27, -0.05);
    else if (car === 'gti') follow.eye.set(0.351, 1.14, 0);
    else if (car === 'nissan') follow.eye.set(0.357, 1.02, -0.17);
    else if (car === 'landcruiser') follow.eye.set(0.41, 1.63, -0.12);
    else if (car === 'forklift') follow.eye.set(0.09, 1.6, -0.1);
    else if (car === 'boomlift') follow.eye.set(-0.27, 3.72, 3.3);
    else if (car === 'sv650') follow.eye.set(0, 1.5, -0.2);
    else if (peugeot) follow.eye.set(0.36, 1.17, 0.06);
    else follow.eye.copy(fordEye);
    const authors = { oldtimer: '', landcruiser: '', peugeot: 'sohyalebret', tuktuk: 'iraida', verona: 'oksana_grym', vw: 'jesseroberts', teemto: 'Rafael Fernández Calvo', multipla: 'Betier Models', barbie: '', impala: 'Negrin', sandshark: 'Little Pancake', hopper: 'joshuawatt811', citroen: 'MaximePages', sv650: 'johnnokomis', gti: 'Little Pancake', nissan: 'LOWpolyMartin', forklift: 'Little Pancake', boomlift: 'Little Pancake' };
    credit.textContent = car === 'ranger' ? fordCredit : car === 'delorean' ? 'DeLorean · auteur du modèle inconnu' : car === 'landcruiser' ? 'Toyota Land Cruiser Troop Carrier · modèle maison' : car === 'barbie' ? NAMES[car].full + ' · modèle maison' : NAMES[car].full + ' · modèle adapté de ' + authors[car] + (authors[car] === 'Little Pancake' ? ' (CC0)' : car === 'hopper' || car === 'nissan' ? ' (Sketchfab)' : ' (Sketchfab), CC BY 4.0');
  }
  showCar();
  const storm = new Sandstorm(scene, fog, daylight);
  const crossing = document.getElementById('crossing')!;
  /** Hidden by the storm: nobody is left behind. */
  const gather = () => {
    if (!hero?.out) return;
    hero.embark();
    if (menu.started) ears.drivetrain.start();
  };
  const leaveWorld = () => storm.blow(randomHour(), async () => {
    gather();
    zombies.clear();
    events.clear();
    leftovers.clear();
    const next = drawWorld();
    terrain.change(next.seed, next.gen);
    events.renew(); // the roads and the places of the new one
    await terrain.ready(TRAVEL_DISTANCE);
    props.reset();
    cover.reset();
    gilbert.begin();
    tracks.clear();
    spray.clear();
    vehicle.arrive();
    events.clear(); // nothing decided on the way
  }, () => hud.arrive());
  /** Elsewhere in the same desert, at the same hour. */
  const travel = (x: number, z: number) => storm.blow(daylight.hour, async () => {
    gather();
    zombies.clear();
    events.clear();
    vehicle.travel(x, z); // the ground loads around it
    await terrain.ready(TRAVEL_DISTANCE);
    world.step(); // the walls only stop something from the next step on
    vehicle.travel(x, z);
    tracks.clear();
    spray.clear();
    events.clear(); // nothing decided on the way
  }, () => {}, HOP);
  const glare = new Glare(scene, (x, z) => terrain.height(x, z));
  const putBack = () => {
    if (hero?.out) return hero.rescue();
    vehicle.reset(); hud.tutorial.rescued(); dirt.wash(); zombies.wash();
  };
  const controls = new Controls({
    reset: putBack,
    recenter: () => { if (hero?.out) hero.recenter(); else follow.recenter(); },
    view: () => { if (!hero?.out) follow.toggle(); },
    newWorld: leaveWorld,
    help: () => openHelp(),
    pause: () => menu.hold(),
    photo: () => openPhoto(),
    horn: () => { if (hero?.out) hero.whistle(); else events.honk(); },
    map: () => openMap(),
    radio: () => { if (!hero?.out) radio?.pick(); },
  }, renderer.domElement, (device) => {
    document.body.classList.toggle('pad', device === 'pad');
    document.body.classList.toggle('touch', device === 'touch');
  });
  document.getElementById('touch-radio')!.hidden = !radio;
  const touchSettings = new TouchSettings(controls.tilt);
  const input = controls.drive;
  const ears = new Ears(vehicle, world, terrain);
  props.onKnock = (material, strength, at) => ears.hit(material, strength, at);
  const audio = new GameAudio(player, (event, data) => journal.event(event, data));
  new Mute(audio);
  const zombies = new Zombies(scene, world, terrain, audio, () => {
    for (const kit of garage.values()) kit.dirt.clearBlood();
  });
  zombies.init(!!bench, vehicle.chassis.translation());
  void zombies.ready.then(() => zombies.loaded ? steps.zombies?.done() : steps.zombies?.fail());
  // The radio makes room for the voices, and stays in the vehicle when Pete walks away.
  let voices = 1, nearness = 1;
  const loudness = () => player?.duck(voices * nearness);
  const events = new Events(scene, world, terrain, debris, zombies, audio, daylight, (share) => { voices = share; loudness(); });
  events.init(!!bench);
  document.querySelector('#new-world')!.addEventListener('click', () => { menu.resume(); leaveWorld(); });
  const hud = new Hud(terrain);
  const gilbert = new Gilbert(scene, world, terrain, debris, spray, events.sound, (kind, strength, at) => ears.hit(kind, strength, at), (lines) => hud.say(lines), (speed) => {
    if (hero?.out) return hero.shove(0, speed, 0);
    const { x, z } = vehicle.chassis.linvel();
    vehicle.chassis.setLinvel({ x, y: speed, z }, true);
  }, (places) => props.clear(places));
  gilbert.begin();
  /** The player, at the wheel or on foot. Without him, in the measures, the vehicle is all there is. */
  const hero = figure && new Hero({
    world, terrain, camera, canvas, controls, follow, props, tracks, spray, sound: events.sound, drivetrain: ears.drivetrain, weather: events.weather, tint: daylight.tint, daylight, zombies, gilbert, weapon, onEscape: () => menu.interrupt(),
  }, vehicle, figure);
  if (hero?.combat) scene.add(...hero.combat.samples);
  /** Pete, when he is out. */
  const walker = () => (hero?.out ? hero : null);
  /** Where the player is: the world lives around this point. The vehicle may be far from it. */
  const focus = () => walker()?.position ?? vehicle.body.position;
  /** ms, until when the picture of a game that waits is drawn again. */
  let drawing = 0;
  const redraw = () => { drawing = performance.now() + STILL_TIME; };
  /** Something covers the game, or not any more. `held`: keys still down, which the game must not take for its own. */
  const settle = (held?: string[]) => {
    const busy = map.isOpen || help.isOpen || photo.isOpen || menu.paused;
    if (busy) hero?.rest();
    controls.paused = busy;
    if (held) controls.release(held);
    if (held && !busy) controls.pad.hush(); // the button that closed it is still down
    audio.hush(busy);
    redraw();
  };
  const map = new WorldMap(hud, () => settle(), travel);
  const openMap = () => {
    if (!menu.started || storm.blowing || radio?.isOpen) return;
    const { x, z } = focus(), there = vehicle.body.position, on = walker();
    map.open(terrain.generator, { x, z, heading: on ? on.heading : vehicle.drawnHeading }, on && { x: there.x, z: there.z });
  };
  onTap(document.getElementById('minimap')!, openMap);
  // The bar of the browser takes a slice of the screen. Not on an iPad, where dragging a finger down leaves the full screen.
  const fillScreen = () => {
    if (!document.body.classList.contains('touch') || document.fullscreenElement || 'standalone' in navigator || matchMedia('(display-mode: fullscreen)').matches) return;
    // Upright, a phone has no room between the two thumbs.
    document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })
      .then(async () => { if (PHONE) await (screen.orientation as ScreenOrientation & { lock?(way: string): Promise<void> }).lock?.('landscape'); }).catch(() => {});
  };
  document.getElementById('play')!.addEventListener('click', () => { touchSettings.wake(); fillScreen(); });
  document.getElementById('resume')!.addEventListener('click', () => { if (menu.started) fillScreen(); });
  const help = new Help((open, held) => {
    settle(held);
    if (!open && menu.paused) document.getElementById('pause-help')!.focus({ preventScroll: true });
  });
  const openHelp = () => {
    if (menu.departing || storm.blowing || radio?.isOpen || map.isOpen) return;
    help.open(menu.started, !!hero?.out);
  };
  const regions = new Regions(terrain);
  // What the photo mode changes, given back when it closes.
  let before = { hour: 0, near: 0, fov: 0, inside: false, reduced: 0, at: new THREE.Vector3(), turn: new THREE.Quaternion() };
  const photo = new Photo((x, z) => terrain.height(x, z), (open, held) => {
    if (!open) {
      camera.position.copy(before.at);
      camera.quaternion.copy(before.turn);
      camera.near = before.near;
      camera.fov = before.fov;
      camera.updateProjectionMatrix();
      follow.inside = before.inside;
      daylight.hour = before.hour;
      landscape.limit(before.reduced);
    }
    settle(held);
    if (!open && menu.paused) document.getElementById('pause-photo')!.focus({ preventScroll: true });
  });
  const openPhoto = () => {
    if (!menu.started || menu.progress < 1 || storm.blowing || radio?.isOpen) return;
    before = { hour: daylight.hour, near: camera.near, fov: camera.fov, inside: follow.inside, reduced: landscape.reduced, at: camera.position.clone(), turn: camera.quaternion.clone() };
    if (follow.inside && !hero?.out) { // nobody photographs a dashboard: from behind the vehicle
      follow.inside = false;
      follow.update(vehicle.body, vehicle.viewHeading, vehicle.speed, 0, 0);
    }
    landscape.limit(0);
    photo.open(camera, focus(), daylight.hour);
  };
  /** The picture alone, larger than the screen and with everything in it. */
  const takePhoto = () => {
    const { innerWidth: w, innerHeight: h } = window, long = Math.max(w, h) * Math.min(window.devicePixelRatio, 2);
    resolution.hold(Math.min(PHOTO.most, renderer.capabilities.maxTextureSize, Math.max(PHOTO.least, long)));
    drawStill(1);
    // At once: the browser forgets the picture at the end of this task.
    canvas.toBlob((blob) => {
      if (!blob) return photo.said('Photo impossible');
      const { x, z } = focus(), place = regions.at(x, z).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const now = new Date(), two = (n: number) => String(n).padStart(2, '0');
      const name = `jpl-${place}-${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}-${two(now.getHours())}${two(now.getMinutes())}${two(now.getSeconds())}.png`;
      void keepPicture(blob, name, document.body.classList.contains('touch')).then((kept) => { if (kept) photo.said('Photo enregistrée'); });
    }, 'image/png');
    resolution.hold(null);
    drawStill();
    photo.blink();
    journal.event('photo');
  };
  const writeView = () => { document.getElementById('pause-view-value')!.textContent = follow.inside ? 'Conducteur' : 'Extérieure'; };
  document.getElementById('pause-view')!.addEventListener('click', () => { follow.toggle(); writeView(); redraw(); });
  document.getElementById('pause-reset')!.addEventListener('click', () => { menu.resume(); putBack(); });
  document.getElementById('pause-help')!.addEventListener('click', () => openHelp());
  document.getElementById('radio-button')!.addEventListener('click', () => menu.resume()); // chosen from the help, over the road
  document.getElementById('pause-photo')!.addEventListener('click', openPhoto);
  document.getElementById('settings')!.addEventListener('input', () => redraw());
  window.addEventListener('resize', () => redraw());
  document.addEventListener('visibilitychange', () => redraw()); // a hidden tab may lose its picture
  for (const id of ['help-button', 'open-help']) document.getElementById(id)!.addEventListener('click', openHelp);
  // What can be done here, in the corner, and beside Pete when it cannot wait.
  const hints = new ControlHints(controls), hintList = new HintList(hints), facts = newFacts();
  const suggest = (upright: number, elapsed: number) => {
    facts.active = controls.enabled && !controls.paused && !storm.blind && !radio?.isOpen;
    facts.teaching = hud.tutorial.teaching && !hero?.out;
    facts.helpless = hud.helpless;
    facts.banner = hud.banner;
    facts.upright = upright > 0.45;
    facts.rushing = vehicle.rushLeft > 0;
    facts.radio = !!radio;
    facts.tuning = radio?.opening ?? 0;
    if (hero) hero.inform(facts, elapsed);
    else facts.pace = Math.abs(vehicle.speed);
    hints.update(facts, elapsed);
    controls.forgetStruck();
    hintList.draw();
    hero?.invite(hints.invitation, elapsed);
  };
  const head = new Head();
  const carousel = new Carousel(cars, car, (id, direction) => void chooseCar(id, direction));
  const entrance = new Entrance(terrain);
  drawIcons();
  const session = new Session();
  const settings = new Settings({
    audio, player, session, resolution, blur: speedBlur, statistics: visits,
    view: { get inside() { return follow.inside; }, toggle: () => follow.toggle() },
    distance: { get value() { return terrain.viewDistance; }, set: setViewDistance },
    handling: { get value() { return vehicle.handling; }, set: (handling) => vehicle.setHandling(handling) },
  });
  const menu = new Menu(controls.pad, carousel, regions, player, settings, () => { journal.event('jouer'); journal.detail(); visits.leave(); if (hero?.out) ears.drivetrain.shutDown(); else ears.drivetrain.start(); }, () => { journal.event('commandes rendues'); session.begin(zombies.kills); controls.enabled = atWheel = true; }, () => { journal.event('retour au menu'); controls.enabled = atWheel = false; }, (paused) => {
    document.getElementById('pause-reset-label')!.textContent = hero?.out ? 'Replacer Pete' : 'Replacer le véhicule';
    writeView();
    if (paused) session.write(zombies.kills);
    document.getElementById('pause-view')!.hidden = !!hero?.out;
    const { x, z } = focus();
    if (paused) menu.locate(x, z, daylight.hour);
    journal.event(paused ? 'pause' : 'reprise');
    settle([]);
  });

  const failed = new Set<Car>();
  const warming = new Set<Car>();
  const stocked = new Set<Car>([car]);
  let stocking = false;
  let afterImage: (() => void)[] = []; // for the vehicles being prepared
  const nextImage = () => new Promise<void>((resolve) => {
    afterImage.push(resolve);
    setTimeout(() => { if (!still()) resolve(); }, 100); // no image comes when the loop is stopped
  });
  /** The game waits in full view. What is drawn aside then has to follow an image: alone, it would wipe out the one on screen. */
  const still = () => photo.isOpen || menu.paused;
  const flushAside = () => {
    const next = afterImage;
    afterImage = [];
    for (const go of next) go();
  };
  const saveData = (navigator as Navigator & {connection?: {saveData?: boolean}}).connection?.saveData;
  const prepared = new Map<Car, Pick<Dressing, 'sketched' | 'done' | 'finished' | 'wear'>>([[car, { sketched: Promise.resolve(), done: Promise.resolve(), finished: true, wear() {} }]]);
  /** Everything the graphics card needs to show a vehicle, a little per image. The others wait for the menu. */
  function prepare(id: Car, { vehicle, mirrors }: Kit) {
    let job = prepared.get(id);
    if (!job) {
      journal.event('compilation des matières', { car: id });
      const pause = () => (id === car ? undefined : yieldToMenu(id)) ?? nextImage();
      job = new Dressing({
        renderer, scene, camera, standIns,
        upload: (texture) => {
          const { width, height } = texture.image as { width?: number; height?: number };
          journal.measure('envoi de texture', () => renderer.initTexture(texture), { car: id, size: `${width}×${height}` }, 2);
        },
        record: (material, shaders, ms) => journal.event('matière prête', { car: id, material, shaders, ms: Math.round(ms) }),
      }, vehicle.body, !!mirrors, pause);
      job.done.then(() => journal.event('véhicule prêt', { car: id }), (error) => console.warn('Préparation', id, error));
      prepared.set(id, job);
    }
    return job;
  }

  async function warm(id: Car) {
    warming.add(id);
    journal.event('préparation', { car: id });
    try {
      const kit = await loadCar(id);
      journal.event('véhicule chargé', { car: id });
      await prepare(id, kit).done;
    } catch (error) {
      // No automatic retry loop on a bad connection. A click can always try again.
      failed.add(id);
      console.warn('Préchargement', id, error);
    } finally {
      warming.delete(id);
    }
  }

  /** The files of the garage, the nearest first, one at a time. */
  function advanceStock() {
    if (stocking) return;
    const far = (id: Car) => { const steps = Math.abs(cars.indexOf(id) - cars.indexOf(car)); return Math.min(steps, cars.length - steps); };
    const [id] = cars.filter((one) => !stocked.has(one)).sort((a, b) => far(a) - far(b));
    if (!id) return;
    stocked.add(id);
    stocking = true;
    stock(`${id}.glb`).catch(() => {}).finally(() => { stocking = false; }); // choosing it will try again
  }

  function advanceGarage() {
    if (bench || saveData || !menu.canPreload || document.hidden) return;
    advanceStock();
    if (!prepared.get(car)!.finished) return; // the one on screen first
    const { aimed } = carousel, idle = (id: Car) => !prepared.has(id) && !warming.has(id) && !failed.has(id);
    const first = aimed && halted.has(aimed) ? aimed : halted.keys().next().value;
    if (aimed && idle(aimed)) void warm(aimed);
    else if (first) release(first);
    else if (!warming.size) {
      // The next one and the one before: the whole garage would fill the memory of the graphics card for nothing.
      const id = [1, -1].map((side) => cars[(cars.indexOf(car) + side + cars.length) % cars.length]).find(idle);
      if (id) void warm(id);
    }
  }

  /** The last choice wins: the vehicle on screen stays until then, and the others never show. */
  async function chooseCar(id: Car, direction: number) {
    if (!menu.canChoose) return;
    carousel.select(id);
    if (id === car) { // back to the one on screen before another was ready
      wanted = undefined;
      carousel.busy(null);
      menu.settle(true);
      return;
    }
    wanted = id;
    carousel.busy(id);
    menu.await();
    release(id);
    journal.event('changement de véhicule', { car: id, prêt: garage.has(id) });
    try {
      const kit = await loadCar(id);
      if (wanted !== id) return;
      const dressing = prepare(id, kit);
      await dressing.sketched;
      if (wanted !== id) return;
      hero?.release();
      kit.vehicle.takeOver(vehicle);
      scene.remove(vehicle.body);
      ({ vehicle, dirt, flames, mirrors, cabin } = kit);
      scene.add(vehicle.body);
      hero?.adopt(vehicle);
      ears.listenTo(vehicle);
      ears.drivetrain.preview();
      car = id;
      showCar();
      dressing.wear(); // after what looks at its own materials
      journal.event('véhicule affiché', { car: id });
      alone = false;
      menuCamera.fit(vehicle.extent);
      menuCamera.turn(direction);
      if (!menu.hurried && !hero?.out) {
        entrance.start(vehicle);
        if (entrance.running) cloud();
      }
      localStorage.setItem(key, car);
      failed.delete(id);
      finish(true);
    } catch (error) {
      console.warn('Changement de véhicule', id, error);
      if (wanted !== id) return;
      carousel.mark(id, true);
      carousel.select(car);
      finish(false);
    }
  }

  function finish(ready: boolean) {
    wanted = undefined;
    carousel.busy(null);
    menu.settle(ready);
  }

  const dust = new THREE.Color();
  const touchSand = () => {
    const { amount, velocity } = vehicle.churn(input);
    const t = vehicle.chassis.translation(), run = vehicle.chassis.linvel();
    const surface = terrain.surface(t.x, t.z, t.y);
    dustColor(surface, dust);
    dirt.spin(vehicle.speed);
    dirt.dry(FIXED_DT);
    // Wet sand gets dark, then heavy, then it is mud. Water runs off a road at once.
    const { wet, rain } = events.weather, { smoothstep } = THREE.MathUtils, dry = 1 - smoothstep(wet, 0.12, 0.7), muddy = smoothstep(wet, 0.3, 0.75) * (1 - surface.asphalt), fast = Math.min(1, Math.abs(vehicle.speed) / 36);
    dirt.rain(events.rain.felt, vehicle.speed, FIXED_DT);
    dust.multiplyScalar(1 - 0.5 * smoothstep(wet, 0.05, 0.6));
    if (!vehicle.airborne) dirt.gather(amount, vehicle.speed, 1 - Math.max(surface.asphalt, surface.rock, 0.6 * surface.salt), dust, FIXED_DT);
    dust.multiplyScalar(0.35 + 0.65 * sunlight.value).multiply(daylight.tint);
    mist.setRGB(0.74, 0.78, 0.82).multiply(daylight.tint);
    const toLeft = new THREE.Vector3(1, 0, 0).applyQuaternion(vehicle.body.quaternion);
    const leaveTracks = !vehicle.pod && (surface.asphalt < 0.7 || input.handbrake || vehicle.sideways > 0.2);
    for (let i = 0; i < 4; i++) {
      const contact = vehicle.contact(i);
      if (render.tracks) tracks.mark(i, leaveTracks ? contact : null);
      if (!contact) continue;
      const at = new THREE.Vector3(contact.x, contact.y, contact.z);
      // The front wheels throw it outward: the flares keep it off the doors.
      const thrown = i < 2 && !vehicle.rider && car !== 'tuktuk' ? velocity.clone().addScaledVector(toLeft, (i === 0 ? 1 : -1) * FRONT_SPRAY) : velocity;
      // Clean pavement throws nothing: only the sand drifted over it (asphalt < 1 there) still flies.
      const share = amount * (i < 2 ? 0.5 : 1.6) * (1 - 0.95 * surface.asphalt);
      spray.emit(at, thrown, share * (0.12 + 0.88 * dry), 0.5 + amount, dust);
      if (muddy > 0.02) spray.emit(at, thrown.clone().multiplyScalar(1.25), (1.6 * share + 0.25 * fast) * muddy, 0.7 + 0.8 * amount, dust, MUD);
      const film = smoothstep(wet, 0.25, 0.8) * fast * (0.3 + 0.7 * surface.asphalt);
      if (film > 0.01) spray.emit(at, haze.set(0.34 * run.x, 0.9 + 2.2 * fast, 0.34 * run.z), film * (i < 2 ? 0.9 : 1.5), 0.7 + 1.1 * fast, mist, WATER);
      if (vehicle.impact > 3 && surface.asphalt < 0.6) spray.emit(at, velocity.clone().setY(1 + vehicle.impact * 0.3), vehicle.impact * 4, 4, dust);
    }
    vehicle.impact = vehicle.bottomed = 0;
  };

  const haze = new THREE.Vector3(), mist = new THREE.Color();
  const sandAt = (x: number, z: number) => {
    const surface = terrain.surface(x, z);
    dustColor(surface, dust).multiplyScalar(0.35 + 0.65 * terrain.sunlight(x, z)).multiply(daylight.tint);
    return 1 - 0.8 * Math.max(surface.asphalt, surface.rock);
  };

  /** Where a vehicle leaves its place to the next one. */
  const cloud = () => {
    const { min, max } = vehicle.extent;
    const { position, quaternion } = vehicle.body;
    const loose = sandAt(position.x, position.z);
    for (let i = 0; i < 90; i++) {
      const at = new THREE.Vector3(THREE.MathUtils.lerp(min.x, max.x, Math.random()), 0, THREE.MathUtils.lerp(min.z, max.z, Math.random()));
      const out = at.clone().normalize().multiplyScalar(1.5).setY(1.2 + 1.6 * Math.random());
      spray.emit(at.applyQuaternion(quaternion).add(position), out.applyQuaternion(quaternion), loose, 0.8, dust);
    }
  };

  /** Thrown by the wheels of a vehicle rolling to its place. */
  const trail = (dt: number) => {
    if (!entrance.speed || vehicle.pod) return;
    const { position, quaternion } = vehicle.body;
    const loose = sandAt(position.x, position.z);
    const back = new THREE.Vector3(0, 0.8, -0.15 * entrance.speed).applyQuaternion(quaternion);
    for (const { x, z } of vehicle.connections.slice(2)) {
      spray.emit(new THREE.Vector3(x, 0, z).applyQuaternion(quaternion).add(position), back, 9 * entrance.speed * loose * dt, 0.7, dust);
    }
  };

  /** Sand carried by the wind around the parked truck. */
  let puffs = 0;
  const breeze = (dt: number) => {
    if (!render.wind) return;
    const { x, z } = focus(), { direction, gust } = events.weather;
    for (puffs += BREEZE.rate * dt; puffs >= 1; puffs--) {
      const px = x + (Math.random() * 2 - 1) * BREEZE.reach - direction.x * 5;
      const pz = z + (Math.random() * 2 - 1) * BREEZE.reach - direction.y * 5;
      const surface = terrain.surface(px, pz);
      if (Math.random() < surface.rock + surface.salt + surface.asphalt + surface.mud) continue;
      dustColor(surface, dust).multiplyScalar(0.35 + 0.65 * terrain.sunlight(px, pz)).multiply(daylight.tint);
      const speed = BREEZE.speed * gustAt(px, pz) * gust * (0.9 + 0.4 * Math.random());
      spray.drift(new THREE.Vector3(px, terrain.height(px, pz), pz), new THREE.Vector3(direction.x * speed, 0.1, direction.y * speed), dust);
    }
  };

  let ride: Ride | null = null;
  let alone = false; // in the menu: around Pete, too far from his vehicle to see both
  const step = () => {
    ride?.place(vehicle);
    perf.time('physics.vehicle', () => { if (hero) hero.step(input, FIXED_DT); else vehicle.update(input, FIXED_DT); });
    if (zombies.enabled) perf.time('physics.zombies', () => zombies.before(vehicle));
    perf.time('physics.rapier', () => world.step(ears.events));
    vehicle.capture();
    hero?.after(FIXED_DT);
    ears.step(input, FIXED_DT);
    if (!hero?.parked.asleep) perf.time('physics.sand', touchSand);
    const on = walker(), { x, z } = on?.position ?? vehicle.chassis.translation();
    debris.capture(x, z);
    perf.time('physics.props', () => props.step(vehicle));
    perf.time('physics.gilbert', () => gilbert.step(vehicle, events.field.honked, menu.started && !storm.blind, FIXED_DT, on));
    if (menu.started && zombies.enabled) perf.time('physics.zombies', () => zombies.step(vehicle, dirt, FIXED_DT, on));
  };

  let last: number | null = null;
  let lastTime = 0;
  let acc = 0;
  let pace = 1;
  let wasRunning = false;
  const prepareView = (eye: THREE.Camera) => {
    eye.updateWorldMatrix(true, false);
    if (render.cullProps) props.aim(eye);
    if (render.terrainVariants) terrain.aim(eye);
  };
  /** What the eye sees, once everything has its place. */
  const present = (seated: boolean, blur: number, cut: boolean, scale = resolution.scale) => {
    perf.time('cull', () => prepareView(camera));
    storm.aim(seated);
    reconstruction?.begin(renderer, scale, camera, terrain.generator, cut);
    perf.pass('scene', () => renderer.render(scene, camera));
    if (reconstruction) perf.pass('upscale', () => reconstruction.present(renderer, camera));
    if (blur > 0.01) perf.pass('blur', () => speedBlur.render(renderer, blur));
  };
  const drawMirrors = (pixels: number) => mirrors?.update(renderer, scene, camera, true, (eye, height) => {
    if (eye !== camera) prepareView(eye);
    glare.hidden = eye !== camera;
    spray.aim(eye, eye === camera ? pixels : height);
    storm.aim(eye === camera);
  });

  /** The game as it stands, seen from elsewhere, at another hour or with other settings: no time goes by. */
  const drawStill = (scale = resolution.scale) => {
    const on = walker(), { x, z } = focus(), taking = photo.isOpen;
    const inside = follow.inside && !on, seated = inside && menu.progress > 0.6, person = vehicle.rider ?? vehicle.driver;
    if (person) person.visible = !seated && !on;
    vehicle.clearWindows(seated);
    document.body.classList.toggle('cockpit', seated);
    if (taking) {
      photo.place(camera);
      daylight.hour = photo.hour;
    } else if (!on && menu.progress >= 1) {
      if (inside) follow.ride(vehicle.pod?.seat ?? vehicle.shell, head, vehicle.viewHeading - vehicle.drawnHeading, vehicle.speed, vehicle.boostLevel, 0);
      else follow.update(vehicle.body, vehicle.viewHeading, vehicle.speed, vehicle.boostLevel, 0);
    }
    daylight.update(0, focus());
    vehicle.lights.night = Math.max(daylight.night, events.weather.gloom);
    vehicle.lights.update(1); // s, the time to come on or go out
    flames?.update(vehicle.boostLevel, daylight.night, 0);
    glare.update(camera, vehicle.body, seated, 1); // at once
    const pixels = reconstruction ? Math.floor(renderer.domElement.height * scale) : renderer.domElement.height, away = camera.position.distanceTo(vehicle.body.position);
    terrain.follow(x, z, undefined, { away: on ? camera.position.distanceTo(on.position) : away, lines: pixels });
    terrain.generator.atlas.prepare(x, z, 4);
    props.update(x, z);
    leftovers.update(x, z);
    cover.update(camera.position.x, camera.position.z);
    if (zombies.enabled) zombies.look(camera, seated && render.mirrors && !!mirrors);
    events.field.shake = 0;
    events.update(0, vehicle, camera, true, inside, on);
    daylight.place(terrain.generator.biomesAt(camera.position.x, camera.position.z));
    daylight.cover(events.weather);
    plumes.update(camera.position, events.weather);
    fog.far = Math.max(Math.max(terrain.loadedDistance * clearness(camera.position.x, camera.position.z), 300) * events.weather.sight - 10, HAZE.least);
    fog.near = Math.min(HAZE.near, HAZE.share * fog.far);
    terrain.skyline?.update(0, x, z, terrain.loadedDistance, (fog.far + 10) / (terrain.viewDistance * clearness(camera.position.x, camera.position.z)));
    const truck = vehicle.body.position;
    sunlight.value = terrain.sunlight(truck.x, truck.z) * cloudShade(truck.x, truck.z);
    spray.update(0, camera, pixels, vehicle.body);
    detail.update(seated ? 0 : (away - vehicle.extent.getSize(new THREE.Vector3()).length() / 2) * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / pixels);
    if (zombies.enabled) zombies.draw(camera, 0);
    if (seated && render.mirrors) drawMirrors(pixels);
    else mirrors?.update(renderer, scene, camera, false, () => {});
    present(seated, seated || on || taking ? 0 : speedBlur.strength(vehicle.boostLevel, vehicle.speed), true, scale);
  };

  let tick = 0;
  /** The environment lab, when it is open: it has the last word on the camera. */
  let labFrame: ((dt: number) => void) | null = null;
  const frame = (now: number) => {
    const real = last === null ? 0 : (now - last) / 1000;
    const elapsed = bench ? FIXED_DT : THREE.MathUtils.clamp(real, 0, MAX_LATE);
    last = now;
    if (map.isOpen) { // everything waits behind it, as it was
      controls.poll();
      map.update(controls.pad, Math.min(real, 0.1));
      return;
    }
    if (help.isOpen) {
      controls.poll();
      help.update(controls.pad);
      return;
    }
    if (still()) {
      controls.poll();
      if (!photo.isOpen) menu.wait();
      else if (photo.update(controls.pad, Math.min(real, 0.1))) redraw();
      // Only while something changes: a picture that stands still costs nothing. Closed just now: the game draws the next one.
      if (still() && (now < drawing || terrain.ordered || terrain.waiting || afterImage.length)) {
        drawStill();
        flushAside();
      }
      if (photo.isOpen && photo.wanted) {
        photo.wanted = false;
        takePhoto();
      }
      return;
    }
    if (!perf.frame(real)) return;
    ride?.begin(real, elapsed);
    resolution.update(real);
    if (bench) {
      // Replay one fixed simulation step per image even when a variant is much slower.
      tick++;
      input.throttle = bench.scene === 'drive' || bench.scene === 'cabin' ? 1 : 0;
      input.handbrake = !input.throttle;
      if (bench.scene === 'storm' && tick % 300 === 1) storm.blow(daylight.hour, async () => {}, () => {});
    } else if (ride) ride.hold(input);
    else controls.poll();
    const { look, zoom } = controls.pad;
    if (menu.started && !(hero?.out && !radio?.isOpen)) radio?.update(controls.radio, look, zoom, elapsed);
    const tuning = radio?.isOpen ?? false;
    hero?.control(menu.started && controls.enabled && !tuning && !storm.blind, elapsed);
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
    hero?.sync(alpha, dt);
    const on = walker();
    entrance.update(vehicle, elapsed);
    debris.sync(alpha);
    perf.time('gilbert', () => { gilbert.sync(alpha); gilbert.update(camera.position); });
    const { x, z } = focus();
    menu.update(x, z, daylight.hour, elapsed);
    const driving = menu.progress >= 1;
    if (driving && menu.started && !on) session.drive(vehicle.speed, dt, real);
    const inside = follow.inside && !on;
    const idle = tuning || !menu.started;
    if (!on) {
      follow.steer(idle ? { x: 0, y: 0 } : controls.look, idle ? 0 : zoom, elapsed);
      const pinch = controls.touch.takePinch();
      if (!idle && pinch !== 1) follow.zoom(pinch);
    }
    const seated = inside && menu.progress > 0.6;
    const person = vehicle.rider ?? vehicle.driver;
    if (person) person.visible = !seated && !on; // on the vehicle in the menu too
    vehicle.clearWindows(seated);
    document.body.classList.toggle('cockpit', seated);
    if (on) on.shoot(dt);
    else if (inside) follow.ride(vehicle.pod?.seat ?? vehicle.shell, head, vehicle.viewHeading - vehicle.drawnHeading, vehicle.speed, vehicle.boostLevel, dt);
    else follow.update(vehicle.body, vehicle.viewHeading, vehicle.speed, vehicle.boostLevel, dt);
    if (!on) hero?.shoot(dt); // on the way from the walker to the driver
    if (!driving) {
      const far = !!on && on.position.distanceTo(vehicle.body.position) > TOGETHER;
      if (far !== alone) { alone = far; menuCamera.fit(far ? STANDING : vehicle.extent); }
      if (on) menuCamera.update(far ? on.position : entrance.home, on.aim, menu.progress, elapsed);
      else if (inside) menuCamera.enter(vehicle.body, entrance.home, menu.progress, elapsed);
      else menuCamera.update(entrance.home, follow.look, menu.progress, elapsed);
      breeze(dt);
      trail(elapsed);
    }
    advanceWind(dt, events.weather.direction, render.wind ? (events.enabled ? events.weather.gust : 1) : 0, on ? 0 : vehicle.speed);
    if (ears.drivetrain.running !== wasRunning) {
      wasRunning = ears.drivetrain.running;
      if (wasRunning) vehicle.lean.shudder();
    }
    const { telemetry, hits } = ears.listen(input, camera, elapsed, !!on, seated);
    audio.update(telemetry, hits);
    const gear = vehicle.speed < -0.5 || (input.reverse > 0 && vehicle.speed < 1) ? 'R' : String(ears.drivetrain.gear);
    if (inside) cabin?.update({ speed: vehicle.speed, rpm: ears.drivetrain.rpm, gear, hour: daylight.hour });
    const rough = Math.min(1, telemetry.speed / 40) * telemetry.contact * (0.1 + 0.25 * telemetry.gravel + 0.1 * telemetry.firm);
    head.update(vehicle.felt, rough * 3 + 0.5 * vehicle.boostLevel, ears.drivetrain.rpm / MOTORS[vehicle.car].redline, dt);
    const jolt = hero?.takeJolt() ?? 0;
    if (on) controls.rumble(jolt, 0, dt);
    else controls.rumble(Math.max(jolt, ...hits.map((hit) => hit.strength)), rough + 0.35 * telemetry.slide * telemetry.contact + 0.4 * telemetry.boost, dt);
    const near = Math.round((hero?.radio ?? 1) * 25) / 25;
    if (near !== nearness) { nearness = near; loudness(); }
    perf.pass('daylight', () => daylight.update(dt, focus()));
    vehicle.lights.night = Math.max(daylight.night, events.weather.gloom);
    flames?.update(vehicle.boostLevel, daylight.night, dt);
    glare.update(camera, vehicle.body, inside && driving, dt);
    const pixels = reconstruction ? Math.floor(renderer.domElement.height * resolution.scale) : renderer.domElement.height, away = camera.position.distanceTo(vehicle.body.position);
    const eye = { away: on ? camera.position.distanceTo(on.position) : away, lines: pixels };
    perf.time('terrain', () => terrain.follow(x, z, on ? on.velocity : vehicle.chassis.linvel(), eye));
    perf.time('roads', () => terrain.generator.atlas.prepare(x, z, menu.started ? 1 : 4)); // ms: the menu leaves more time than the road
    perf.time('props', () => { props.update(x, z); leftovers.update(x, z); cover.update(camera.position.x, camera.position.z); });
    // The hordes hand in their pictures during the events: those out of the image are left out.
    if (zombies.enabled && menu.started) zombies.look(camera, seated && render.mirrors && !!mirrors);
    perf.time('events', () => events.update(dt, vehicle, camera, menu.started && !storm.blind, inside, on));
    daylight.place(terrain.generator.biomesAt(camera.position.x, camera.position.z));
    daylight.cover(events.weather);
    plumes.update(camera.position, events.weather);
    storm.veil = events.weather.storm;
    // The haze hides what is not loaded yet, and draws back as the desert comes in.
    const clear = Math.max(Math.max(terrain.loadedDistance * clearness(camera.position.x, camera.position.z), 300) * events.weather.sight - 10, HAZE.least);
    fog.far = clear < fog.far ? clear : Math.min(clear, fog.far + 500 * dt);
    // While blind, the storm advances the sky and can redraw reflections.
    if (storm.blind) perf.pass('storm', () => storm.update(elapsed));
    else storm.update(elapsed);
    // Beginning beyond its end, it would hide what is close and show what is far.
    fog.near = Math.min(HAZE.near, HAZE.share * fog.far);
    crossing.hidden = !storm.blind;
    terrain.skyline?.update(dt, x, z, terrain.loadedDistance, (fog.far + 10) / (terrain.viewDistance * clearness(camera.position.x, camera.position.z)));
    const truck = vehicle.body.position;
    sunlight.value += (terrain.sunlight(truck.x, truck.z) * cloudShade(truck.x, truck.z) - sunlight.value) * (1 - Math.exp(-10 * dt));
    spray.update(dt, camera, pixels, vehicle.body);
    const outside = away - vehicle.extent.getSize(new THREE.Vector3()).length() / 2;
    detail.update(seated ? 0 : outside * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / pixels);
    if (render.tracks) perf.pass('tracks', () => tracks.render(renderer, x, z, dt, events.weather, terrain));

    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(vehicle.body.quaternion);
    if (!menu.started) hud.prepare(x, z);
    if (menu.started && !storm.blind) perf.time('hud', () => hud.update({
      hour: daylight.hour,
      x, z, view: on ? on.view : vehicle.viewHeading, heading: on ? on.heading : vehicle.drawnHeading,
      speed: on ? Math.hypot(on.velocity.x, on.velocity.z) : vehicle.speed, rpm: ears.drivetrain.rpm, redline: MOTORS[vehicle.car].redline, gear,
      upright: on ? 1 : up.y,
      drifting: !on && vehicle.drifting, slip: vehicle.slipAngle, airborne: !on && vehicle.airborne,
      input,
      driving: !on && (vehicle.boosting || input.throttle > 0 || input.reverse > 0),
      boosting: !on && vehicle.boosting,
      mega: on ? 0 : vehicle.megaLeft,
      rush: on ? 0 : vehicle.rushLeft,
      parked: on ? truck : null,
      kills: zombies.enabled ? zombies.kills : null,
      listed: hints.listed,
    }, dt));
    if (menu.started) perf.time('hints', () => suggest(up.y, elapsed));
    if (zombies.enabled) {
      zombies.group.visible = menu.started;
      if (menu.started) perf.time('zombies', () => zombies.draw(camera, dt));
    }
    if (seated && render.mirrors) perf.pass('mirrors', () => drawMirrors(pixels));
    else mirrors?.update(renderer, scene, camera, false, () => {});
    labFrame?.(elapsed);
    present(seated, seated || on ? 0 : speedBlur.strength(vehicle.boostLevel, vehicle.speed), storm.blind || elapsed > 0.15); // the blur would smear the dashboard
    flushAside();
    advanceGarage();
    ride?.end();
  };

  // Wait for the whole view, otherwise the first seconds show the desert popping up.
  const showTerrain = () => { const { done, total } = terrain.progress(); steps.terrain.set(done, total); };
  const waiting = setInterval(() => { terrain.follow(0, 0); showTerrain(); }, 16);
  const samples = siteSamples();
  let extras: THREE.Object3D[] = [];
  // The ground keeps the processor's other cores busy, the materials the graphics driver: both at once.
  await Promise.all([
    terrain.ready(bench || rules ? terrain.viewDistance : undefined).then(() => {
      clearInterval(waiting);
      showTerrain();
      steps.terrain.done();
    }),
    zombies.ready.then(() => {
      extras = [terrain.samples(), samples.root, kitSamples(), props.samples(), cover.samples(), pileSamples(), zombies.samples(), events.samples(), standIns.samples];
      return compile(renderer, scene, camera, extras, steps.materials);
    }),
    bench || rules ? garage.get(car)!.detail!.ready : null, // the same triangles for every run
  ]);
  await warmUp(renderer, scene, camera, extras, steps.display);
  void events.guests.then(() => warmUp(renderer, scene, camera, [kitSamples()]));
  zombies.onLoad = () => { void warmUp(renderer, scene, camera, [zombies.samples()]); };
  samples.dispose();
  for (let i = 0; i < 90; i++) step(); // settled on its wheels before anybody looks
  ears.silence();
  spray.clear();
  vehicle.sync(1);
  if (render.mirrors) mirrors?.warmUp(renderer, scene);
  if (speedBlur.enabled) speedBlur.render(renderer, 0);
  if (render.tracks) tracks.warmUp(renderer);
  reconstruction?.warmUp(renderer, camera);
  const menuCamera = new MenuCamera(camera, (x, z) => terrain.height(x, z), vehicle.drawnHeading);
  menuCamera.fit(vehicle.extent);
  menuCamera.settle();
  void tidyModels().catch(() => {});
  // The game starts with the shaders that draw everything, and takes the lighter ones when the card has them.
  let lighter: Promise<void> = Promise.resolve();
  const lighten = (kind: Spare, pause: () => Promise<void>) => {
    lighter = lighter.then(() => prepareAside(renderer, scene, camera, terrain.spares(kind), pause)).then(() => terrain.adopt(kind)).catch((error) => console.warn('Lighter ground', kind, error));
    return lighter;
  };
  if (bench || rules) for (const kind of render.stones ? ['lean'] as const : ['lean', 'bare'] as const) await lighten(kind, async () => {});
  if (rules) {
    ride = new Ride(terrain, renderer, rules);
    perf.onFrame = (ms, js, gpu) => {
      journal.frame(ms, js, gpu);
      ride!.record(ms, js, gpu);
    };
    if (!render.vehicle) hide(vehicle.body);
    await ride.prepare();
  }
  if (bench || rules) {
    reveal(() => {});
    follow.inside = bench?.scene === 'cabin';
    fog.far = terrain.viewDistance - 10;
    menu.play();
    menu.update(0, 0, daylight.hour, 10);
  }
  describe = () => ({
    phase: menu.departing ? 'départ' : menu.started ? (hero?.out ? 'à pied' : 'conduite') : menu.progress > 0 ? 'retour au menu' : 'menu',
    car, state: hero?.state ?? 'driving', speed: Math.round(vehicle.speed * 3.6), view: follow.inside ? 'intérieur' : 'extérieur',
    garage: garage.size, warming: warming.size > 0 || !prepared.get(car)!.finished, chunksPending: terrain.ordered, chunksInstalled: terrain.installed.chunks, sitesInstalled: terrain.installed.sites, scale: perf.scale, hidden: document.hidden,
  });
  renderer.setAnimationLoop(frame);
  if (!bench && !rules) {
    // The first real images still freeze a little, and so does the first drawing of the driving display by the
    // browser: both stay behind the loading screen.
    document.body.classList.add('rehearsal');
    const settle = hud.rehearse(vehicle.body.position.x, vehicle.body.position.z);
    for (let i = 0; i < 6 && !document.hidden; i++) await new Promise((resolve) => requestAnimationFrame(resolve));
    settle();
    document.body.classList.remove('rehearsal');
    void lighten('lean', nextImage);
    let asked = false;
    landscape.onBare = () => {
      if (!asked) void lighten('bare', nextImage);
      asked = true;
    };
    if (!render.stones) landscape.onBare();
    reveal(() => { menu.open(); visits.open(renderer); });
    const garageStrip = document.getElementById('garage')!;
    const upright = matchMedia('(max-width: 600px) and (orientation: portrait)');
    const logo = document.getElementById('logo')!, play = document.getElementById('play')!;
    const measure = () => {
      if (!garageStrip.offsetHeight) return;
      // On a phone held upright, the vehicle stands between the title and the buttons.
      const top = upright.matches ? logo.getBoundingClientRect().bottom : 0, bottom = upright.matches ? innerHeight - play.getBoundingClientRect().top : garageStrip.offsetHeight;
      menuCamera.covered = (bottom - top) / innerHeight;
    };
    measure();
    new ResizeObserver(measure).observe(garageStrip);
    window.addEventListener('resize', measure);
  }

  // Hooks for automated checks (headless browser).
  (window as unknown as { __game: unknown }).__game = { render, session, landscape, hero, map, help, photo, hints, facts, clearness, garage, carousel, entrance, menuCamera, get preparing() { return halted.size; }, get warming() { return warming.size > 0 || !prepared.get(car)!.finished; }, journal, visits, zombies, events, storm, get cabin() { return cabin; }, head, get mirrors() { return mirrors; }, glare, menu, daylight, get vehicle() { return vehicle; }, get detail() { return detail; }, get dirt() { return dirt; }, controls, input, world, camera, renderer, frame, terrain, tracks, perf, resolution, follow, ears, audio, hud, get flames() { return flames; }, speedBlur, props, gilbert, debris, leftovers, scene, radio, player, RAPIER, look: { names: Object.keys(LOOKS), name: lookName, get value() { return look; }, set: setLook, use: (name: string) => { if (Object.hasOwn(LOOKS, name)) setLook(LOOKS[name]); } } };
  if (LAB) labFrame = (await import('./environment-lab')).open((window as unknown as { __game: Parameters<typeof import('./environment-lab').open>[0] }).__game);
}

main().catch((err) => {
  console.error(err);
  failLoading(err.message ?? err);
});
