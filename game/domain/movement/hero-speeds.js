export const HERO_SPEEDS = ['walk', 'canter', 'gallop', 'jump']
export const DEFAULT_HERO_SPEED = 'walk'

const SHARE_OF_A_WALKED_STEP = { walk: 1, canter: 1 / 2, gallop: 1 / 4, jump: 0 }

export function stepDurationMs(speed, walkMs) {
  return walkMs * SHARE_OF_A_WALKED_STEP[speed]
}
