import { heroIdsOf } from '../../state/queries.js'
import { mageGuildLevel } from '../mage-guild.js'
import { getArmyStrength } from '../monster-stacks.js'
import { getHeroPrimarySkills } from '../primary-skills.js'
import { maxSpellPoints } from '../spell-points.js'
import { heroById } from './hero-details.js'
import { resourcesOf } from './kingdoms.js'
import { builtIn, hasBuiltToday, townIdsOf, townOwner } from './towns.js'

const SPELLCASTER_MIN_SPELL_POINTS = 30

function isSpellcaster(hero, definitions) {
  const skills = Object.fromEntries(
    getHeroPrimarySkills({ entity: hero, definitions }).map(({ key, value }) => [key, value])
  )
  return (
    skills.power + skills.knowledge > skills.attack + skills.defense &&
    maxSpellPoints({ entity: hero, definitions }) > SPELLCASTER_MIN_SPELL_POINTS
  )
}

export function guildWorthContextOf(state, townId, definitions) {
  const owner = townOwner(state, townId)
  const spellcastersWorth = heroIdsOf(state, owner)
    .map((heroId) => heroById(state, heroId))
    .filter((hero) => hero && isSpellcaster(hero, definitions))
    .reduce((sum, hero) => sum + getArmyStrength(hero.army, definitions), 0)
  const guildLevelElsewhere = Math.max(
    0,
    ...townIdsOf(state, owner)
      .filter((otherTownId) => otherTownId !== townId)
      .map((otherTownId) => mageGuildLevel(builtIn(state, otherTownId)))
  )
  return { spellcastersWorth, guildLevelElsewhere }
}

export function buildingContextOf(state, townId, { hasWaterForBoats }) {
  const owner = townOwner(state, townId)
  return {
    town: {
      built: builtIn(state, townId),
      hasBuiltToday: hasBuiltToday(state, townId),
      hasWaterForBoats
    },
    builtElsewhere: (buildingId) =>
      townIdsOf(state, owner).some(
        (otherTownId) => otherTownId !== townId && builtIn(state, otherTownId).has(buildingId)
      ),
    treasury: resourcesOf(state, owner)
  }
}
