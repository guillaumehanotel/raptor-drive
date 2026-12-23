import type { Kind } from './atlas';
import tank from '@tabler/icons/outline/tank.svg?raw';
import rocket from '@tabler/icons/outline/rocket.svg?raw';
import radar from '@tabler/icons/outline/radar.svg?raw';
import runway from '@tabler/icons/outline/plane-arrival.svg?raw';
import grounded from '@tabler/icons/outline/plane-off.svg?raw';
import fallen from '@tabler/icons/outline/plane-tilt.svg?raw';
import crashed from '@tabler/icons/outline/car-crash.svg?raw';
import pump from '@tabler/icons/outline/gas-station.svg?raw';
import truck from '@tabler/icons/outline/truck.svg?raw';
import block from '@tabler/icons/outline/barrier-block.svg?raw';
import campfire from '@tabler/icons/outline/campfire.svg?raw';
import tower from '@tabler/icons/outline/building-skyscraper.svg?raw';
import drop from '@tabler/icons/outline/droplet.svg?raw';
import barrel from '@tabler/icons/outline/barrel.svg?raw';
import factory from '@tabler/icons/outline/building-factory-2.svg?raw';
import train from '@tabler/icons/outline/train.svg?raw';
import turbine from '@tabler/icons/outline/building-wind-turbine.svg?raw';
import pipes from '@tabler/icons/outline/circles.svg?raw';
import pipeline from '@tabler/icons/outline/pipeline.svg?raw';
import ship from '@tabler/icons/outline/ship.svg?raw';
import palm from '@tabler/icons/outline/beach.svg?raw';
import bone from '@tabler/icons/outline/bone.svg?raw';
import bridge from '@tabler/icons/outline/building-bridge.svg?raw';
import gap from '@tabler/icons/outline/building-bridge-2.svg?raw';
import tunnel from '@tabler/icons/outline/building-tunnel.svg?raw';
import arch from '@tabler/icons/outline/building-arch.svg?raw';
import pyramid from '@tabler/icons/outline/pyramid.svg?raw';
import junction from '@tabler/icons/outline/route.svg?raw';

/** Too small to be marked: see `minor` in atlas.ts. */
type Unmarked = 'sign' | 'barrier' | 'wreck' | 'power' | 'track' | 'pipeline' | 'portal';
type Marked = Exclude<Kind, Unmarked>;
const COLORS = { road: '#2c5f8a', industry: '#8a5a17', military: '#4c6428', ruin: '#9d4228', nature: '#1f7474', crossing: '#5d564e' };
/** 2: worth the trip. 1: a stop on the way. 0: part of the road. */
type Rank = 0 | 1 | 2;

const MARKS: Record<Marked, [svg: string, family: keyof typeof COLORS, rank: Rank]> = {
  fuel: [pump, 'road', 1], truckstop: [truck, 'road', 1], roadblock: [block, 'road', 1],
  ruins: [tower, 'ruin', 2], scrapyard: [crashed, 'ruin', 2], camp: [campfire, 'ruin', 2], crash: [fallen, 'ruin', 2], ships: [ship, 'ruin', 2],
  pump: [drop, 'industry', 2], depot: [barrel, 'industry', 2], plant: [factory, 'industry', 2], railyard: [train, 'industry', 2],
  wind: [turbine, 'industry', 2], pipes: [pipes, 'industry', 2],
  base: [tank, 'military', 2], silo: [rocket, 'military', 2], radar: [radar, 'military', 2], airfield: [runway, 'military', 2], boneyard: [grounded, 'military', 2],
  oasis: [palm, 'nature', 2], fossil: [bone, 'nature', 2], pyramid: [pyramid, 'ruin', 2],
  bridge: [bridge, 'crossing', 0], broken: [gap, 'crossing', 0], tunnel: [tunnel, 'crossing', 0], aqueduct: [arch, 'crossing', 0],
  interchange: [junction, 'crossing', 0], pipe: [pipeline, 'crossing', 0], rail: [train, 'crossing', 0],
};

const BOX = 24; // the icons are drawn in this square
const shapes = new Map<Kind, Path2D>();
function shapeOf(kind: Marked): Path2D {
  let shape = shapes.get(kind);
  if (!shape) {
    shapes.set(kind, shape = new Path2D());
    for (const [tag, d] of MARKS[kind][0].matchAll(/<path[^>]*? d="([^"]+)"[^>]*>/g)) if (!tag.includes('stroke="none"')) shape.addPath(new Path2D(d));
  }
  return shape;
}

export const rankOf = (kind: Kind): Rank => (kind in MARKS ? MARKS[kind as Marked][2] : 0);

/** The disc of a place, `size` across. */
export function drawSite(c: CanvasRenderingContext2D, kind: Kind, x: number, y: number, size: number): void {
  if (!(kind in MARKS)) return;
  c.save();
  c.translate(x, y);
  c.beginPath();
  c.arc(0, 0, size / 2, 0, Math.PI * 2);
  c.fillStyle = COLORS[MARKS[kind as Marked][1]];
  c.fill();
  c.lineWidth = size / 16;
  c.strokeStyle = '#fff1d0';
  c.stroke();
  const scale = (0.66 * size) / BOX;
  c.scale(scale, scale);
  c.translate(-BOX / 2, -BOX / 2);
  c.lineWidth = 2;
  c.lineCap = c.lineJoin = 'round';
  c.stroke(shapeOf(kind as Marked));
  c.restore();
}
