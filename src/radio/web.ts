import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-700.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import nextIcon from '@tabler/icons/filled/player-track-next.svg?raw';
import pauseIcon from '@tabler/icons/filled/player-pause.svg?raw';
import playIcon from '@tabler/icons/filled/player-play.svg?raw';
import previousIcon from '@tabler/icons/filled/player-track-prev.svg?raw';
import volumeIcon from '@tabler/icons/outline/volume.svg?raw';
import { logoOf, OFF, onAir, RADIO_URL, RadioPlayer, type Station } from './player';
import { type LiveState, LivePlayer, LOFI_GIRL, pictureOf } from './live';
import { splitName } from './wheel';

const PATIENCE = 8000; // ms
const VOLUME_STEPS = 10;
const STREAM_KEY = 'raptor-drive:stream'; // the last one, empty after a station

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!;

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** Only touches the page when the text changes: this runs every second for every station. */
function write(element: HTMLElement, text: string): void {
  if (element.textContent !== text) element.textContent = text;
}

/** The radio on its own, without the game: same stations, same broadcast, then the streams of Lofi Girl. */
class RadioPage {
  private readonly player: RadioPlayer;
  private readonly cards: { button: HTMLButtonElement; title: HTMLElement }[] = [];
  private context: AudioContext | null = null;
  private playing = false;
  private readonly live = new LivePlayer($('live'));
  private stream = -1; // in LOFI_GIRL, -1 = on a station
  private failed = false;

  constructor(private readonly stations: Station[]) {
    this.player = new RadioPlayer(stations);
    if (this.player.station === OFF) this.player.tune(0);
    this.stream = LOFI_GIRL.findIndex(({ video }) => video === localStorage.getItem(STREAM_KEY));
    stations.forEach((station, index) => {
      const { name, host } = splitName(station);
      this.addCard($('stations'), index, logoOf(station), name, host);
    });
    LOFI_GIRL.forEach((stream, i) => this.addCard($('streams'), stations.length + i, pictureOf(stream), stream.name));
    $('lofi').hidden = false;

    $('previous').innerHTML = previousIcon;
    $('next').innerHTML = nextIcon;
    $('volume-icon').innerHTML = volumeIcon;
    $('previous').addEventListener('click', () => this.step(-1));
    $('next').addEventListener('click', () => this.step(1));
    $('toggle').addEventListener('click', () => this.toggle());

    const volume = document.querySelector<HTMLInputElement>('#volume input')!;
    volume.value = String(Math.round(this.player.volume * VOLUME_STEPS));
    volume.addEventListener('input', () => {
      this.player.setVolume(volume.valueAsNumber / VOLUME_STEPS);
      this.live.setVolume(this.player.volume);
    });
    this.live.setVolume(this.player.volume);
    this.live.onState = (state) => this.follow(state);

    // A clicked button would keep the focus, and take the space bar for itself.
    document.addEventListener('click', (e) => {
      if (e.detail > 0) (e.target as Element).closest('button')?.blur();
    });
    window.addEventListener('keydown', (e) => this.press(e));

    this.player.onChange = () => this.draw();
    this.listenToSystem();
    $('player').hidden = false;
    this.draw();
    setInterval(() => this.tick(), 1000);
  }

  private addCard(list: HTMLElement, index: number, picture: string, name: string, host = ''): void {
    const button = document.createElement('button');
    button.type = 'button';
    const logo = new Image(600, 600);
    logo.alt = '';
    logo.loading = 'lazy';
    logo.src = picture;
    const label = document.createElement('b');
    label.textContent = name;
    const title = document.createElement('span');
    title.className = 'title';
    button.append(logo, label);
    if (host) {
      const presenter = document.createElement('span');
      presenter.textContent = host;
      button.append(presenter);
    }
    button.append(title);
    button.addEventListener('click', () => {
      this.tune(index);
      this.play();
    });
    const item = document.createElement('li');
    item.append(button);
    list.append(item);
    this.cards.push({ button, title });
  }

  /** Place in the whole page: the stations, then the streams. */
  private get index(): number {
    return this.stream < 0 ? this.player.station : this.stations.length + this.stream;
  }

  private tune(index: number): void {
    if (index === this.index) return;
    const stream = index - this.stations.length;
    this.failed = false;
    this.stream = Math.max(-1, stream);
    localStorage.setItem(STREAM_KEY, LOFI_GIRL[stream]?.video ?? '');
    if (stream < 0 || !this.playing) this.live.stop();
    if (stream < 0) this.player.tune(index);
    else this.player.setActive(false);
    if (this.playing) this.play();
    this.draw();
  }

  /** The video has its own buttons, and YouTube its own troubles. */
  private follow(state: LiveState): void {
    this.playing = state === 'playing';
    this.failed = state === 'failed';
    this.draw();
  }

  private play(): void {
    if (this.stream < 0) return this.playStation();
    this.playing = true;
    this.failed = false;
    void this.live.play(LOFI_GIRL[this.stream].video);
    this.draw();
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
    this.playing = true;
    this.player.setActive(true);
    this.draw();
  }

  private pause(): void {
    this.playing = false;
    if (this.stream < 0) this.player.setActive(false);
    else this.live.pause();
    this.draw();
  }

  private toggle(): void {
    if (this.playing) this.pause();
    else this.play();
  }

  private step(by: number): void {
    const { length } = this.cards;
    this.tune((this.index + by + length) % length);
    this.cards[this.index].button.scrollIntoView({ block: 'nearest' });
  }

  private press(e: KeyboardEvent): void {
    if (e.ctrlKey || e.altKey || e.metaKey || e.target instanceof HTMLInputElement) return;
    if (e.code === 'Space' && !e.repeat && !(e.target instanceof HTMLButtonElement)) this.toggle();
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

  private draw(): void {
    const { index } = this;
    this.cards.forEach(({ button }, i) => {
      button.classList.toggle('on', i === index);
      button.setAttribute('aria-pressed', String(i === index));
    });
    const logo = $<HTMLImageElement>('logo');
    const source = this.stream < 0 ? logoOf(this.stations[index]) : pictureOf(LOFI_GIRL[this.stream]);
    if (logo.getAttribute('src') !== source) logo.src = source;
    $('toggle').innerHTML = this.playing ? pauseIcon : playIcon;
    $('toggle').setAttribute('aria-label', this.playing ? 'Pause' : 'Lecture');
    this.tick();
  }

  private tick(): void {
    this.stations.forEach((station, i) => write(this.cards[i].title, station.tracks[onAir(station).track].title));

    $('progress').hidden = this.stream >= 0;
    if (this.stream >= 0) return this.describeStream();
    const station = this.stations[this.player.station];
    const live = onAir(station);
    // Around the end of a song, what is heard may be a moment away from the broadcast.
    const track = this.playing ? this.player.playing! : station.tracks[live.track];
    const at = track === station.tracks[live.track] ? live.at : 0;
    const { name, host } = splitName(station);
    write($('station'), host ? `${name} · ${host}` : name);
    write($('title'), track.title);
    write($('artist'), track.artist);
    write($('time'), `${clock(at)} / ${clock(track.duration)}`);
    $('progress').style.setProperty('--at', String(at / track.duration));
    const heading = this.playing ? `${track.title} · ${track.artist}` : 'Radio';
    if (document.title !== heading) document.title = heading;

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
    const { name } = LOFI_GIRL[this.stream];
    write($('station'), 'Lofi Girl');
    write($('title'), name);
    write($('artist'), this.failed ? 'Direct indisponible' : '');
    write($('time'), 'En direct');
    const heading = this.playing ? `${name} · Lofi Girl` : 'Radio';
    if (document.title !== heading) document.title = heading;
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = null;
    navigator.mediaSession.playbackState = 'none';
  }
}

async function load(): Promise<void> {
  $('failure').hidden = true;
  try {
    const response = await fetch(`${RADIO_URL}stations.json`, { signal: AbortSignal.timeout(PATIENCE) });
    if (!response.ok) throw new Error(`stations.json: ${response.status}`);
    const stations: Station[] = await response.json();
    if (!stations.length) throw new Error('stations.json is empty');
    new RadioPage(stations);
  } catch (err) {
    console.error('No radio', err);
    $('failure').hidden = false;
  }
}

$('retry').addEventListener('click', () => void load());
void load();
