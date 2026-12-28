import * as THREE from 'three';
import type { Kit, Near } from '../../../canton/sites';
import type { Bit } from '../bits';
import { NAILS, SHOP } from './plan';
import { Secret } from './secret';

/** « Le raccourci coûte un pneu. Je vends aussi le pneu. » His board, his bell, his till. */
class Salt extends Secret {
  private board!: Bit; private lid!: Bit;
  private aside = 0; private open = 0; private before = 0; private opening = -1;
  static async raise(kit: Kit): Promise<Salt> { const one = new Salt(kit, 'valve'); try { await one.build(); } catch (error) { one.dispose(); throw error; } return one; }
  private get cleared(): boolean { return this.kit.memory.get('cleared', false); }
  private async build(): Promise<void> {
    const { kit, site } = this;
    this.mood.set({ uSandy: 0.42, uGrime: 0.3 });
    await this.part('stories.bistro.salt-shop', this.spot(0, this.level(SHOP.till[0], 0) - 0.02, 0), site.heading); await kit.frame();
    this.board = await this.bit('salt-nails');
    const till = await this.bit('salt-till'), lift = this.level(SHOP.till[0], 0) - 0.02, [x, y, z] = SHOP.till;
    till.group.position.set(x, y + lift, z);
    this.lid = await this.bit('salt-lid'); this.lid.group.position.set(x + 0.15, y + 0.2 + lift, z);
    this.prize = await this.bit('find-valve'); this.prize.group.position.set(x, y + 0.06 + lift, z); this.prize.group.scale.setScalar(0.6); this.prize.group.visible = false;
    this.open = this.taken ? 1 : 0; this.aside = this.cleared ? 1 : 0; this.lay();
    await this.bake((px, pz) => kit.canton.country.land.height(px, pz));
    this.act({ at: this.spot(0.9, 0.3, NAILS.z), reach: 2.6, weight: 1, label: 'Retirer la planche à clous', ready: () => !this.cleared && !this.hands.carry.load, run: () => { kit.memory.set('cleared', true); this.stage.sound.play('creak', this.spot(0, 0.2, NAILS.z), 0.6, 18, 1.3); } });
    this.act({ at: this.spot(x, 0.6, z), reach: 2.0, label: 'Ouvrir la caisse', ready: () => !this.taken && this.opening < 0, run: () => { this.opening = 0; this.stage.sound.play('latch', this.spot(x, y, z), 0.7, 16, 1.3); } });
  }
  private lay(): void {
    const { aside, board: { group } } = this, t = THREE.MathUtils.smoothstep(aside, 0, 1), [x, y, z] = SHOP.lean;
    group.position.set(x * t, this.level(0, NAILS.z) * (1 - t) + 0.02 + y * t + 1.1 * Math.sin(t * Math.PI), NAILS.z + (z - NAILS.z) * t); group.rotation.set(1.28 * t, 0.06 + (Math.PI / 2 - 0.06) * t, 0, 'YXZ');
    this.lid.group.rotation.z = -1.9 * this.open;
  }
  private ring(): void { const { sound } = this.stage, at = this.spot(...SHOP.bell); for (let k = 0; k < 4; k++) sound.play('crossing-bell', at, 0.5 - k * 0.09, 46, 1.9, k * 0.19); }
  override update(dt: number): void {
    super.update(dt);
    if (!this.board || !this.group.visible) return;
    const { x, z } = this.local(this.stage.focus), side = Math.sign(z - NAILS.z);
    // Whoever rolls over it rings for the salesman.
    if (!this.cleared && side !== this.before && this.before && Math.abs(x) < NAILS.half + 0.8 && Math.abs(z - NAILS.z) < 6) { this.ring(); this.stage.sound.play('crack', this.spot(x, 0.1, NAILS.z), 0.4, 20, 1.7); }
    this.before = side;
    const moving = (this.cleared && this.aside < 1) || (this.opening >= 0 && this.open < 1);
    if (this.cleared) this.aside = Math.min(1, this.aside + dt / 0.9);
    if (this.opening >= 0) { this.opening += dt; this.open = Math.min(1, this.open + dt / 0.35); if (this.opening > 0.45 && !this.taken) { this.prize.group.visible = true; this.win(); this.ring(); } }
    if (moving) this.lay();
  }
}
export const salt = async (kit: Kit): Promise<Near> => (await Salt.raise(kit)).near();
