import {
  NECROMANCY_AMPLIFIER,
  necromancyMessage,
  necromancyPercent,
  raiseDead
} from '../../game/heroes/necromancy.js'
import { heroById } from '../../game/heroes/state/hero-details.js'
import { builtIn, townIdsOf } from '../../game/heroes/state/towns.js'
import { heroOwner, viewingPlayer } from '../../game/state/queries.js'
import { APP_UI_NOTICE_OPENED } from '../events.js'
import { shortCreatureName } from './presentation/short-creature-name.js'

function amplifiersOf(current, player) {
  return townIdsOf(current, player).filter((townId) =>
    builtIn(current, townId).has(NECROMANCY_AMPLIFIER)
  ).length
}

// The winner's army with the enemy's dead it raises, and a way to tell the viewing player.
export function armyWithRaisedDead({ state, definitions, battle, heroId, beatenSide, army }) {
  const current = state.get()
  const hero = heroById(current, heroId)
  const owner = heroOwner(current, heroId)
  const percent = hero ? necromancyPercent(hero, amplifiersOf(current, owner), definitions) : 0
  const result = raiseDead({ battle, beatenSide, army, percent })
  const tell = (emit) => {
    if (!result.raised || owner !== viewingPlayer(state.get())) {
      return
    }
    const { creature, count } = result.raised
    const { name = creature, namePlural = name } = definitions?.monsters?.[creature] ?? {}
    emit(APP_UI_NOTICE_OPENED, {
      title: null,
      message: necromancyMessage({ count, name, namePlural }),
      rewards: [
        {
          label: count === 1 ? name : namePlural,
          caption: [String(count)],
          initials: shortCreatureName(name)
        }
      ]
    })
  }
  return { army: result.army, tell }
}
