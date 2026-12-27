/**
 * What the player is doing. One at a time: everything else is deduced from it.
 *
 * driving → exiting → walking ⇄ rooted
 *    ↑ ↓                 ↕ ↕
 *    ↑ thrown → gliding ⇄ ball
 *    entering ← walking
 *
 * held: a tool has him, whatever he was doing on foot (src/adventure/tools). It ends in the air, thrown.
 */
export type PlayerState = 'driving' | 'exiting' | 'walking' | 'entering' | 'thrown' | 'gliding' | 'ball' | 'rooted' | 'held';

/** Pete has a body of his own, and the player moves it. */
export const isAfoot = (state: PlayerState): boolean => state !== 'driving' && state !== 'exiting' && state !== 'entering';

/** Between the seat and the ground: nothing is asked of the player. */
export const isCrossing = (state: PlayerState): boolean => state === 'exiting' || state === 'entering';
