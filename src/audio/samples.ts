import type { Material } from './impacts';
import type { GrownKind } from './vegetal';

/** Recordings of `public/sounds`, cut by `tools/build-sounds.mjs`: how many takes of each. */
export const TAKES = { crate: 3, tree: 2, bush: 3, barrel: 3, jerrycan: 3, tire: 3, rock: 3, metal: 3, glass: 2, flesh: 6, groan: 7, pain: 2,
  'uruk-growl': 5, 'uruk-roar': 6, 'uruk-attack': 5, 'uruk-pain': 6 } satisfies Record<Material | 'glass' | 'flesh' | 'groan' | 'pain' | `uruk-${'growl' | 'roar' | 'attack' | 'pain'}`, number>;
/** The recordings, and what is computed instead (`vegetal.ts`). */
export type SampleKind = keyof typeof TAKES | GrownKind;
/** Mono, at the rate of the audio context. */
export type Samples = Partial<Record<SampleKind, Float32Array[]>>;

/** A missing file only silences its own sound. */
export async function loadSamples(context: BaseAudioContext): Promise<Samples> {
  const samples: Samples = {};
  await Promise.all((Object.keys(TAKES) as (keyof typeof TAKES)[]).map(async (kind) => {
    const takes = await Promise.all(Array.from({ length: TAKES[kind] }, async (_, n) => {
      const file = `${kind}-${n + 1}.mp3`;
      try {
        const answer = await fetch(`${import.meta.env.BASE_URL}sounds/${file}`);
        if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
        return (await context.decodeAudioData(await answer.arrayBuffer())).getChannelData(0);
      } catch (err) {
        console.error('Sound unavailable', file, err);
        return null;
      }
    }));
    samples[kind] = takes.filter((take) => take !== null);
  }));
  return samples;
}
