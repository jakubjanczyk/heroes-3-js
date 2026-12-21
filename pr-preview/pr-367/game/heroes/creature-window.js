import {
  getCreatureDamage,
  getStackAttack,
  getStackDefense,
  getStackLuck,
  getStackMorale,
  getStackSpeed
} from './battle-stats.js'
import { NO_SPECIALTY_BONUS, raiseDamage, specialtyCreatureBonus } from './hero-specialty.js'
import { describeMoraleOrLuckValue, getHeroLuck, getHeroMorale } from './morale-and-luck.js'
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

// Shots and Health Left keep their rows when empty: a creature that doesn't shoot, and the top
// creature's health outside battle.
function statRows({ attack, defense, shots = '', damage, health, healthLeft = '', speed }) {
  return [
    { label: 'Attack', value: attack },
    { label: 'Defense', value: defense },
    { label: 'Shots', value: shots },
    { label: 'Damage', value: damage },
    { label: 'Health', value: health },
    { label: 'Health Left', value: healthLeft },
    { label: 'Speed', value: speed }
  ]
}

function statsOf(creature, definition, hero, definitions) {
  const shooter = definition.abilities?.includes('ranged')
  const specialty = hero ? specialtyCreatureBonus(hero, creature, definitions) : NO_SPECIALTY_BONUS
  return statRows({
    attack: withStackValue(
      definition.attack,
      definition.attack + specialty.attack + heroSkill(hero, 'attack', definitions)
    ),
    defense: withStackValue(
      definition.defense,
      definition.defense + specialty.defense + heroSkill(hero, 'defense', definitions)
    ),
    shots: shooter ? String(definition.shots ?? 0) : '',
    damage: damageText(raiseDamage(definition.damage, specialty.damage)),
    health: String(definition.health),
    speed: withStackValue(definition.speed, definition.speed + specialty.speed)
  })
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
    stats: statsOf(creature, definition, hero, definitions),
    abilityText: definition.abilityText ?? '',
    morale: getHeroMorale({ entity: moraleHero, definitions }),
    luck: getHeroLuck({ entity: hero, definitions }),
    spells: []
  }
}

export function describeCreatureWindows({ stacks, hero, definitions }) {
  return (stacks ?? []).map(
    (stack) => stack && describeCreatureWindow({ ...stack, hero, definitions })
  )
}

// A ballista's shots never run out, so it shows none.
function battleShots(stack, definition) {
  if (!stack.shooter || !Number.isFinite(stack.shots)) {
    return ''
  }
  return withStackValue(definition.shots ?? 0, stack.shots)
}

function battleStatsOf(stack, definition) {
  const shotAttack = { melee: !stack.shooter }
  return statRows({
    attack: withStackValue(definition.attack, getStackAttack(stack, shotAttack)),
    defense: withStackValue(definition.defense, getStackDefense(stack)),
    shots: battleShots(stack, definition),
    damage: damageText(getCreatureDamage(stack)),
    health: withStackValue(definition.health, stack.health),
    healthLeft: String(stack.topHealth),
    speed: withStackValue(definition.speed, getStackSpeed(stack))
  })
}

// Effects a creature puts on a stack, such as roots binding it, aren't spells of the book and
// aren't listed.
function spellsOn(stack, definitions) {
  return (stack.spells ?? []).flatMap(({ spellId, roundsLeft }) => {
    const spell = definitions?.spells?.[spellId]
    return spell ? [{ name: spell.name, roundsLeft: roundsLeft ?? null }] : []
  })
}

export function describeBattleCreatureWindow(stack, definitions) {
  const definition = definitions?.monsters?.[stack.creature]
  if (!definition) {
    return null
  }
  return {
    name: definition.name,
    count: stack.count,
    stats: battleStatsOf(stack, definition),
    abilityText: definition.abilityText ?? '',
    morale: describeMoraleOrLuckValue('morale', getStackMorale(stack)),
    luck: describeMoraleOrLuckValue('luck', getStackLuck(stack)),
    spells: spellsOn(stack, definitions)
  }
}
