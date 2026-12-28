import flameIcon from '@tabler/icons/filled/flame.svg?raw';
import type { Arena, Part } from '../../labs/contract';
import { setHidden } from '../../svg';
import type { Deed, StoryBoost } from './story-boost';
import './gauge.css';

const DEEDS: Record<Deed, string> = { jump: 'Saut', drift: 'Dérapage', graze: 'Frôlement', arch: 'Arche', figure: 'Figure', rough: 'Terrain cassant' };
const seconds = (n: number): string => `+${n.toFixed(1).replace('.', ',')} s`;

/** One slanted mark for each second of the tank. On a touch screen the ring of the boost button says the same. */
export class BoostGauge implements Part {
  private readonly root = document.createElement('div');
  private readonly marks = document.createElement('i');
  private readonly news = document.createElement('p');
  private readonly button = document.getElementById('touch-boost');
  private shown = -1;
  private cells = 0;
  private quiet = 0;

  constructor(private readonly arena: Arena, private readonly boost: StoryBoost) {
    this.root.id = 'boost-gauge';
    this.root.setAttribute('role', 'meter');
    this.root.setAttribute('aria-label', 'Boost');
    this.root.innerHTML = flameIcon;
    this.root.append(this.marks, this.news);
    document.body.append(this.root);
    boost.onGain = (deed, amount) => this.tell(`${DEEDS[deed]} ${amount > 0.04 ? seconds(amount) : '· plein'}`);
    boost.onDry = () => {
      this.arena.sound.play('cloth', null, 0.5, 1, 0.6);
      this.arena.sound.play('latch', null, 0.35, 1, 0.7);
      this.pulse('cut');
    };
  }

  private tell(text: string): void {
    this.news.textContent = text;
    this.quiet = 1.6;
    this.pulse('fed');
  }

  private pulse(name: string): void {
    this.root.classList.remove('cut', 'fed');
    void this.root.offsetWidth; // starts the animation again
    this.root.classList.add(name);
  }

  update(dt: number): void {
    const { boost, arena: { vehicle, hero } } = this, share = Math.round(boost.share * 200) / 2, cells = boost.settings.tank;
    setHidden(this.root, hero.out || boost.endless);
    if (cells !== this.cells) this.root.style.setProperty('--cells', String(this.cells = cells));
    if (share !== this.shown) {
      this.shown = share;
      this.root.style.setProperty('--left', `${share}%`);
      this.root.setAttribute('aria-valuenow', String(Math.round(share)));
      this.button?.style.setProperty('--left', `${boost.endless ? 0 : share}%`);
    }
    const { classList } = this.root, refused = boost.dry && boost.held;
    if (classList.contains('dry') !== boost.dry) { classList.toggle('dry', boost.dry); this.button?.classList.toggle('dry', boost.dry); }
    if (classList.contains('refused') !== refused) classList.toggle('refused', refused);
    const burning = vehicle.boosting && !boost.endless;
    if (classList.contains('burning') !== burning) classList.toggle('burning', burning);
    if (this.quiet > 0 && (this.quiet -= dt) <= 0) this.news.textContent = '';
  }

  dispose(): void {
    this.root.remove();
    this.button?.style.removeProperty('--left');
    this.button?.classList.remove('dry');
    this.boost.onGain = this.boost.onDry = null;
  }
}
