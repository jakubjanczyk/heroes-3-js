import { artifactBonuses } from './artifacts.js'

export const FALLEN_OVERBOARD =
  'A whirlpool engulfs your ship.  Some of your army has fallen overboard.'

const fightValueOf = ({ creature, count }, definitions) =>
  (definitions.monsters[creature].fightValue ?? 0) * count

const isProtected = ({ artifacts }, definitions) =>
  artifactBonuses(artifacts, 'protectsFromWhirlpools', definitions).length > 0

function weakestSlot(army, definitions) {
  const values = army.map((stack) =>
    stack ? fightValueOf(stack, definitions) : Number.POSITIVE_INFINITY
  )
  return values.indexOf(Math.min(...values))
}

// null when nothing is lost.
export function lossInWhirlpool(hero, definitions) {
  const creatureCount = hero.army.reduce((sum, stack) => sum + (stack?.count ?? 0), 0)
  if (creatureCount <= 1 || isProtected(hero, definitions)) {
    return null
  }

  const slot = weakestSlot(hero.army, definitions)
  const { creature, count } = hero.army[slot]
  const left = Math.floor(count / 2)
  return {
    army: hero.army.with(slot, left > 0 ? { ...hero.army[slot], count: left } : null),
    lost: { creature, count: count - left }
  }
}
