import { marks, setAttribute, setHidden, setText, svg } from './svg';
import type { Surface } from './terrain';

const DEG = 180 / Math.PI;
const TILT = { show: 15, hide: 11, steep: 25 }; // degrees
const GRIP = { show: 0.4, hide: 0.5 };
const NOTICE = 0.35; // s, shorter bumps and hops go unmentioned
const LINGER = 2; // s on screen once there is nothing more to say

export interface OffroadState {
  pitch: number; // rad, nose up
  roll: number; // rad, leaning right
  grip: number; // 0..1
  surface: Surface;
  airborne: boolean;
  steer: number; // rad, front wheels, left positive
  contacts: boolean[]; // front left, front right, rear left, rear right
}

const $ = (id: string) => document.querySelector<HTMLElement>(`#${id}`)!;
const degrees = (n: number) => `${Math.round(n) || 0}°`.replace('-', '−');
const lean = (n: number) => Math.round(n * 2) / 2 || 0; // half a degree moves the edge of a gauge by less than a pixel

// Side view facing right, wheels on y = 0.
const SIDE = 'M-34 -9V-19L-31 -20H-7L-4 -31Q-3 -33 0 -33H10Q13 -33 15 -31L22 -21L34 -19Q37 -18 37 -15V-9H31A8.5 8.5 0 0 0 14 -9H-13A8.5 8.5 0 0 0 -30 -9Z';
const SIDE_WINDOWS = 'M-1 -29.5H5V-21.5H-3.5ZM7.5 -29.5H11.5L17.5 -21.5H7.5Z';
// Rear view.
const REAR = 'M-19 -7V-21L-16 -23L-13 -33Q-12 -35 -9 -35H9Q12 -35 13 -33L16 -23L19 -21V-7Z';
const REAR_WINDOW = 'M-12 -24L-9.5 -31.5H9.5L12 -24Z';

/** What the truck feels: shown when the ground has something to say, gone on a quiet track. */
export class Offroad {
  private readonly side: SVGElement;
  private readonly rear: SVGElement;
  private readonly wheels: SVGElement[];
  private readonly panel = $('offroad');
  private ground = '';
  private tilted = false;
  private slipping = false;
  private telling = 0;
  private left = 0;

  constructor() {
    this.side = this.gauge('pitch-gauge', SIDE, SIDE_WINDOWS);
    for (const x of [-21.5, 22.5]) svg('circle', { cx: x, cy: -6, r: 6, class: 'tire' }, this.side);
    this.rear = this.gauge('roll-gauge', REAR, REAR_WINDOW);
    for (const x of [-21, 13]) svg('rect', { x, y: -13, width: 8, height: 13, rx: 2, class: 'tire' }, this.rear);

    const axles = $('drive-gauge');
    svg('path', { d: 'M-17 -41H17M-17 -7H17M0 -41V-7', class: 'shaft' }, axles);
    this.wheels = [[-21, -41], [21, -41], [-21, -7], [21, -7]].map(([x, y]) => {
      const place = svg('g', { transform: `translate(${x} ${y})` }, axles);
      return svg('rect', { x: -5, y: -9, width: 10, height: 18, rx: 2, class: 'wheel' }, place);
    });
  }

  update(s: OffroadState, dt: number): void {
    const [pitch, roll] = [s.pitch * DEG, s.roll * DEG];
    const tilt = Math.max(Math.abs(pitch), Math.abs(roll));
    this.tilted = !s.airborne && tilt > (this.tilted ? TILT.hide : TILT.show);
    this.slipping = !s.airborne && s.grip < (this.slipping ? GRIP.hide : GRIP.show);

    const { rock, salt, gravel, asphalt, dirt, mud } = s.surface;
    const ground = mud > 0.35 ? 'Boue' : asphalt > 0.42 ? 'Bitume' : dirt > 0.35 ? 'Piste'
      : rock > 0.5 ? 'Roche' : salt > 0.5 ? 'Sel' : gravel > 0.5 ? 'Gravier' : 'Sable';
    if (!s.airborne && ground !== this.ground) {
      const label = $('ground');
      label.textContent = ground;
      if (this.ground && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        label.animate([{ translate: '0 70%', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 220, easing: 'ease-out' });
      }
      if (this.ground) this.left = LINGER;
      this.ground = ground;
    }

    this.telling = this.tilted || this.slipping || s.airborne ? this.telling + dt : 0;
    if (this.telling > NOTICE) this.left = LINGER;
    else this.left -= dt;
    setHidden(this.panel, this.left <= 0);
    if (this.panel.hidden) return;

    setAttribute(this.side, 'transform', `rotate(${lean(-pitch)} 0 -14)`);
    setAttribute(this.rear, 'transform', `rotate(${lean(roll)} 0 -14)`);
    setText($('pitch'), degrees(pitch));
    setText($('roll'), degrees(roll));
    $('pitch').classList.toggle('steep', Math.abs(pitch) > TILT.steep);
    $('roll').classList.toggle('steep', Math.abs(roll) > TILT.steep);
    this.wheels.forEach((wheel, i) => {
      wheel.classList.toggle('on', s.contacts[i]);
      if (i < 2) setAttribute(wheel, 'transform', `rotate(${lean(-s.steer * DEG)})`);
    });
    const percent = Math.round(s.grip * 20) * 5;
    setText($('grip'), `${percent} %`);
    $('grip-bar').style.scale = `${percent / 100} 1`;
    $('traction').classList.toggle('low', this.slipping);
  }

  /** Dotted half circle with a silhouette that leans in it. */
  private gauge(id: string, body: string, windows: string): SVGElement {
    const root = $(id);
    svg('path', { d: marks(-90, 90, 10, 43, 46), transform: 'translate(0 -10)', class: 'scale' }, root);
    const truck = svg('g', {}, root);
    svg('path', { d: body, class: 'body' }, truck);
    svg('path', { d: windows, class: 'window' }, truck);
    return truck;
  }
}
