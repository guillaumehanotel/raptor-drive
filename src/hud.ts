import { type Site, SITE_NAMES } from './atlas';
import { bearing, Compass, formatDistance, type Mark } from './compass';
import { Discoveries, UNKNOWN } from './discovery';
import type { DriveInput } from './input';
import type { Trip } from './journeys';
import { Minimap } from './minimap';
import { Mission } from './mission';
import { Regions } from './regions';
import { Speedometer } from './speedometer';
import { Surroundings } from './surroundings';
import { setAttribute, setHidden, setText } from './svg';
import type { Terrain } from './terrain';
import { Tutorial } from './tutorial';

const TITLE_TIME = 3.2; // s
const TITLE_GAP = 150; // s between two big titles, regions go by fast
const NEWS_TIME = 3; // s the place just found or reached stays written
const SUGGEST_KEY = 'raptor-drive:destination';
const KILL_TIME = 1800; // ms the count stays on a touch screen
const BANNER_TIME = 6; // s « Replacer le véhicule » stays in the middle, then the list of the commands has it
const BESIDE = 12; // m, closer than that the vehicle needs no mark
const RESULT_TIME = 1.4; // s a finished jump or drift stays on screen

export interface HudState {
  hour: number;
  x: number;
  z: number;
  view: number; // rad, direction shown upward on the map
  heading: number; // rad, where the truck points
  speed: number; // m/s, negative in reverse
  rpm: number;
  redline: number; // rpm
  gear: string;
  upright: number; // 1 = on its wheels, -1 = on its roof
  drifting: boolean;
  slip: number; // rad, nose on the left of the path when positive
  airborne: boolean;
  input: DriveInput;
  driving: boolean; // a pedal is pressed
  boosting: boolean;
  mega: number; // s left of the stronger boost
  rush: number; // s left of the speed of an arch
  kills: number | null; // monsters run over, null without monsters
  parked: { x: number; z: number } | null; // the vehicle, when Pete is on foot
  listed: boolean; // the list of the commands is on the screen
}

const $ = <T extends HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!;

/** By steps of five minutes: the minutes of the game fly by. */
export const clock = (hour: number) => {
  const minutes = Math.floor((hour * 60) / 5) * 5;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
};
const decimal = (n: number) => n.toFixed(1).replace('.', ',');
const count = new Intl.NumberFormat('fr');
const degrees = (rad: number) => `${Math.round((rad * 180) / Math.PI) || 0}°`.replace('-', '−');

export class Hud {
  readonly tutorial = new Tutorial();
  private readonly compass = new Compass($<HTMLCanvasElement>('compass'));
  private readonly minimap: Minimap;
  private readonly surroundings = new Surroundings();
  private readonly regions: Regions;
  private readonly mission: Mission;
  private readonly discoveries: Discoveries;
  private news = { text: '', left: 0 };
  private readonly speedometer = new Speedometer($('speedometer'));
  private readonly discovered = new Set<string>();
  private kills = -1;
  private mega = { full: 0, share: -1 }; // s it started from, % left as drawn around the button
  private region = '';
  private titleLeft = 0;
  private sinceTitle = Infinity;
  private still = 0;
  private stuck = 0;
  /** On its roof, or pushing without moving: it has to be put back. */
  helpless = false;
  /** The line in the middle of the screen says so. */
  banner = false;
  private saying = 0; // s
  private air = { time: 0, left: 0 };
  private drift = { time: 0, left: 0, angle: 0 };

  constructor(private readonly terrain: Terrain) {
    this.discoveries = new Discoveries(terrain);
    this.minimap = new Minimap($<HTMLCanvasElement>('minimap'), $('scale'), terrain, this.discoveries);
    this.regions = new Regions(terrain);
    this.mission = new Mission(terrain, this.surroundings.search, this.discoveries.list);
    const suggests = localStorage.getItem(SUGGEST_KEY) === 'on';
    this.mission.suggest(suggests);
    for (const radio of Array.from(document.querySelectorAll<HTMLInputElement>('input[name="destination"]'))) {
      radio.checked = (radio.value === 'on') === suggests;
      radio.addEventListener('change', () => {
        if (!radio.checked) return;
        localStorage.setItem(SUGGEST_KEY, radio.value);
        this.mission.suggest(radio.value === 'on');
      });
    }
  }

  /** Where to go: the map shows it, and changes it. */
  get goal(): Site | null { return this.mission.target; }
  get stops(): Site[] { return this.mission.stops; }
  get trip(): Trip | null { return this.mission.trip; }
  get searching(): Trip | null { return this.mission.searching; }
  leave(trip: Trip, x: number, z: number): Promise<void> { return this.mission.leave(trip, x, z); }
  choose(site: Site): void { this.mission.choose(site); }
  knows(site: Site): boolean { return this.discoveries.knows(site); }

  /** Big words in the middle, for a moment. The first line is the largest. */
  say(lines: string[]): void {
    $('verdict').replaceChildren(...lines.map((line) => Object.assign(document.createElement('span'), { textContent: line.replace(/ (?=[:!?€])/g, '\u00a0') })));
    $('verdict').hidden = false;
    this.saying = 2.2 + 0.5 * lines.length;
  }

  /** Another desert: its name is announced again. */
  arrive(): void {
    this.discovered.clear();
    this.region = '';
    this.sinceTitle = Infinity;
    this.news.left = 0;
  }

  /** Everything drawn for the first time, under the loading screen. Returns what puts it back. */
  rehearse(x: number, z: number): () => void {
    this.speedometer.update(0, 0, 6000, 'N');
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
    if (!s.parked) this.speedometer.update(s.speed, s.rpm, s.redline, s.gear, s.boosting);
    this.navigation(s, dt);
    this.tricks(s, dt);
    this.score(s.kills);
    if (this.saying > 0 && (this.saying -= dt) <= 0) $('verdict').hidden = true;

    const stopped = Math.abs(s.speed) < 0.5;
    this.still = stopped && !s.driving ? this.still + dt : 0;
    document.body.classList.toggle('parked', this.still > 3);
    const helpless = s.upright < 0.45 || (stopped && s.driving);
    this.stuck = helpless && !s.airborne ? this.stuck + dt : 0;
    const after = s.upright < 0.45 ? 0.8 : 2;
    this.helpless = this.stuck >= after;
    this.banner = this.helpless && !(s.listed && this.stuck > after + BANNER_TIME);
    setHidden($('rescue'), !this.banner);
    this.tutorial.update(s, dt, !!s.parked || this.banner);
  }

  private score(kills: number | null): void {
    setHidden($('kills'), kills === null);
    if (kills === null || kills === this.kills) return;
    const more = this.kills >= 0;
    this.kills = kills;
    setText($('kills-value'), count.format(kills));
    if (!more) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (document.body.classList.contains('touch')) { // there it only shows for a moment
      $('kills').getAnimations().forEach((one) => one.cancel());
      $('kills').animate([{ opacity: 1, scale: still ? 1 : 1.5, color: 'var(--red)' }, { opacity: 1, scale: 1, offset: 0.15 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: KILL_TIME });
    } else if (!still) {
      $('kills').getAnimations().forEach((one) => one.cancel());
      $('kills').animate([{ scale: 1.35, color: 'var(--red)' }, { scale: 1 }], { duration: 260, easing: 'ease-out' });
    }
  }

  /** Which place of the trip it is. */
  private step(more: number): string {
    const { total, stops } = this.mission;
    return total > 1 ? ` · ${total - stops.length + more}/${total}` : '';
  }

  private navigation(s: HudState, dt: number): void {
    const home = Math.hypot(s.x, s.z);
    const sights: Mark[] = home > 60 ? [{ sight: 'start', bearing: bearing(-s.x, -s.z), distance: home }] : [];
    const reached = this.mission.update(s.x, s.z);
    const goal = this.mission.target;
    this.news.left -= dt;
    this.surroundings.update(this.terrain.generator, s.x, s.z, dt);
    for (const site of this.surroundings.close) if (this.discoveries.add(site)) this.news = { text: `Découvert · ${SITE_NAMES[site.kind]}`, left: NEWS_TIME };
    if (reached) {
      this.discoveries.add(reached);
      this.news = { text: `Arrivé · ${SITE_NAMES[reached.kind]}${this.step(0)}`, left: NEWS_TIME };
    }
    for (const site of this.surroundings.places) {
      const { kind, x, z } = site;
      if (goal && Math.hypot(goal.x - x, goal.z - z) < 1) continue; // it has its own mark
      const [dx, dz] = [x - s.x, z - s.z];
      sights.push({ sight: this.discoveries.knows(site) ? kind : 'unknown', bearing: bearing(dx, dz), distance: Math.hypot(dx, dz) });
    }
    if (goal) {
      const [dx, dz] = [goal.x - s.x, goal.z - s.z];
      const distance = Math.hypot(dx, dz);
      sights.push({ sight: 'goal', bearing: bearing(dx, dz), distance, pinned: true });
      if (this.news.left <= 0) setText($('mission'), `${this.discoveries.knows(goal) ? SITE_NAMES[goal.kind] : UNKNOWN} · ${formatDistance(distance)}${this.step(1)}`);
    }
    const away = s.parked ? Math.hypot(s.parked.x - s.x, s.parked.z - s.z) : 0;
    if (s.parked && away > BESIDE) sights.push({ sight: 'vehicle', bearing: bearing(s.parked.x - s.x, s.parked.z - s.z), distance: away, pinned: true });
    if (this.news.left > 0) setText($('mission'), this.news.text);
    setHidden($('mission'), !goal && this.news.left <= 0);
    this.compass.draw(bearing(Math.sin(s.view), Math.cos(s.view)), sights.sort((a, b) => a.distance - b.distance));
    this.minimap.update(s.x, s.z, s.view, s.heading, s.speed, dt, goal, s.parked);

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
    if (s.parked) setText($('details'), away > BESIDE ? `${clock(s.hour)} · véhicule à ${formatDistance(away)}` : clock(s.hour));
    else setText($('details'), home > 60 ? `${clock(s.hour)} · ${formatDistance(home)} du départ` : clock(s.hour));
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
    setHidden($('air'), !flying);
    if (flying) setText($('air-value'), `${decimal(air.time)} s`);
    $('air').classList.toggle('done', !s.airborne);

    if (s.drifting) {
      if (drift.left > 0) drift.time = drift.left = drift.angle = 0;
      drift.time += dt;
      drift.angle = Math.abs(s.slip);
    } else if (drift.time > 0 && drift.left <= 0) drift.left = RESULT_TIME;
    if (!s.drifting && drift.left > 0 && (drift.left -= dt) <= 0) drift.time = 0;
    const sliding = drift.time > 0.35;
    setHidden($('drift'), !sliding);
    if (s.drifting) setAttribute($('drift-needle'), 'transform', `rotate(${((-s.slip * 180) / Math.PI).toFixed(1)})`);
    if (sliding) setText($('drift-value'), s.drifting ? degrees(drift.angle) : `${decimal(drift.time)} s`);
    $('drift').classList.toggle('done', !s.drifting);

    setHidden($('rush'), s.rush <= 0);
    if (s.rush > 0) setText($('rush-value'), `${decimal(s.rush)} s`);
    setHidden($('mega'), s.mega <= 0);
    if (s.mega > 0) setText($('mega-value'), `${Math.ceil(s.mega)} s`);
    const { mega } = this;
    mega.full = s.mega > 0 ? Math.max(mega.full, s.mega) : 0;
    const share = mega.full ? Math.ceil((s.mega / mega.full) * 50) * 2 : 0;
    if (share !== mega.share) $('touch-boost').style.setProperty('--left', `${mega.share = share}%`);
  }
}
