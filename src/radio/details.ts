import { logoOf, onAir, RADIO_URL, type Station, type Track } from './player';

/** From views.json: the Pi looks up the most viewed upload of each song. */
interface Views {
  video?: string;
  views?: number;
  day: string;
}

const short = new Intl.NumberFormat('fr', { notation: 'compact', maximumSignificantDigits: 3 });
const full = new Intl.NumberFormat('fr');

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export interface Heading {
  name: string;
  host: string;
  frequency: number | null;
}

/** Every station with all its songs. What each one is broadcasting is marked. */
export class Details {
  private readonly rows: HTMLElement[][];
  private readonly badges: HTMLElement[];
  private asked = false;

  constructor(private readonly host: HTMLElement, private readonly stations: Station[], headings: Heading[], onRecall: (index: number) => void) {
    this.badges = [];
    this.rows = stations.map((station, index) => {
      const { name, host: presenter, frequency } = headings[index];
      const block = document.createElement('section');
      block.className = 'detail';
      block.innerHTML = `<div class="identity"><button type="button"><img alt="" width="600" height="600" loading="lazy"></button>
        <div><h2></h2><p class="host"></p><p class="facts"></p><p class="total"></p><p class="removed" hidden>Retirée de Raptor Drive</p></div></div>
        <table><thead><tr><th scope="col">N°</th><th scope="col">Titre</th><th scope="col">Durée</th><th scope="col" class="views">Vues YouTube</th></tr></thead><tbody></tbody></table>`;
      const part = <T extends HTMLElement>(selector: string) => block.querySelector<T>(selector)!;
      part<HTMLImageElement>('img').src = logoOf(station);
      part('button').setAttribute('aria-label', `Écouter ${station.name}`);
      part('button').addEventListener('click', () => onRecall(index));
      part('h2').textContent = name;
      part('.host').textContent = presenter;
      const minutes = Math.round(station.tracks.reduce((sum, { duration }) => sum + duration, 0) / 60);
      const length = minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
      part('.facts').textContent = `${frequency!.toFixed(1)} · ${station.tracks.length} ${station.tracks.length > 1 ? 'titres' : 'titre'} · ${length}`.replace(/(\d) /g, '$1\u00a0');
      this.badges.push(part('.removed'));
      const rows = station.tracks.map((track, i) => this.row(track, i));
      part('tbody').append(...rows);
      host.append(block);
      return rows;
    });
  }

  private row(track: Track, index: number): HTMLElement {
    const row = document.createElement('tr');
    row.innerHTML = '<td></td><td><b></b> <span></span></td><td></td><td class="views"></td>';
    row.cells[0].textContent = String(index + 1).padStart(2, '0');
    row.querySelector('b')!.textContent = track.title;
    row.querySelector('span')!.textContent = track.artist;
    row.cells[2].textContent = clock(track.duration);
    return row;
  }

  /** Called when the list is opened: the views are only asked for then. */
  async open(): Promise<void> {
    this.tick();
    if (this.asked) return;
    this.asked = true;
    try {
      const response = await fetch(`${RADIO_URL}views.json`, { signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error(`views.json: ${response.status}`);
      this.fill(await response.json());
    } catch (err) {
      console.error('No views', err); // the songs are there all the same
      this.asked = false;
    }
  }

  private fill(all: Record<string, Views>): void {
    this.stations.forEach((station, i) => {
      let total = 0;
      station.tracks.forEach((track, j) => {
        const { video, views, day } = all[track.file] ?? {};
        if (!video || !views) return;
        total += views;
        const link = document.createElement('a');
        link.href = `https://www.youtube.com/watch?v=${encodeURIComponent(video)}`;
        link.target = '_blank';
        link.rel = 'noreferrer';
        link.textContent = short.format(views);
        link.title = `${full.format(views)} vues au ${new Date(day!).toLocaleDateString('fr')}`;
        this.rows[i][j].querySelector('.views')!.replaceChildren(link);
      });
      if (total) this.host.children[i].querySelector('.total')!.textContent = `${short.format(total)} vues`;
    });
    this.host.classList.add('counted');
  }

  /** Marks what is on the air. */
  tick(): void {
    this.stations.forEach((station, i) => {
      const { track } = onAir(station);
      this.rows[i].forEach((row, j) => {
        if ((j === track) === row.classList.contains('on-air')) return;
        row.classList.toggle('on-air', j === track);
        if (j === track) row.setAttribute('aria-current', 'true');
        else row.removeAttribute('aria-current');
      });
    });
  }

  setRemoved(index: number, removed: boolean): void {
    this.badges[index].hidden = !removed;
  }
}
