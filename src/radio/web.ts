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
import { splitName } from './wheel';

const PATIENCE = 8000; // ms
const VOLUME_STEPS = 10;

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.querySelector<T>(`#${id}`)!;

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** Only touches the page when the text changes: this runs every second for every station. */
function write(element: HTMLElement, text: string): void {
  if (element.textContent !== text) element.textContent = text;
}

/** The radio on its own, without the game: same stations, same broadcast. */
class RadioPage {
  private readonly player: RadioPlayer;
  private readonly cards: { button: HTMLButtonElement; title: HTMLElement }[] = [];
  private context: AudioContext | null = null;
  private playing = false;

  constructor(private readonly stations: Station[]) {
    this.player = new RadioPlayer(stations);
    if (this.player.station === OFF) this.player.tune(0);
    for (const [index, station] of stations.entries()) this.addCard(index, station);

    $('previous').innerHTML = previousIcon;
    $('next').innerHTML = nextIcon;
    $('volume-icon').innerHTML = volumeIcon;
    $('previous').addEventListener('click', () => this.step(-1));
    $('next').addEventListener('click', () => this.step(1));
    $('toggle').addEventListener('click', () => this.toggle());

    const volume = document.querySelector<HTMLInputElement>('#volume input')!;
    volume.value = String(Math.round(this.player.volume * VOLUME_STEPS));
    volume.addEventListener('input', () => this.player.setVolume(volume.valueAsNumber / VOLUME_STEPS));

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

  private addCard(index: number, station: Station): void {
    const { name, host } = splitName(station);
    const button = document.createElement('button');
    button.type = 'button';
    const logo = new Image(600, 600);
    logo.alt = '';
    logo.loading = 'lazy';
    logo.src = logoOf(station);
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
      this.player.tune(index);
      this.play();
    });
    const item = document.createElement('li');
    item.append(button);
    $('stations').append(item);
    this.cards.push({ button, title });
  }

  /** Browsers only allow sound after a click, so the audio starts here and not on load. */
  private play(): void {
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
    this.player.setActive(false);
    this.draw();
  }

  private toggle(): void {
    if (this.playing) this.pause();
    else this.play();
  }

  private step(by: number): void {
    const { length } = this.stations;
    this.player.tune((this.player.station + by + length) % length);
    this.cards[this.player.station].button.scrollIntoView({ block: 'nearest' });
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
    const index = this.player.station;
    const station = this.stations[index];
    this.cards.forEach(({ button }, i) => {
      button.classList.toggle('on', i === index);
      button.setAttribute('aria-pressed', String(i === index));
    });
    const logo = $<HTMLImageElement>('logo');
    const source = logoOf(station);
    if (logo.getAttribute('src') !== source) logo.src = source;
    $('toggle').innerHTML = this.playing ? pauseIcon : playIcon;
    $('toggle').setAttribute('aria-label', this.playing ? 'Pause' : 'Lecture');
    this.tick();
  }

  private tick(): void {
    this.stations.forEach((station, i) => write(this.cards[i].title, station.tracks[onAir(station).track].title));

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
