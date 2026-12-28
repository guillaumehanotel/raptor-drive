import type { Kit, Near } from '../../../canton/sites';

/** A place nobody announces: neither a silhouette nor a name on the ground, only what one hears at the bistro. */
export interface Hidden { id: string; name: string; road: string; /** m along it. */ s: number; radius: number; near: number; load(kit: Kit): Promise<Near> }
export const SECRETS: readonly Hidden[] = [
  { id: 'secret-salt', name: 'Pneus du Cousin', road: 'raccourci-du-sel', s: 1730, radius: 20, near: 330, load: (kit) => import('./salt').then(({ salt }) => salt(kit)) },
  { id: 'secret-canyon', name: 'Le ponton', road: 'fond-du-canyon', s: 4942, radius: 24, near: 330, load: (kit) => import('./canyon').then(({ canyon }) => canyon(kit)) },
  { id: 'secret-tunnel', name: 'La rivière du tunnel', road: 'grande-route', s: 15500, radius: 80, near: 160, load: (kit) => import('./tunnel').then(({ tunnel }) => tunnel(kit)) },
];
/** What one brings back from them, and how far it got: 1 in his poncho, 2 over the counter. */
export type FindId = 'valve' | 'ladle' | 'fish';
export const FIND_IDS: readonly FindId[] = ['ladle', 'valve', 'fish'];
