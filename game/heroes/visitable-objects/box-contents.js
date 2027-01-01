import { hasFullBackpack } from '../artifacts.js'
import { joinCreatures } from '../creature-recruitment.js'
import { MAX_SECONDARY_SKILLS } from '../secondary-skills.js'
import { hasSpellBook, maxLearnableSpellLevel } from '../spell-book.js'
import { getHeroSpellPoints } from '../spell-points.js'
import { listOf } from '../word-lists.js'
import { fillText } from './definitions.js'

export const ATTACKED_MESSAGE = 'You should have known better - you are attacked!'

const CONTENTS_MESSAGES = Object.freeze({
  learns: '{hero} learns something.',
  'spellPoints.gained': '{hero} gains magical energy.',
  'spellPoints.lost': '{hero} loses magical energy.',
  'morale.rises': "{hero}'s spirits rise.",
  'morale.drops': "{hero}'s spirits drop.",
  'luck.rises': "{hero}'s luck increases.",
  'luck.drops': "{hero}'s luck takes a turn for the worse.",
  'resources.found': '{hero} has found treasure.',
  'resources.lost': '{hero} has lost treasure.',
  'artifacts.found': '{hero} has found treasure.',
  'spells.one': '{hero} learns a spell.',
  'spells.many': '{hero} learns spells.',
  'spells.tooHigh':
    ' Unfortunately, you do not have the wisdom to understand the spell, and you are unable to learn it.',
  'spells.noBook': 'Unfortunately, you have no Spell Book to record the spell with.',
  'creatures.one': "A {creatures} joins {hero}'s army.",
  'creatures.many': "{creatures} join {hero}'s army."
})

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

// Creatures with neither a stack of their kind nor a free slot are lost.
function creaturesGroup({ creatures = [] }, { hero, definitions }) {
  const { army, joined } = joinCreatures(hero.army, creatures)
  if (joined.length === 0) {
    return null
  }
  const single = joined.length === 1 && joined[0].count === 1
  const nameOf = ({ creature }) =>
    definitions.monsters?.[creature]?.[single ? 'name' : 'namePlural'] ?? creature
  return {
    messageKeys: [single ? 'creatures.one' : 'creatures.many'],
    gains: [{ type: 'creatures', army, joined }],
    values: { creatures: listOf(joined.map(nameOf)) }
  }
}

export const BATTLE_DEFENDER_BOX_GUARDS = 'BOX_GUARDS'

function contentsGroups(contents, context, treasury) {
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
  return [...groups, ...said]
}

// What the gains of `contentsNotices` come to, under the names a scenario gives contents by.
export function rewardOf(gains) {
  const valuesOf = (type, key) =>
    gains.filter((gain) => gain.type === type).map((gain) => gain[key])
  const only = (type, key) => valuesOf(type, key)[0]
  const reward = {
    experience: only('experience', 'amount'),
    primarySkills: only('primarySkills', 'primarySkills'),
    secondarySkills: gains
      .filter(({ type }) => type === 'secondarySkill')
      .map(({ skill, level }) => ({ skill, level })),
    spellPoints: only('spellPoints', 'amount'),
    morale: only('battleBonus', 'morale'),
    luck: only('battleBonus', 'luck'),
    resources: only('resources', 'resources'),
    artifacts: valuesOf('artifact', 'artifact'),
    spells: valuesOf('spell', 'spell'),
    creatures: only('creatures', 'joined')
  }
  return Object.fromEntries(
    Object.entries(reward).filter(([, value]) => (Array.isArray(value) ? value.length : value))
  )
}

// One message for each group of contents that gives something, in the order they are shown.
export function contentsNotices(contents = {}, context, treasury) {
  return contentsGroups(contents, context, treasury).map(({ messageKeys, gains, values }) => ({
    message: messageKeys
      .map((key) =>
        fillText(
          CONTENTS_MESSAGES[key],
          {},
          { hero: context.hero.name, ...values },
          context.definitions
        )
      )
      .join('')
      .trim(),
    gains
  }))
}
