import RAPIER from '@dimforge/rapier3d-compat';
import { BODY, GROUND, SEEN } from '../../player/character';
import { PACE } from '../../player/locomotion';
import type { City, Edge } from '../../world';
import type { Stage } from '../stage';

/**
 * EVERY STREET, WALKED. A capsule the size of Pete, held to the ground by the same controller with the same limits (the
 * slope he climbs, the step he takes without jumping), is sent along each piece of way of the town, both ways, in the
 * world of the lab: its real ground, its real slabs, its real houses. It never jumps and uses none of his tools: what it
 * walks, anybody walks. Where it stops, the plan promised a way that is not there.
 */
export interface Walk { edge: number; way: string; name: string; kind: string; back: boolean; ok: boolean; why: '' | 'stuck' | 'fell'; got: number; length: number; x: number; y: number; z: number; /** What it was against when it stopped. */ against?: string }
export interface Walked { walks: number; metres: number; failed: Walk[]; stops: { lift: string; stop: string; ok: boolean; x: number; y: number; z: number }[]; seconds: number }

const ON_FOOT = new Set(['road', 'street', 'lane', 'ramp', 'stair', 'bridge', 'footbridge', 'gallery', 'tunnel']);
const DT = 1 / 60, HALF = BODY.height / 2;

export async function walkAll(stage: Stage, city: City, tell: (text: string) => void = () => {}, only?: (edge: Edge) => boolean): Promise<Walked> {
  const { world, ground } = stage, started = performance.now(), flags = RAPIER.QueryFilterFlags.EXCLUDE_SENSORS | RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC;
  const collider = world.createCollider(RAPIER.ColliderDesc.capsule(HALF - BODY.radius, BODY.radius).setCollisionGroups(0x00040003)), controller = world.createCharacterController(0.02);
  controller.setUp({ x: 0, y: 1, z: 0 }); controller.setSlideEnabled(true); controller.setMaxSlopeClimbAngle(GROUND.climb); controller.setMinSlopeSlideAngle(GROUND.climb); controller.enableAutostep(GROUND.step, 0.16, false);
  const was = stage.paused, at = { x: 0, y: 0, z: 0 }, want = { x: 0, y: 0, z: 0 }, loaded = { x: Infinity, z: Infinity };
  stage.paused = true;
  /** The ground as Pete would have it under him: the finest, and solid. */
  const land = (x: number, z: number) => {
    if (Math.hypot(x - loaded.x, z - loaded.z) < 20) return;
    loaded.x = x; loaded.z = z;
    while (ground.follow({ x, z }, 200) > 0);
    world.step();
  };
  const put = () => collider.setTranslation({ x: at.x, y: at.y + HALF, z: at.z });
  let grounded = false, fall = 0;
  /** One step towards a place. Answers how far it went on the flat. */
  const step = (tx: number, tz: number, speed: number) => {
    const away = Math.hypot(tx - at.x, tz - at.z), go = Math.min(away, speed * DT);
    fall = grounded ? -1.5 : Math.max(-40, fall - 22 * DT);
    want.x = away > 1e-6 ? ((tx - at.x) / away) * go : 0; want.z = away > 1e-6 ? ((tz - at.z) / away) * go : 0; want.y = fall * DT;
    if (grounded) controller.enableSnapToGround(GROUND.snap); else controller.disableSnapToGround();
    controller.computeColliderMovement(collider, want, flags, SEEN);
    const moved = controller.computedMovement();
    grounded = controller.computedGrounded();
    at.x += moved.x; at.y += moved.y; at.z += moved.z;
    put();
    return Math.hypot(moved.x, moved.z);
  };
  const walk = (edge: Edge, back: boolean): Walk => {
    const line = back ? [...edge.line].reverse() : edge.line, result: Walk = { edge: edge.id, way: edge.way?.id ?? '', name: edge.way?.name ?? edge.way?.id ?? '', kind: edge.kind, back, ok: true, why: '', got: 0, length: edge.length, x: 0, y: 0, z: 0 };
    // Put down from a hand above the line, never in it: a slab a few centimetres higher than its way would hold the capsule fast.
    at.x = line[0][0]; at.y = line[0][2] + 0.25; at.z = line[0][1];
    land(at.x, at.z);
    put();
    grounded = false; fall = 0;
    let i = 1, still = 0;
    for (let n = 0, most = Math.ceil((edge.length / (PACE.run * DT)) * 4) + 900; i < line.length; n++) {
      const away = Math.hypot(line[i][0] - at.x, line[i][1] - at.z);
      if (away < 0.4) { result.got += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); i++; continue; }
      const made = step(line[i][0], line[i][1], PACE.run);
      still = made < 0.25 * Math.min(away, PACE.run * DT) ? still + 1 : 0;
      if (still > 90 || n > most) {
        result.why = 'stuck';
        const hits: string[] = [];
        for (let c = 0; c < controller.numComputedCollisions(); c++) {
          const hit = controller.computedCollision(c), other = hit?.collider, t = other?.translation(), half = other?.shape instanceof RAPIER.Cuboid ? other.shape.halfExtents : undefined;
          if (hit && t) hits.push(`${half ? `boîte ${(2 * half.x).toFixed(1)} × ${(2 * half.y).toFixed(1)} × ${(2 * half.z).toFixed(1)} m` : 'sol ou forme'} en ${t.x.toFixed(1)}, ${t.y.toFixed(1)}, ${t.z.toFixed(1)}, face ${hit.normal1.x.toFixed(2)}, ${hit.normal1.y.toFixed(2)}, ${hit.normal1.z.toFixed(2)}`);
        }
        // What stands within a stride of him, whether the last step touched it or not.
        const near: string[] = [];
        world.intersectionsWithShape({ x: at.x, y: at.y + HALF, z: at.z }, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Ball(0.9), (other) => {
          const t = other.translation(), half = other.shape instanceof RAPIER.Cuboid ? other.shape.halfExtents : undefined;
          if (other !== collider) near.push(half ? `boîte ${(2 * half.x).toFixed(1)} × ${(2 * half.y).toFixed(1)} × ${(2 * half.z).toFixed(1)} m en ${t.x.toFixed(1)}, ${t.y.toFixed(1)}, ${t.z.toFixed(1)}` : 'sol ou forme');
          return true;
        }, flags, SEEN);
        result.against = `${hits.join(' | ') || (grounded ? 'rien : il piétine' : 'rien : il tombe')} · autour : ${[...new Set(near)].join(' ; ') || 'rien'} · il visait ${line[i][0].toFixed(1)}, ${line[i][2].toFixed(1)}, ${line[i][1].toFixed(1)} à ${away.toFixed(1)} m, pas ${n}`;
        break;
      }
      if (at.y < Math.min(line[i][2], line[i - 1][2]) - 6) { result.why = 'fell'; break; }
      if ((n & 127) === 127) land(at.x, at.z);
    }
    result.ok = !result.why; result.x = at.x; result.y = at.y; result.z = at.z;
    return result;
  };
  const edges = city.edges.filter((edge) => !edge.lift && ON_FOOT.has(edge.kind) && (edge.who === 'car' || edge.who === 'foot') && edge.line.length > 1 && (only?.(edge) ?? true)), failed: Walk[] = [];
  let metres = 0, walks = 0;
  for (let k = 0; k < edges.length; k++) {
    for (const back of [false, true]) { const result = walk(edges[k], back); walks++; metres += result.got; if (!result.ok) failed.push(result); }
    if (k % 12 === 11) { tell(`${k + 1} tronçons sur ${edges.length} · ${failed.length} arrêt${failed.length > 1 ? 's' : ''}`); await new Promise((next) => setTimeout(next)); }
  }
  // The stops of what carries people: one must be able to stand there.
  const stops: Walked['stops'] = [];
  for (const lift of city.plan.lifts) for (const [x, z, y, name] of lift.stops) {
    at.x = x; at.y = y + 0.6; at.z = z;
    land(x, z);
    put();
    grounded = false; fall = 0;
    for (let n = 0; n < 90 && !grounded; n++) step(x, z, 0);
    stops.push({ lift: lift.name, stop: name ?? '', ok: grounded && Math.abs(at.y - y) < 0.6, x, y: at.y, z });
  }
  world.removeCollider(collider, false);
  world.removeCharacterController(controller);
  stage.paused = was;
  return { walks, metres, failed, stops, seconds: (performance.now() - started) / 1000 };
}
