import { getHeroLuck, getHeroMorale } from './morale-and-luck.js'
import { getHeroPrimarySkills } from './primary-skills.js'

function heroSkill(hero, key, definitions) {
  if (!hero) {
    return 0
  }
  return getHeroPrimarySkills({ entity: hero, definitions }).find((skill) => skill.key === key)
    .value
}

function withStackValue(own, stack) {
  return own === stack ? String(own) : `${own} (${stack})`
}

function damageText({ min, max }) {
  return min === max ? String(min) : `${min} - ${max}`
}

function statsOf(definition, hero, definitions) {
  const shooter = definition.abilities?.includes('ranged')
  return [
    {
      label: 'Attack',
      value: withStackValue(
        definition.attack,
        definition.attack + heroSkill(hero, 'attack', definitions)
      )
    },
    {
      label: 'Defense',
      value: withStackValue(
        definition.defense,
        definition.defense + heroSkill(hero, 'defense', definitions)
      )
    },
    ...(shooter ? [{ label: 'Shots', value: String(definition.shots ?? 0) }] : []),
    { label: 'Damage', value: damageText(definition.damage) },
    { label: 'Health', value: String(definition.health) },
    { label: 'Speed', value: String(definition.speed) }
  ]
}

function unaffectedByMorale(definition) {
  const abilities = definition.abilities ?? []
  return ['undead', 'warMachine', 'neutralMorale'].some((ability) => abilities.includes(ability))
}

// A garrison stack has no hero, so it shows the creature's own stats and neutral morale and luck.
export function describeCreatureWindow({ creature, count, hero, definitions }) {
  const definition = definitions?.monsters?.[creature]
  if (!definition) {
    return null
  }
  const moraleHero = unaffectedByMorale(definition) ? undefined : hero
  return {
    name: definition.name,
    count,
    stats: statsOf(definition, hero, definitions),
    abilityText: definition.abilityText ?? '',
    morale: getHeroMorale({ entity: moraleHero, definitions }),
    luck: getHeroLuck({ entity: hero, definitions })
  }
}

export function describeCreatureWindows({ stacks, hero, definitions }) {
  return (stacks ?? []).map(
    (stack) => stack && describeCreatureWindow({ ...stack, hero, definitions })
  )
}
