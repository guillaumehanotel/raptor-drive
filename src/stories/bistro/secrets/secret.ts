import * as THREE from 'three';
import { hearOf } from '../../../atlas/data';
import { save } from '../../../atlas/index';
import { Memory, type Kit } from '../../../canton/sites';
import { Tale } from '../../tale';
import { Bit } from '../bits';
import type { FindId } from './index';

const LABEL: Record<FindId, string> = { valve: 'Montrer la valve à Zélie, au bistrot', ladle: 'Montrer la louche à Zélie, au bistrot', fish: 'Montrer le poisson à Zélie, au bistrot' };
/** What was found, kept with the bistro. */
export const found = (): Partial<Record<FindId, 1 | 2>> => new Memory('bistrot').get('finds', {});
export const keep = (id: FindId, how: 1 | 2): void => new Memory('bistrot').set('finds', { ...found(), [id]: how });

/** One of the places that are only heard of: what is there, and one thing to bring back. */
export class Secret extends Tale {
  protected readonly frame = new THREE.Group();
  protected prize!: Bit;
  private readonly from = new THREE.Vector3(); private rise = -1; private told = 0;
  constructor(kit: Kit, readonly find: FindId) {
    super(kit, 'bistro', 'roots-bistro');
    this.frame.position.copy(this.spot(0, 0, 0)); this.frame.rotation.y = this.site.heading; this.group.add(this.frame); this.frame.updateMatrixWorld(true);
  }
  get taken(): boolean { return !!found()[this.find]; }
  protected async bit(name: string): Promise<Bit> { const one = await Bit.load(this, name); this.frame.add(one.group); await this.kit.frame(); return one; }
  protected local(at: THREE.Vector3, to = new THREE.Vector3()): THREE.Vector3 { return this.frame.worldToLocal(to.copy(at)); }
  protected level(x: number, z: number): number { const at = this.spot(x, 0, z); return this.kit.canton.country.land.height(at.x, at.z) - this.site.at.y; }
  /** It comes to him, turns once over his hat, and goes under the poncho. */
  protected win(): void {
    if (this.taken) return;
    keep(this.find, 1); hearOf(save, 'bistrot');
    this.from.copy(this.prize.group.position); this.rise = 0;
    this.stage.sound.play('latch', this.prize.group.getWorldPosition(new THREE.Vector3()), 0.6, 16, 1.5);
  }
  override update(dt: number): void {
    super.update(dt);
    const { prize, objective, stage: { focus, sound } } = this;
    if (this.rise >= 0 && prize) {
      const t = this.rise += dt, over = this.local(focus); over.y += 2.35 + 0.08 * Math.sin(t * 4);
      const way = THREE.MathUtils.smoothstep(t, 0, 0.8), away = THREE.MathUtils.smoothstep(t, 2.3, 2.8);
      prize.group.visible = away < 1; prize.group.position.lerpVectors(this.from, over, way); prize.group.position.y += 0.6 * Math.sin(way * Math.PI) - away * 1.3; prize.group.rotation.set(0, t * 3.2, 0); prize.group.scale.setScalar(1.25 * (1 - 0.85 * away));
      if (away >= 1) { this.rise = -1; prize.group.scale.setScalar(1); sound.play('cloth', focus, 0.7, 12, 1.1); if (!objective.said) { objective.set(LABEL[this.find]); this.told = 7; } }
    }
    if (this.told > 0 && (this.told -= dt) <= 0 && objective.said === LABEL[this.find]) objective.set('');
  }
  override dispose(): void { if (this.told > 0 && this.objective.said === LABEL[this.find]) this.objective.set(''); super.dispose(); }
}
