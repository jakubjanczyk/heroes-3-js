import { hasFullBackpack } from '../artifacts.js'
import { addToArmy } from '../creature-recruitment.js'
import { MAX_SECONDARY_SKILLS } from '../secondary-skills.js'
import { hasSpellBook, maxLearnableSpellLevel } from '../spell-book.js'
import { getHeroSpellPoints } from '../spell-points.js'

const hasAny = (object) => Object.keys(object ?? {}).length > 0
const total = (resources) => Object.values(resources).reduce((sum, amount) => sum + amount, 0)
const direction = (amount, up, down) => (amount > 0 ? up : down)

const LEVELS = Object.freeze(['BASIC', 'ADVANCED', 'EXPERT'])

function learnableSkill(hero, { skill, level }) {
  const known = hero.secondarySkills.find((owned) => owned.skill === skill)
  if (known) {
    return LEVELS.indexOf(known.level) < LEVELS.indexOf(level)
  }
  return hero.secondarySkills.length < MAX_SECONDARY_SKILLS
}

function spellPointsGain(amount, { hero, definitions }) {
  const current = getHeroSpellPoints({ entity: hero, definitions }).value
  const spellPoints = Math.max(0, current + amount)
  return { type: 'spellPoints', spellPoints, amount: spellPoints - current }
}

function battleBonusGains({ morale = 0, luck = 0 }) {
  return morale || luck ? [{ type: 'battleBonus', morale, luck }] : []
}

// The first group's message names the last of its kinds the box gives.
function learningKey({ experience, primarySkills, secondarySkills, spellPoints, morale, luck }) {
  const keys = [
    (experience || hasAny(primarySkills) || secondarySkills?.length) && 'learns',
    spellPoints && direction(spellPoints, 'spellPoints.gained', 'spellPoints.lost'),
    morale && direction(morale, 'morale.rises', 'morale.drops'),
    luck && direction(luck, 'luck.rises', 'luck.drops')
  ]
  return keys.filter(Boolean).at(-1)
}

function learningGains(contents, context) {
  const { experience, primarySkills, secondarySkills = [], spellPoints } = contents
  return [
    ...(experience ? [{ type: 'experience', amount: experience }] : []),
    ...(hasAny(primarySkills) ? [{ type: 'primarySkills', primarySkills }] : []),
    ...secondarySkills
      .filter((skill) => learnableSkill(context.hero, skill))
      .map(({ skill, level }) => ({ type: 'secondarySkill', skill, level })),
    ...(spellPoints ? [spellPointsGain(spellPoints, context)] : []),
    ...battleBonusGains(contents)
  ]
}

// A loss takes no more than the player has.
function resourcesChange(resources = {}, treasury = {}) {
  return Object.fromEntries(
    Object.entries(resources)
      .map(([type, amount]) => [type, Math.max(amount, -(treasury[type] ?? 0))])
      .filter(([, amount]) => amount !== 0)
  )
}

function resourcesGains(contents, treasury) {
  const resources = resourcesChange(contents.resources, treasury)
  return hasAny(resources) ? [{ type: 'resources', resources }] : []
}

// A hero with a full backpack loses the artifacts.
function artifactGains({ artifacts = [] }, { hero }) {
  return hasFullBackpack(hero.artifacts)
    ? []
    : artifacts.map((artifact) => ({ type: 'artifact', artifact }))
}

function spellsKey(count) {
  if (count === 0) {
    return null
  }
  return count === 1 ? 'spells.one' : 'spells.many'
}

// With no spell book or too little Wisdom the message says why; a known spell is not mentioned.
function spellsGroup({ spells = [] }, { hero, definitions }) {
  if (spells.length === 0) {
    return null
  }
  if (!hasSpellBook(hero)) {
    return { messageKeys: ['spells.noBook'], gains: [] }
  }
  const unknown = spells.filter((spell) => !(hero.spells ?? []).includes(spell))
  const maxLevel = maxLearnableSpellLevel(hero)
  const learnable = unknown.filter((spell) => (definitions.spells?.[spell]?.level ?? 0) <= maxLevel)
  const messageKeys = [
    spellsKey(learnable.length),
    learnable.length < unknown.length && 'spells.tooHigh'
  ].filter(Boolean)
  return { messageKeys, gains: learnable.map((spell) => ({ type: 'spell', spell })) }
}

function joinNames(names) {
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]
}

// Creatures with neither a stack of their kind nor a free slot are lost.
function creaturesGroup({ creatures = [] }, { hero, definitions }) {
  let army = hero.army
  const joined = []
  for (const { creature, count } of creatures) {
    const joinedArmy = addToArmy(army, creature, count)
    if (joinedArmy) {
      army = joinedArmy
      joined.push({ creature, count })
    }
  }
  if (joined.length === 0) {
    return null
  }
  const single = joined.length === 1 && joined[0].count === 1
  const nameOf = ({ creature }) =>
    definitions.monsters?.[creature]?.[single ? 'name' : 'namePlural'] ?? creature
  return {
    messageKeys: [single ? 'creatures.one' : 'creatures.many'],
    gains: [{ type: 'creatures', army, joined }],
    values: { creatures: joinNames(joined.map(nameOf)) }
  }
}

// What opening the box gives, one message for each group that gives something, in the order
// they are shown; one 'empty' message when nothing is given.
export const BATTLE_DEFENDER_BOX_GUARDS = 'BOX_GUARDS'

export function boxContentsGroups(contents = {}, context, treasury) {
  const resources = resourcesGains(contents, treasury)
  const groups = [
    { messageKeys: [learningKey(contents)], gains: learningGains(contents, context) },
    {
      messageKeys: [
        total(resources[0]?.resources ?? {}) < 0 ? 'resources.lost' : 'resources.found'
      ],
      gains: resources
    },
    { messageKeys: ['artifacts.found'], gains: artifactGains(contents, context) }
  ].filter(({ gains }) => gains.length > 0)
  const said = [spellsGroup(contents, context), creaturesGroup(contents, context)].filter(
    (group) => group?.messageKeys.length > 0
  )
  const all = [...groups, ...said]
  return all.length > 0 ? all : [{ messageKeys: ['empty'], gains: [] }]
}
