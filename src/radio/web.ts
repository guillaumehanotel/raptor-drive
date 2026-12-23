import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import '@fontsource/ibm-plex-mono/latin-500.css';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import showIcon from '@tabler/icons/outline/eye.svg?raw';
import hideIcon from '@tabler/icons/outline/eye-off.svg?raw';
import { allocate } from './dial';
import { Details } from './details';
import { Display, type Signal } from './display';
import { addKnob } from './knob';
import { LivePlayer, LOFI_GIRL, pictureOf } from './live';
import logo from './logo.svg?raw';
import { logoOf, OFF, onAir, RADIO_URL, RadioPlayer, type Station } from './player';
import { loadSetAside, saveSetAside } from './set-aside';
import { Tuner } from './tuner';
import { splitName } from './wheel';

const NAME = 'DEAD AIR';
const DETAILS = '#titres'; // address of the list of songs: the music goes on from one view to the other
const PATIENCE = 8000; // ms
const VOLUME_STEPS = 10;
const PROGRESS_STEPS = 48;
const STREAM_KEY = 'raptor-drive:stream'; // the last one, empty after a station
const HISS_KEY = 'raptor-drive:hiss';
const NOTICE_TIME = 5000; // ms
const BANDS = 6; // of the spectrum, the first three for the bars of the playing station

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!;

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** Only touches the page when the text changes: this runs every second for every station. */
function write(element: HTMLElement, text: string): void {
  if (element.textContent !== text) element.textContent = text;
}

interface Preset {
  name: string;
  host: string;
  picture: string;
  /** MHz, or null for a stream. */
  frequency: number | null;
}

interface Card {
  item: HTMLLIElement;
  button: HTMLButtonElement;
  song: HTMLElement;
  bars: HTMLElement[];
}

/** The radio on its own, without the game: same stations, same broadcast, then the streams of Lofi Girl. */
class RadioPage {
  private readonly player: RadioPlayer;
  private readonly live = new LivePlayer($('live'));
  private readonly display = new Display($('display'));
  private readonly tuner: Tuner;
  private readonly presets: Preset[];
  private readonly cards: Card[];
  private readonly details: Details;
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)');
  private context: AudioContext | null = null;
  private signal: Signal = 'off';
  private stream: number; // in LOFI_GIRL, -1 = on a station
  private beating = 0; // animation frame
  private noticing = 0; // timer

  /** The stations come in the order of the dial. Those set aside are kept out of the game; null = unknown, so not editable. */
  constructor(private readonly stations: Station[], dial: Map<string, number>, private readonly setAside: Set<string> | null) {
    this.player = new RadioPlayer(stations);
    if (this.player.station === OFF) this.player.tune(0);
    this.stream = LOFI_GIRL.findIndex(({ video }) => video === localStorage.getItem(STREAM_KEY));
    this.presets = [
      ...stations.map((station) => ({ ...splitName(station), picture: logoOf(station), frequency: dial.get(station.name)! })),
      ...LOFI_GIRL.map((stream) => ({ name: stream.name, host: '', picture: pictureOf(stream), frequency: null })),
    ];
    this.cards = this.presets.map((preset, index) => this.addCard(preset, index));
    this.details = new Details($('details'), stations, this.presets, (index) => this.recall(index));
    if (setAside) stations.forEach((_, index) => this.addSwitch(index));
    $('lofi').hidden = false;

    this.tuner = new Tuner($('tuner'), this.presets.map(({ name, host, frequency }) => ({ name: host ? `${name}, ${host}` : name, frequency })));
    this.tuner.onTune = (index) => this.tune(index);
    this.tuner.onPass = (index) => this.showFrequency(index);

    $('previous').addEventListener('click', () => this.step(-1));
    $('next').addEventListener('click', () => this.step(1));
    $('toggle').addEventListener('click', () => this.toggle());

    const volume = document.querySelector<HTMLInputElement>('#volume input')!;
    volume.value = String(Math.round(this.player.volume * VOLUME_STEPS));
    volume.addEventListener('input', () => {
      this.player.setVolume(volume.valueAsNumber / VOLUME_STEPS);
      this.live.setVolume(this.player.volume);
    });
    addKnob(volume);
    this.live.setVolume(this.player.volume);

    const hiss = document.querySelector<HTMLInputElement>('#static input')!;
    hiss.checked = localStorage.getItem(HISS_KEY) !== 'off';
    this.player.hissing = hiss.checked;
    hiss.addEventListener('change', () => {
      this.player.hissing = hiss.checked;
      localStorage.setItem(HISS_KEY, hiss.checked ? 'on' : 'off');
    });

    // A clicked button would keep the focus, and take the space bar for itself.
    document.addEventListener('click', (e) => {
      if (e.detail > 0) (e.target as Element).closest('button')?.blur();
    });
    window.addEventListener('keydown', (e) => this.press(e));
    document.addEventListener('visibilitychange', () => this.beat());
    this.still.addEventListener('change', () => this.beat());

    this.live.onState = (state) => this.receive(({ playing: 'on', paused: 'off', failed: 'lost' } as const)[state]);
    this.player.onChange = () => this.draw();
    this.player.onStatus = (status) => {
      if (this.stream >= 0) return;
      if (status === 'lost') this.player.setActive(false); // the next press starts over
      this.receive(status === 'playing' ? 'on' : status);
    };
    this.listenToSystem();
    window.addEventListener('hashchange', () => this.show());
    $('views').hidden = false;
    this.show();
    for (const id of ['tuner', 'display', 'player']) $(id).hidden = false;
    this.draw();
    setInterval(() => this.tick(), 1000);
  }

  /** The covers, or the songs of every station. */
  private show(): void {
    const detailed = location.hash === DETAILS;
    $('covers').hidden = detailed;
    $('details').hidden = !detailed;
    for (const link of Array.from($('views').querySelectorAll('a'))) {
      if ((link.hash === DETAILS) === detailed) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    scrollTo(0, 0);
    if (detailed) void this.details.open();
  }

  private addCard({ name, host, picture, frequency }: Preset, index: number): Card {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'card';
    button.innerHTML = `<span class="cover"><svg viewBox="0 0 16 14" aria-hidden="true"><path d="M3 0L15 7L3 14Z"/></svg></span>
      <span class="plate"><span class="preset"></span><span class="bars" aria-hidden="true"><i></i><i></i><i></i></span><span class="frequency"></span></span>
      <b></b><span class="song"></span>`;
    const part = (selector: string) => button.querySelector<HTMLElement>(selector)!;
    const image = new Image(600, 600);
    image.alt = '';
    image.loading = 'lazy';
    image.src = picture;
    part('.cover').prepend(image);
    part('.preset').textContent = String(index + 1).padStart(2, '0');
    part('.frequency').textContent = frequency?.toFixed(1) ?? '';
    part('b').textContent = name;
    if (host) {
      const presenter = document.createElement('span');
      presenter.className = 'host';
      presenter.textContent = host;
      part('b').after(presenter);
    }
    button.addEventListener('click', () => this.recall(index));
    const item = document.createElement('li');
    item.append(button);
    $(frequency === null ? 'streams' : 'stations').append(item);
    return { item, button, song: part('.song'), bars: Array.from(button.querySelectorAll<HTMLElement>('.bars i')) };
  }

  /** The button that takes a station out of the game, or puts it back. */
  private addSwitch(index: number): void {
    const { name } = this.stations[index];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'switch';
    button.addEventListener('click', async () => {
      const aside = !this.setAside!.has(name);
      button.disabled = true;
      try {
        await saveSetAside(name, aside);
        if (aside) this.setAside!.add(name);
        else this.setAside!.delete(name);
        this.arrange(index, button);
      } catch (err) {
        console.error('Choice not saved', err);
        this.notify("Le Pi n'a pas enregistré ce changement.");
      } finally {
        button.disabled = false;
      }
    });
    this.cards[index].item.append(button);
    this.arrange(index, button);
  }

  /** Puts a card in the list it belongs to, still in the order of the dial. */
  private arrange(index: number, button: HTMLButtonElement): void {
    const aside = this.isAside(index);
    const label = aside ? 'Remettre dans Raptor Drive' : 'Retirer de Raptor Drive';
    button.innerHTML = aside ? showIcon : hideIcon;
    button.title = label;
    button.setAttribute('aria-label', `${label} : ${this.stations[index].name}`);
    const list = $(aside ? 'aside-stations' : 'stations');
    const next = this.cards.slice(index + 1, this.stations.length).find(({ item }) => item.parentElement === list);
    list.insertBefore(this.cards[index].item, next?.item ?? null);
    this.details.setRemoved(index, aside);
    $('aside').hidden = !this.setAside!.size || !$('aside-stations').childElementCount;
  }

  private isAside(index: number): boolean {
    return this.setAside?.has(this.stations[index]?.name) ?? false;
  }

  private notify(text: string): void {
    $('notice').textContent = text;
    $('notice').hidden = false;
    clearTimeout(this.noticing);
    this.noticing = window.setTimeout(() => { $('notice').hidden = true; }, NOTICE_TIME);
  }

  /** Place in the whole page: the stations, then the streams. */
  private get index(): number {
    return this.stream < 0 ? this.player.station : this.stations.length + this.stream;
  }

  private get playing(): boolean {
    return this.signal === 'on' || this.signal === 'tuning';
  }

  private recall(index: number): void {
    this.tune(index);
    if (!this.playing) this.play();
  }

  private tune(index: number): void {
    if (index === this.index) return;
    const { playing } = this;
    const stream = index - this.stations.length;
    this.stream = Math.max(-1, stream);
    localStorage.setItem(STREAM_KEY, LOFI_GIRL[stream]?.video ?? '');
    if (stream < 0 || !playing) this.live.stop();
    if (stream < 0) this.player.tune(index);
    else this.player.setActive(false);
    if (playing) this.play();
    else this.receive('off');
  }

  private receive(signal: Signal): void {
    this.signal = signal;
    this.draw();
  }

  private play(): void {
    if (this.stream < 0) return this.playStation();
    this.receive('tuning');
    void this.live.play(LOFI_GIRL[this.stream].video);
  }

  /** Browsers only allow sound after a click, so the audio starts here and not on load. */
  private playStation(): void {
    if (!this.context) {
      this.context = new AudioContext({ latencyHint: 'playback' });
      const limiter = new DynamicsCompressorNode(this.context, { threshold: -3, knee: 0, ratio: 20, attack: 0.003, release: 0.25 });
      limiter.connect(this.context.destination);
      this.player.connect(this.context, limiter);
    }
    void this.context.resume();
    this.player.setActive(true); // says by itself that it is tuning
  }

  private pause(): void {
    if (this.stream < 0) this.player.setActive(false);
    else this.live.pause();
    this.receive('off');
  }

  private toggle(): void {
    if (this.playing) this.pause();
    else this.play();
  }

  private step(by: number): void {
    const { length } = this.cards;
    let to = this.index;
    do to = (to + by + length) % length; while (this.isAside(to)); // the streams never are: this ends
    this.tune(to);
    this.cards[this.index].button.scrollIntoView({ block: 'nearest' });
  }

  private press(e: KeyboardEvent): void {
    if (e.ctrlKey || e.altKey || e.metaKey || (e.target instanceof HTMLInputElement)) return;
    // By position: the digits of a French keyboard need no shift.
    const preset = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    if (preset && !e.repeat) {
      this.recall(Number(preset[1]) - 1);
      this.cards[this.index].button.scrollIntoView({ block: 'nearest' });
    } else if (e.code === 'Space' && !e.repeat && !(e.target instanceof HTMLButtonElement)) this.toggle();
    else if (e.code === 'ArrowLeft') this.step(-1);
    else if (e.code === 'ArrowRight') this.step(1);
    else return;
    e.preventDefault();
  }

  /** Lock screen, headset and media keys. */
  private listenToSystem(): void {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.setActionHandler('play', () => this.play());
    navigator.mediaSession.setActionHandler('pause', () => this.pause());
    navigator.mediaSession.setActionHandler('previoustrack', () => this.step(-1));
    navigator.mediaSession.setActionHandler('nexttrack', () => this.step(1));
  }

  private showFrequency(index: number): void {
    this.display.show(this.presets[index].frequency, index - this.stations.length + 1);
  }

  private draw(): void {
    const { index, playing } = this;
    this.cards.forEach(({ button }, i) => {
      button.classList.toggle('on', i === index);
      button.setAttribute('aria-pressed', String(i === index));
    });
    const { picture } = this.presets[index];
    const cover = $<HTMLImageElement>('cover');
    if (cover.getAttribute('src') !== picture) cover.src = picture;
    this.tuner.set(index);
    this.showFrequency(index);
    this.display.signal(this.signal);
    document.body.classList.toggle('playing', playing);
    $('toggle').setAttribute('aria-label', playing ? 'Pause' : 'Lecture');
    this.beat();
    this.tick();
  }

  /** The meter and the bars show the real sound. YouTube does not let its own be read: they stay off. */
  private beat(): void {
    cancelAnimationFrame(this.beating);
    const hearing = this.signal === 'on' && this.stream < 0 && !document.hidden && !this.still.matches;
    this.measure(hearing ? this.player.levels(BANDS) : Array(BANDS).fill(0));
    if (hearing) this.beating = requestAnimationFrame(() => this.beat());
  }

  private measure(levels: number[]): void {
    this.display.level(levels.reduce((sum, level) => sum + level, 0) / levels.length);
    this.cards[this.index].bars.forEach((bar, i) => { bar.style.scale = `1 ${Math.max(0.2, levels[i * 2]).toFixed(2)}`; });
  }

  private tick(): void {
    this.stations.forEach((station, i) => write(this.cards[i].song, station.tracks[onAir(station).track].title));
    if (!$('details').hidden) this.details.tick();
    if (this.stream >= 0) return this.describeStream();

    const station = this.stations[this.player.station];
    const live = onAir(station);
    // Around the end of a song, what is heard may be a moment away from the broadcast.
    const track = this.playing ? this.player.playing! : station.tracks[live.track];
    const at = track === station.tracks[live.track] ? live.at : 0;
    this.describe(track.title, track.artist, `${clock(at)} / ${clock(track.duration)}`, at / track.duration);

    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.playbackState = this.playing ? 'playing' : 'paused';
    const shown = navigator.mediaSession.metadata;
    if (shown?.title === track.title && shown.album === station.name) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title, artist: track.artist, album: station.name,
      artwork: [{ src: new URL(logoOf(station), location.href).href, type: 'image/jpeg' }],
    });
  }

  /** YouTube does not say which song is on; its player speaks to the lock screen by itself. */
  private describeStream(): void {
    this.describe(LOFI_GIRL[this.stream].name, 'Lofi Girl', 'EN DIRECT', 0);
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = null;
    navigator.mediaSession.playbackState = 'none';
  }

  private describe(title: string, artist: string, time: string, progress: number): void {
    const { name, host } = this.presets[this.index];
    write($('station'), this.stream >= 0 ? '' : host ? `${name} · ${host}` : name);
    write($('title'), title);
    write($('artist'), artist);
    write($('time'), time);
    $('progress').style.setProperty('--at', String(Math.floor(progress * PROGRESS_STEPS) / PROGRESS_STEPS));
    const heading = this.playing ? `${title} · ${artist}` : NAME;
    if (document.title !== heading) document.title = heading;
  }
}

async function load(): Promise<void> {
  $('failure').hidden = true;
  try {
    // stations.json is the list of the game, without the stations set aside.
    const [response, setAside] = await Promise.all([
      fetch(`${RADIO_URL}all-stations.json`, { signal: AbortSignal.timeout(PATIENCE) }),
      loadSetAside(PATIENCE).catch((err) => {
        console.error('Stations set aside unknown', err);
        return null;
      }),
    ]);
    if (!response.ok) throw new Error(`all-stations.json: ${response.status}`);
    const stations: Station[] = await response.json();
    if (!stations.length) throw new Error('all-stations.json is empty');
    const dial = allocate(stations);
    stations.sort((a, b) => dial.get(a.name)! - dial.get(b.name)!);
    new RadioPage(stations, dial, setAside);
  } catch (err) {
    console.error('No radio', err);
    $('failure').hidden = false;
  }
}

$('logo').innerHTML = logo;
$('retry').addEventListener('click', () => void load());
void load();
