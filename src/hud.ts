import { type Site, SITE_NAMES } from './atlas';
import { bearing, Compass, formatDistance, type Mark } from './compass';
import { Help } from './help';
import { Minimap } from './minimap';
import { Mission } from './mission';
import { Offroad, type OffroadState } from './offroad';
import { Regions } from './regions';
import { Speedometer } from './speedometer';
import { Surroundings } from './surroundings';
import type { Terrain } from './terrain';

const TITLE_TIME = 3.2; // s
const TITLE_GAP = 150; // s between two big titles, regions go by fast
const ACTIONS_TIME = 6; // s without touching the mouse or the keyboard shortcuts
const ARRIVED_TIME = 3; // s the reached place stays written before the next one
const RESULT_TIME = 1.4; // s a finished jump or drift stays on screen

export interface HudState extends OffroadState {
  hour: number;
  x: number;
  z: number;
  view: number; // rad, direction shown upward on the map
  heading: number; // rad, where the truck points
  speed: number; // m/s, negative in reverse
  rpm: number;
  gear: string;
  upright: number; // 1 = on its wheels, -1 = on its roof
  drifting: boolean;
  slip: number; // rad, nose on the left of the path when positive
  driving: boolean; // a pedal is pressed
  mega: number; // s left of the stronger boost
  kills: number | null; // monsters run over, null without monsters
}

const $ = <T extends HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!;

/** Write only what changed: the browser then has nothing to lay out on most frames. */
function setText(element: HTMLElement, text: string): boolean {
  if (element.textContent === text) return false;
  element.textContent = text;
  return true;
}

/** By steps of five minutes: the minutes of the game fly by. */
export const clock = (hour: number) => {
  const minutes = Math.floor((hour * 60) / 5) * 5;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
};
const decimal = (n: number) => n.toFixed(1).replace('.', ',');
const count = new Intl.NumberFormat('fr');
const degrees = (rad: number) => `${Math.round((rad * 180) / Math.PI) || 0}°`.replace('-', '−');

export class Hud {
  readonly help = new Help();
  private readonly compass = new Compass($<HTMLCanvasElement>('compass'));
  private readonly minimap: Minimap;
  private readonly surroundings = new Surroundings();
  private readonly regions: Regions;
  private readonly mission: Mission;
  private arrived = { name: '', left: 0 };
  private readonly speedometer = new Speedometer($('speedometer'));
  private readonly offroad = new Offroad();
  private readonly discovered = new Set<string>();
  private kills = -1;
  private quiet = 0;
  private region = '';
  private titleLeft = 0;
  private sinceTitle = Infinity;
  private still = 0;
  private stuck = 0;
  private air = { time: 0, left: 0 };
  private drift = { time: 0, left: 0, angle: 0 };

  constructor(private readonly terrain: Terrain) {
    this.minimap = new Minimap($<HTMLCanvasElement>('minimap'), $('scale'), terrain);
    this.regions = new Regions(terrain);
    this.mission = new Mission(terrain);
    $('help-button').addEventListener('click', () => this.help.toggle());
    window.addEventListener('pointermove', () => { this.quiet = 0; });
    window.addEventListener('keydown', (e) => { if (e.code === 'Tab') this.quiet = 0; });
  }

  /** Where to go: the map shows it, and changes it. */
  get goal(): Site | null { return this.mission.target; }
  choose(site: Site): void { this.mission.choose(site); }

  /** Another desert: its name is announced again. */
  arrive(): void {
    this.discovered.clear();
    this.region = '';
    this.sinceTitle = Infinity;
    this.arrived.left = 0;
  }

  /** Everything drawn for the first time, under the loading screen. Returns what puts it back. */
  rehearse(x: number, z: number): () => void {
    this.speedometer.update(0, 0, 'N');
    this.compass.draw(0, []);
    this.minimap.prepare(x, z, true);
    this.minimap.update(x, z, 0, 0, 0, 1, null);
    setText($('title-name'), this.regions.at(x, z));
    $('title').hidden = false;
    return () => { $('title').hidden = true; };
  }

  /** Once per menu frame. */
  prepare(x: number, z: number): void {
    this.minimap.prepare(x, z);
  }

  update(s: HudState, dt: number): void {
    this.speedometer.update(s.speed, s.rpm, s.gear);
    this.offroad.update(s, dt);
    this.navigation(s, dt);
    this.tricks(s, dt);
    this.score(s.kills);

    this.quiet = this.help.full ? 0 : this.quiet + dt;
    $('actions').hidden = this.quiet > ACTIONS_TIME;

    const stopped = Math.abs(s.speed) < 0.5;
    this.still = stopped && !s.driving ? this.still + dt : 0;
    document.body.classList.toggle('parked', this.still > 3);
    const helpless = s.upright < 0.45 || (stopped && s.driving);
    this.stuck = helpless && !s.airborne ? this.stuck + dt : 0;
    $('rescue').hidden = this.stuck < (s.upright < 0.45 ? 0.8 : 2);
  }

  private score(kills: number | null): void {
    $('kills').hidden = kills === null;
    if (kills === null || kills === this.kills) return;
    const more = this.kills >= 0;
    this.kills = kills;
    setText($('kills-value'), count.format(kills));
    if (more && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      $('kills').getAnimations().forEach((one) => one.cancel());
      $('kills').animate([{ scale: 1.35, color: 'var(--red)' }, { scale: 1 }], { duration: 260, easing: 'ease-out' });
    }
  }

  private navigation(s: HudState, dt: number): void {
    const home = Math.hypot(s.x, s.z);
    const sights: Mark[] = home > 60 ? [{ sight: 'start', bearing: bearing(-s.x, -s.z), distance: home }] : [];
    const reached = this.mission.update(s.x, s.z);
    if (reached) this.arrived = { name: SITE_NAMES[reached.kind], left: ARRIVED_TIME };
    this.arrived.left -= dt;
    const goal = this.mission.target;
    this.surroundings.update(this.terrain.generator, s.x, s.z, dt);
    for (const { kind, x, z } of this.surroundings.places) {
      if (goal && Math.hypot(goal.x - x, goal.z - z) < 1) continue; // it has its own mark
      const [dx, dz] = [x - s.x, z - s.z];
      sights.push({ sight: kind, bearing: bearing(dx, dz), distance: Math.hypot(dx, dz) });
    }
    if (goal) {
      const [dx, dz] = [goal.x - s.x, goal.z - s.z];
      const distance = Math.hypot(dx, dz);
      sights.push({ sight: 'goal', bearing: bearing(dx, dz), distance, pinned: true });
      setText($('mission'), this.arrived.left > 0 ? `Arrivé · ${this.arrived.name}` : `${SITE_NAMES[goal.kind]} · ${formatDistance(distance)}`);
    }
    $('mission').hidden = !goal;
    this.compass.draw(bearing(Math.sin(s.view), Math.cos(s.view)), sights.sort((a, b) => a.distance - b.distance));
    this.minimap.update(s.x, s.z, s.view, s.heading, s.speed, dt, goal);

    const region = this.regions.at(s.x, s.z);
    this.sinceTitle += dt;
    if (region !== this.region) {
      this.region = region;
      setText($('region'), region);
      // Sites only change the corner. A new region gets the big title only if the last one is old.
      const site = this.terrain.generator.atlas.nearby(s.x, s.z);
      const fresh = !this.discovered.has(region);
      this.discovered.add(region);
      if (!site && fresh && this.sinceTitle > TITLE_GAP && this.titleLeft <= 0) {
        this.sinceTitle = 0;
        setText($('title-name'), region);
        $('title').hidden = false;
        $('place').hidden = true; // the big title speaks first
        this.titleLeft = TITLE_TIME;
      }
    }
    if (this.titleLeft > 0) {
      this.titleLeft -= dt;
      if (this.titleLeft <= 0) {
        $('place').hidden = false;
        this.settleTitle();
      }
    }
    setText($('details'), home > 60 ? `${clock(s.hour)} · ${formatDistance(home)} du départ` : clock(s.hour));
  }

  /** The big title flies to the corner where the name of the region stays. */
  private settleTitle(): void {
    const name = $('title-name');
    const from = name.getBoundingClientRect();
    const to = $('region').getBoundingClientRect();
    $('title').hidden = true;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !from.width) return;
    name.animate([
      { transform: 'none' },
      { transform: `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.height / from.height})` },
    ], { duration: 600, easing: 'cubic-bezier(0.6, 0, 0.2, 1)' });
  }

  private tricks(s: HudState, dt: number): void {
    const { air, drift } = this;
    if (s.airborne) {
      if (air.left > 0) air.time = air.left = 0;
      air.time += dt;
    } else if (air.time > 0 && air.left <= 0) air.left = RESULT_TIME;
    if (!s.airborne && air.left > 0 && (air.left -= dt) <= 0) air.time = 0;
    const flying = air.time > 0.45;
    $('air').hidden = !flying;
    if (flying) setText($('air-value'), `${decimal(air.time)} s`);
    $('air').classList.toggle('done', !s.airborne);

    if (s.drifting) {
      if (drift.left > 0) drift.time = drift.left = drift.angle = 0;
      drift.time += dt;
      drift.angle = Math.abs(s.slip);
    } else if (drift.time > 0 && drift.left <= 0) drift.left = RESULT_TIME;
    if (!s.drifting && drift.left > 0 && (drift.left -= dt) <= 0) drift.time = 0;
    const sliding = drift.time > 0.35;
    $('drift').hidden = !sliding;
    if (s.drifting) $('drift-needle').setAttribute('transform', `rotate(${((-s.slip * 180) / Math.PI).toFixed(1)})`);
    if (sliding) setText($('drift-value'), s.drifting ? degrees(drift.angle) : `${decimal(drift.time)} s`);
    $('drift').classList.toggle('done', !s.drifting);

    $('mega').hidden = s.mega <= 0;
    if (s.mega > 0) setText($('mega-value'), `${Math.ceil(s.mega)} s`);
  }
}
