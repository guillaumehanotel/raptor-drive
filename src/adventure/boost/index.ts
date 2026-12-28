import type { Arena } from '../../labs/contract';
import { BoostGauge } from './gauge';
import { settingsOf, StoryBoost, type BoostSettings } from './story-boost';

export { settingsOf, StoryBoost, STYLES, type BoostSettings, type Deed, type Style } from './story-boost';

/** The limited boost and its gauge, in an arena. `arena.remove(boost)` and `arena.remove(gauge)` give free roaming back. */
export function limitBoost(arena: Arena, settings: BoostSettings = settingsOf('sober')): { boost: StoryBoost; gauge: BoostGauge } {
  const boost = new StoryBoost(arena, settings), gauge = new BoostGauge(arena, boost);
  boost.fit();
  arena.add(boost);
  arena.add(gauge);
  return { boost, gauge };
}
