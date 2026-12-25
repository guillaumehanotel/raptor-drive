import * as THREE from 'three';
import { MOTORS } from './audio/motors';
import { clock } from './hud';
import { logoOf, onAir, type RadioPlayer } from './radio/player';
import { splitName } from './radio/wheel';

const COLORS = { glass: '#0b0d0f', bone: '#f2efe6', muted: '#8f9089', amber: '#e9a34b', red: '#e5533d' };
const FONT = '"Barlow Condensed", sans-serif';

const CLUSTER = { width: 1024, height: 452 }; // px, the proportions of the panel behind the steering wheel
const DIAL = { radius: 178, y: 246, left: 196, right: 828, from: -130, to: 130 }; // degrees clockwise from the top
const MAX_RPM = 7;
const RED_RPM = MOTORS.ranger.redline / 1000; // the only cabin with working dials
const MAX_KMH = 220;

// The whole center console is one picture, standing upside down. The screen is this part of it, in shares.
const CONSOLE = { width: 768, height: 1536 };
const SCREEN = { x: 38 / 256, y: 295 / 512, width: 180 / 256, height: 150 / 512 };
const PAGE = { width: 600, height: 375 }; // px, drawn at the real proportions of the screen

export interface Gauges {
  speed: number; // m/s
  rpm: number;
  gear: string;
  hour: number;
}

/** Working instruments: the dials behind the steering wheel and the radio on the center screen. */
export class Cabin {
  private readonly dials = canvas(CLUSTER.width, CLUSTER.height);
  private readonly face = canvas(CLUSTER.width, CLUSTER.height);
  private readonly console = canvas(CONSOLE.width, CONSOLE.height);
  private readonly dialTexture: THREE.CanvasTexture;
  private readonly consoleTexture: THREE.CanvasTexture;
  private readonly panel: CanvasImageSource;
  private readonly logo = new Image();
  private shown = '';
  private page = '';

  constructor(truck: THREE.Object3D, private readonly radio: RadioPlayer | null) {
    const materials = new Map<string, THREE.MeshStandardMaterial>();
    truck.traverse((o) => {
      if (o instanceof THREE.Mesh) materials.set(o.material.name, o.material);
    });
    const show = (name: string, source: HTMLCanvasElement) => {
      const material = materials.get(name)!;
      const old = material.map!;
      const texture = new THREE.CanvasTexture(source);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.flipY = false;
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = 8;
      material.map = material.emissiveMap = texture;
      return { texture, picture: old.image as CanvasImageSource };
    };
    this.dialTexture = show('Interieur_speed', this.dials.canvas).texture;
    const { texture, picture } = show('Interieur_consol', this.console.canvas);
    this.consoleTexture = texture;
    this.panel = picture;
    this.logo.crossOrigin = 'anonymous'; // from another site, it could not be copied to the graphics card otherwise
    this.logo.onload = () => { this.page = ''; };
    this.drawFace();
    this.update({ speed: 0, rpm: 0, gear: '1', hour: 12 });
  }

  update(s: Gauges): void {
    const kmh = Math.abs(s.speed) * 3.6;
    // Uploading a picture costs: only when something visibly moved.
    const key = `${Math.round(kmh * 2)} ${Math.round(s.rpm / 25)} ${s.gear}`;
    if (key !== this.shown) {
      this.shown = key;
      this.drawDials(kmh, s.rpm / 1000, s.gear);
      this.dialTexture.needsUpdate = true;
    }
    const station = this.radio?.stations[this.radio.station];
    const page = `${clock(s.hour)} ${this.radio?.station} ${station && this.radio?.playing?.file}`;
    if (page === this.page) return;
    if (station) {
      const logo = new URL(logoOf(station), location.href).href;
      if (this.logo.src !== logo) this.logo.src = logo;
    }
    this.page = page;
    this.drawConsole(clock(s.hour));
    this.consoleTexture.needsUpdate = true;
  }

  private drawFace(): void {
    const c = this.face;
    c.fillStyle = COLORS.glass;
    c.fillRect(0, 0, CLUSTER.width, CLUSTER.height);
    const dial = (x: number, max: number, major: number, minor: number, red: number, label: (v: number) => string) => {
      c.save();
      c.translate(x, DIAL.y);
      c.strokeStyle = 'rgb(242 239 230 / 0.16)';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(0, 0, DIAL.radius + 8, 0, 2 * Math.PI);
      c.stroke();
      for (let v = 0; v <= max + 1e-6; v += minor) {
        const big = Math.abs(v / major - Math.round(v / major)) < 1e-6;
        const [sin, cos] = direction(v / max);
        const inner = DIAL.radius - (big ? 30 : 16);
        c.strokeStyle = v >= red ? COLORS.red : big ? COLORS.bone : COLORS.muted;
        c.lineWidth = big ? 7 : 3;
        c.beginPath();
        c.moveTo(sin * inner, -cos * inner);
        c.lineTo(sin * DIAL.radius, -cos * DIAL.radius);
        c.stroke();
        if (!big) continue;
        c.fillStyle = v >= red ? COLORS.red : COLORS.bone;
        text(c, label(v), sin * (inner - 30), -cos * (inner - 30), 700, 44);
      }
      c.restore();
    };
    dial(DIAL.left, MAX_RPM, 1, 0.25, RED_RPM, String);
    dial(DIAL.right, MAX_KMH, 40, 10, Infinity, String);
    c.fillStyle = COLORS.muted;
    text(c, '× 1000', DIAL.left, DIAL.y + 92, 600, 30);
    text(c, 'km/h', DIAL.right, DIAL.y + 92, 600, 30);
  }

  private drawDials(kmh: number, thousands: number, gear: string): void {
    const c = this.dials;
    c.save();
    upright(c);
    c.drawImage(this.face.canvas, 0, 0);
    const needle = (x: number, share: number) => {
      const [sin, cos] = direction(Math.min(share, 1.02));
      c.strokeStyle = COLORS.amber;
      c.lineWidth = 9;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x - sin * 26, DIAL.y + cos * 26);
      c.lineTo(x + sin * (DIAL.radius - 14), DIAL.y - cos * (DIAL.radius - 14));
      c.stroke();
      c.fillStyle = COLORS.bone;
      c.beginPath();
      c.arc(x, DIAL.y, 13, 0, 2 * Math.PI);
      c.fill();
    };
    needle(DIAL.left, thousands / MAX_RPM);
    needle(DIAL.right, kmh / MAX_KMH);
    const middle = (DIAL.left + DIAL.right) / 2;
    c.fillStyle = COLORS.bone;
    text(c, String(Math.round(kmh)), middle, 186, 700, 138);
    c.fillStyle = COLORS.amber;
    c.fillRect(middle - 42, 262, 84, 88);
    c.fillStyle = COLORS.glass;
    text(c, gear, middle, 308, 700, 78);
    c.restore();
  }

  private drawConsole(time: string): void {
    const c = this.console;
    const { width: w, height: h } = CONSOLE;
    c.drawImage(this.panel, 0, 0, w, h);
    c.save();
    // In the picture turned upside up, the screen is found from the opposite corner.
    upright(c);
    c.translate((1 - SCREEN.x - SCREEN.width) * w, (1 - SCREEN.y - SCREEN.height) * h);
    c.scale((SCREEN.width * w) / PAGE.width, (SCREEN.height * h) / PAGE.height);
    c.beginPath();
    c.rect(0, 0, PAGE.width, PAGE.height);
    c.clip();
    c.fillStyle = COLORS.glass;
    c.fillRect(0, 0, PAGE.width, PAGE.height);
    c.fillStyle = COLORS.bone;
    text(c, time, PAGE.width - 28, 40, 600, 44, 'right');
    const station = this.radio?.stations[this.radio.station];
    const { name, host } = splitName(station);
    c.fillStyle = COLORS.amber;
    text(c, (host || name).toUpperCase(), 28, 40, 700, 46, 'left', 400);
    if (station) {
      const track = this.radio!.playing ?? station.tracks[onAir(station).track];
      const size = 190;
      if (this.logo.complete && this.logo.naturalWidth) c.drawImage(this.logo, 28, 118, size, size);
      c.fillStyle = COLORS.bone;
      text(c, track.title, 244, 178, 700, 58, 'left', PAGE.width - 264);
      c.fillStyle = COLORS.muted;
      text(c, track.artist, 244, 246, 600, 46, 'left', PAGE.width - 264);
    }
    c.restore();
  }
}

function canvas(width: number, height: number): CanvasRenderingContext2D {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  return element.getContext('2d')!;
}

/** The model wears its pictures upside down. */
function upright(c: CanvasRenderingContext2D): void {
  c.translate(c.canvas.width, c.canvas.height);
  c.rotate(Math.PI);
}

function direction(share: number): [number, number] {
  const angle = ((DIAL.from + (DIAL.to - DIAL.from) * share) * Math.PI) / 180;
  return [Math.sin(angle), Math.cos(angle)];
}

/** Squeezed a little when too long, then cut. */
function text(c: CanvasRenderingContext2D, words: string, x: number, y: number, weight: number, size: number, align: CanvasTextAlign = 'center', room = Infinity): void {
  c.font = `${weight} ${size}px ${FONT}`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  let cut = words;
  while (cut.length > 1 && c.measureText(cut).width > room * 1.25) cut = `${cut.replace(/…$/, '').slice(0, -1).trimEnd()}…`;
  if (room < Infinity) c.fillText(cut, x, y, room);
  else c.fillText(cut, x, y);
}
