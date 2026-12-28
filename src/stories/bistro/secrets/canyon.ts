import * as THREE from 'three';
import { RopeLine } from '../../../adventure/tools/line';
import type { Kit, Near } from '../../../canton/sites';
import { Bit } from '../bits';
import { HOOK, JETTY, ROD, SHOAL } from './plan';
import { Secret } from './secret';

const EARTH = new THREE.Color(0xd9a878), LONG = 2.6; // s to pull what the sand holds
/** The river has gone; somebody still fishes in it, and the fish are still there, out of cans. */
class Canyon extends Secret {
  private readonly shoal: { group: THREE.Group; turn: number; pace: number; own: number }[] = [];
  private float!: Bit; private line!: RopeLine;
  private readonly tip = this.spot(ROD[0], ROD[1], ROD[2]); private readonly end = new THREE.Vector3();
  private pulled = 0; private glad = 0; private clock = 0; private crank = 0; private hauled = false;
  static async raise(kit: Kit): Promise<Canyon> { const one = new Canyon(kit, 'ladle'); try { await one.build(); } catch (error) { one.dispose(); throw error; } return one; }
  private async build(): Promise<void> {
    const { kit, site } = this, foot = this.spot(0, 0, 0);
    this.mood.set({ uSandy: 0.4, uMoss: 0.08, uGrime: 0.3 });
    await this.part('stories.bistro.canyon-jetty', foot, site.heading); await kit.frame();
    await this.part('stories.bistro.canyon-poles', foot, site.heading, { lit: false }); await kit.frame();
    const tins = [await this.bit('canyon-fish0'), await this.bit('canyon-fish1'), await this.bit('canyon-fish2')];
    SHOAL.forEach(([x, z, y, size, kind], k) => { const group = tins[kind].group.clone(); group.position.set(x, y + 0.32 * size, z); group.scale.setScalar(size * 1.6); this.frame.add(group); this.shoal.push({ group, turn: k, pace: 0, own: ((k * 0.618) % 1) - 0.5 }); });
    for (const { group } of tins) group.visible = false;
    this.float = await this.bit('canyon-float');
    this.prize = await this.bit('find-ladle'); this.prize.group.visible = false; this.prize.group.position.set(HOOK[0], this.level(HOOK[0], HOOK[2]) - 0.4, HOOK[2]);
    this.line = new RopeLine(this.stage.scene, () => -1e4, 0.42); this.keep(() => { this.stage.scene.remove(this.line.mesh); this.line.mesh.geometry.dispose(); this.line.mesh.material.dispose(); });
    this.hauled = this.taken;
    await this.bake((x, z) => kit.canton.country.land.height(x, z));
    this.act({
      at: this.spot(HOOK[0], this.level(HOOK[0], HOOK[2]) + 0.5, HOOK[2]), reach: 2.2, weight: 1, label: 'Tirer la ligne', ready: () => !this.hauled, run() {},
      during: (dt) => {
        this.pulled = Math.min(1, this.pulled + dt / LONG); this.crank -= dt;
        if (this.crank <= 0) { this.crank = 0.11; this.stage.sound.play('latch', this.tip, 0.3, 22, 1.9); }
        if (Math.random() < dt * 16) this.sand(1.2);
        if (this.pulled >= 1) this.haul();
      },
    });
  }
  private sand(force: number): void { const at = this.spot(HOOK[0], this.level(HOOK[0], HOOK[2]) + 0.1, HOOK[2]); this.stage.spray.puff(at, new THREE.Vector3((Math.random() - 0.5) * force, force * 0.8, (Math.random() - 0.5) * force), EARTH, 0.16, 1, 2, 0.6, 0.6); }
  private haul(): void {
    this.hauled = true; this.glad = 9;
    for (let k = 0; k < 14; k++) this.sand(3);
    this.stage.sound.play('slide', this.spot(...HOOK), 0.6, 20, 1.3); this.stage.sound.play('creak', this.tip, 0.5, 26, 1.5);
    this.prize.group.position.y = this.level(HOOK[0], HOOK[2]) + 0.3; this.prize.group.visible = true; this.win();
  }
  override update(dt: number): void {
    super.update(dt);
    if (!this.line) return;
    this.line.mesh.visible = this.group.visible;
    if (!this.group.visible) return;
    this.clock += dt; this.glad = Math.max(0, this.glad - dt);
    const { clock, stage: { focus, wind }, site } = this, floor = this.level(HOOK[0], HOOK[2]), low = this.hauled ? JETTY.y - 2.2 : floor + 0.55 + this.pulled * 0.25 + 0.03 * Math.sin(clock * (this.pulled ? 30 : 1.4)), here = this.local(focus);
    this.float.group.position.set(HOOK[0] + (this.hauled ? 0.12 * Math.sin(clock * 1.1) : 0), low, HOOK[2]);
    this.end.copy(this.frame.localToWorld(this.end.copy(this.float.group.position).setY(this.hauled ? low : floor - 0.05))); this.line.draw(this.tip, this.end, this.tip.distanceTo(this.end) * 1.0005, 0.02, dt);
    // All with the wind; when the line gives, all toward him, as if he had dropped bread.
    const { x: wx, y: wz } = wind.direction as { x: number; y: number }, blow = Math.atan2(-wz, wx) - site.heading;
    for (const one of this.shoal) {
      const { x, z } = one.group.position, to = this.glad > 0 ? Math.atan2(-(here.z - z), here.x - x) : blow + 0.5 * Math.sin(clock * 0.31 + z * 0.07) + 0.22 * Math.sin(clock * (0.8 + one.own * 0.3) + one.own * 9), gap = Math.atan2(Math.sin(to - one.turn), Math.cos(to - one.turn));
      one.pace += (gap * 7 - one.pace * 2.6) * Math.min(0.05, dt); one.turn += one.pace * Math.min(0.05, dt);
      one.group.rotation.set(0, one.turn, 0.07 * Math.sin(clock * 1.3 + one.own * 11), 'YXZ');
    }
  }
}
export const canyon = async (kit: Kit): Promise<Near> => (await Canyon.raise(kit)).near();
