import offIcon from '@tabler/icons/outline/volume-off.svg?raw';
import radioIcon from '@tabler/icons/outline/radio.svg?raw';
import { logoOf, OFF, onAir, type RadioPlayer, type Station } from './player';

const HOLD = 0.2; // s, shorter presses go to the next station
const SETTLE = 0.16; // s on a station before it is heard, so crossing the wheel does not play everything
const CENTER = 70; // px, the pointer chooses nothing in the middle
const CARD_TIME = 6; // s the whole card stays, then it shrinks
const VOLUME_STEPS = 10;
const VOLUME_REPEAT = 0.15; // s

const $ = (id: string) => document.querySelector<HTMLElement>(`#${id}`)!;

/** "Vice City Rap Radio — VCRR · Bodega the DJ" is too long for a title: the host goes below. */
export function splitName(station: Station | undefined): { name: string; host: string } {
  if (!station) return { name: 'Radio coupée', host: '' };
  const [full, host = ''] = station.name.split(' · ');
  return { name: full.split(' — ')[0], host };
}

/** The station wheel, and the station and song on the HUD. Station 0 sits left of "off", at the bottom. */
export class RadioWheel {
  private readonly wheel = $('radio');
  private readonly items: HTMLButtonElement[] = [];
  private readonly steps: HTMLElement[] = [];
  private chosen = OFF;
  private heard = 0; // s left before tuning
  private pressed = -1; // s the key has been down, -1 = up
  private pinned = false; // opened with the mouse or a finger: stays until a station is clicked
  private origin: { x: number; y: number } | null = null;
  private cardLeft = 0;
  private readonly waves = Array.from(document.querySelectorAll<HTMLElement>('#waves i'));
  private repeat = 0;

  constructor(private readonly player: RadioPlayer) {
    const count = player.stations.length + 1;
    this.wheel.style.setProperty('--count', String(count));
    for (let i = 0; i < count; i++) {
      const item = document.createElement('button');
      item.type = 'button';
      const station = player.stations[i - 1];
      if (station) {
        const logo = new Image();
        logo.alt = '';
        logo.draggable = false;
        logo.onerror = () => { item.innerHTML = radioIcon; };
        logo.src = logoOf(station);
        item.append(logo);
      } else item.innerHTML = offIcon;
      item.setAttribute('aria-label', station?.name ?? 'Radio coupée');
      item.style.setProperty('--i', String(i));
      item.addEventListener('focus', () => this.choose(i - 1));
      this.items.push(item);
    }
    $('stations').append(...this.items);
    for (let i = 0; i < VOLUME_STEPS; i++) this.steps.push(document.createElement('i'));
    $('radio-steps').append(...this.steps);

    this.wheel.addEventListener('pointermove', (e) => this.point(e));
    this.wheel.addEventListener('click', (e) => {
      const item = this.items.findIndex((button) => button.contains(e.target as Node));
      const [x, y] = [e.clientX - innerWidth / 2, e.clientY - innerHeight / 2];
      if (item >= 0) this.choose(item - 1);
      else if (e.clientX && Math.hypot(x, y) > CENTER) this.aim(x, y); // a finger beside a small logo
      this.close();
    });
    this.wheel.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.turnVolume(-Math.sign(e.deltaY));
    }, { passive: false });
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'Escape' || !this.isOpen) return;
      this.close();
      e.stopImmediatePropagation(); // Escape also opens the menu: one thing at a time
    });
    $('playing-logo').addEventListener('error', (e) => { (e.currentTarget as HTMLElement).hidden = true; });
    $('radio-button').hidden = false;
    $('radio-button').addEventListener('click', (e) => {
      (e.currentTarget as HTMLElement).blur();
      this.pick();
    });
    player.onChange = () => {
      if (this.isOpen) this.describe();
      else this.announce();
    };
    if (player.playing) this.announce();
  }

  get isOpen(): boolean {
    return !this.wheel.hidden;
  }

  /** 0..1, how far the button has been held to open it. */
  get opening(): number { return this.isOpen ? 1 : Math.min(1, Math.max(0, this.pressed) / HOLD); }

  /** Stays open until a station is chosen. */
  pick(): void {
    if (this.isOpen) return;
    this.open();
    this.pinned = true;
  }

  /** Once per drawn frame. `stick` and `volume` come from the gamepad. */
  update(held: boolean, stick: { x: number; y: number }, volume: number, dt: number): void {
    if (held) {
      if (this.pressed < 0) {
        this.pressed = 0;
        if (this.pinned) this.close();
      }
      this.pressed += dt;
      if (this.pressed > HOLD && this.pressed - dt <= HOLD && !this.isOpen) this.open();
    } else if (this.pressed >= 0) {
      const short = this.pressed <= HOLD;
      this.pressed = -1;
      if (this.isOpen && !this.pinned) this.close();
      else if (short && !this.isOpen) this.next();
    }

    if (this.isOpen) {
      if (Math.hypot(stick.x, stick.y) > 0.5) this.aim(stick.x, stick.y);
      this.repeat -= dt;
      if (!volume) this.repeat = 0;
      else if (this.repeat <= 0) {
        this.turnVolume(Math.sign(volume));
        this.repeat = VOLUME_REPEAT;
      }
      if (this.heard > 0 && (this.heard -= dt) <= 0) this.player.tune(this.chosen);
    } else if (this.cardLeft > 0) {
      this.player.levels(this.waves.length).forEach((level, i) => { this.waves[i].style.scale = `1 ${Math.max(0.1, level).toFixed(2)}`; });
      if ((this.cardLeft -= dt) <= 0) this.shrink();
    }
  }

  /** The station and the song, under the map: in full at first, then on two short lines. */
  private announce(): void {
    const station = this.player.stations[this.player.station];
    const { name, host } = splitName(station);
    const track = this.player.playing;
    const logo = $('playing-logo') as HTMLImageElement;
    logo.hidden = !station;
    if (station) logo.src = logoOf(station);
    $('playing-station').textContent = host || name;
    $('playing-title').textContent = track?.title ?? '';
    $('playing-artist').textContent = track?.artist ?? '';
    $('playing').hidden = false;
    $('playing').classList.add('full');
    $('waves').hidden = !track;
    this.cardLeft = CARD_TIME;
  }

  private shrink(): void {
    $('playing').classList.remove('full');
    $('playing').hidden = !this.player.playing;
  }

  private next(): void {
    const { player } = this;
    player.tune(player.station + 1 < player.stations.length ? player.station + 1 : OFF);
  }

  private open(): void {
    this.pinned = false;
    this.origin = null;
    this.heard = 0;
    this.chosen = this.player.station;
    this.wheel.hidden = false;
    $('playing').hidden = true;
    document.body.classList.add('tuning');
    this.describe();
    this.drawVolume();
  }

  private close(): void {
    if (!this.isOpen) return;
    this.wheel.hidden = true;
    this.pinned = false;
    document.body.classList.remove('tuning');
    (document.activeElement as HTMLElement | null)?.blur();
    if (this.chosen !== this.player.station) this.player.tune(this.chosen);
    else this.announce();
  }

  private point(e: PointerEvent): void {
    // The pointer was resting somewhere: it only counts once it moves on purpose.
    this.origin ??= { x: e.clientX, y: e.clientY };
    if (Math.hypot(e.clientX - this.origin.x, e.clientY - this.origin.y) < 12) return;
    const [x, y] = [e.clientX - innerWidth / 2, e.clientY - innerHeight / 2];
    if (Math.hypot(x, y) > CENTER) this.aim(x, y);
  }

  /** Direction on screen, y down. Item 0 is at the bottom, the others follow clockwise. */
  private aim(x: number, y: number): void {
    const turn = Math.atan2(-x, y) / (2 * Math.PI);
    const count = this.items.length;
    this.choose((Math.round(turn * count) + count) % count - 1);
  }

  private choose(station: number): void {
    if (!this.isOpen || station === this.chosen) return;
    this.chosen = station;
    this.heard = SETTLE;
    this.describe();
  }

  private describe(): void {
    const { stations } = this.player;
    this.items.forEach((item, i) => item.classList.toggle('on', i - 1 === this.chosen));
    this.wheel.style.setProperty('--chosen', String(this.chosen + 1));
    const station = stations[this.chosen];
    const { name, host } = splitName(station);
    const track = station?.tracks[this.chosen === this.player.station ? this.player.track : onAir(station).track];
    $('radio-name').textContent = name;
    $('radio-host').textContent = host;
    $('radio-title').textContent = track?.title ?? '';
    $('radio-artist').textContent = track?.artist ?? '';
  }

  private turnVolume(steps: number): void {
    this.player.setVolume(this.player.volume + steps / VOLUME_STEPS);
    this.drawVolume();
  }

  private drawVolume(): void {
    this.steps.forEach((step, i) => step.classList.toggle('on', i < Math.round(this.player.volume * VOLUME_STEPS)));
  }
}
