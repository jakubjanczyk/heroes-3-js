import {
  artifactExpertSpells,
  artifactScrollSpells,
  artifactSpellDamagePercent,
  artifactSpellSchools,
  artifactSpells
} from './artifacts.js'
import { castRuleOf, spellTargeting } from './battle-spells.js'
import {
  specialtySpellDamagePercent,
  specialtySpellPercent,
  withSkillSpecialty
} from './hero-specialty.js'
import { getHeroPrimarySkills } from './primary-skills.js'
import { secondarySkillLevel } from './secondary-skills.js'
import { getHeroSpellPoints } from './spell-points.js'

export const SPELL_SCHOOLS = Object.freeze(['AIR', 'EARTH', 'FIRE', 'WATER'])
export const ALL_SCHOOLS = 'ALL'

// The order spells of one level are sorted in, which is not the order of the bookmarks.
const SCHOOL_SORT_ORDER = Object.freeze(['AIR', 'FIRE', 'EARTH', 'WATER'])
const SCHOOL_SKILLS = Object.freeze({
  AIR: 'AIR_MAGIC',
  EARTH: 'EARTH_MAGIC',
  FIRE: 'FIRE_MAGIC',
  WATER: 'WATER_MAGIC'
})
const SKILL_LEVELS = Object.freeze({ BASIC: 1, ADVANCED: 2, EXPERT: 3 })
const SORCERY_BONUS_PERCENT = Object.freeze({ BASIC: 5, ADVANCED: 10, EXPERT: 15 })
const SKILL_LEVEL_SHORT_NAMES = Object.freeze(['', 'Bas', 'Adv', 'Exp'])
const SPELL_LEVEL_NAMES = Object.freeze(['', '1st lev', '2nd lev', '3rd lev', '4th lev', '5th lev'])

const SPELLS_PER_SPREAD = 12
// A school's first spread shows the school's picture in the first two places.
const SCHOOL_HEADING_PLACES = 2

export function hasSpellBook(hero) {
  return Boolean(hero?.spellBook)
}

// A special spell is never learnt; only a worn artifact gives it.
export function knownSpells(hero, definitions) {
  const learnt = (hero?.spells ?? []).filter((id) => !definitions?.spells?.[id]?.special)
  return [
    ...new Set([
      ...learnt,
      ...artifactSpells(hero?.artifacts, definitions),
      ...schoolSpellsFromArtifacts(hero, definitions),
      ...(hasSpellBook(hero) ? artifactScrollSpells(hero?.artifacts, definitions) : [])
    ])
  ]
}

// A Tome needs a spell book, and never gives a special spell.
function schoolSpellsFromArtifacts(hero, definitions) {
  if (!hasSpellBook(hero)) {
    return []
  }
  const schools = artifactSpellSchools(hero?.artifacts, definitions)
  return Object.entries(definitions?.spells ?? {})
    .filter(
      ([, spell]) => !spell.special && (spell.schools ?? []).some((school) => schools.has(school))
    )
    .map(([id]) => id)
}

export function skillLevelOf(hero, skillId) {
  return SKILL_LEVELS[secondarySkillLevel(hero, skillId)] ?? 0
}

const ALWAYS_LEARNABLE_LEVEL = 2

export function maxLearnableSpellLevel(hero) {
  return ALWAYS_LEARNABLE_LEVEL + skillLevelOf(hero, 'WISDOM')
}

function schoolSkillLevel(hero, school) {
  return skillLevelOf(hero, SCHOOL_SKILLS[school])
}

// A spell of several schools is cast with the best of the hero's skills in them.
export function spellSkillLevel(hero, spell, definitions) {
  const isExpertByArtifact = artifactExpertSpells(hero?.artifacts, definitions).some(
    (id) => definitions.spells?.[id] === spell
  )
  if (isExpertByArtifact) {
    return SKILL_LEVELS.EXPERT
  }
  return Math.max(0, ...(spell.schools ?? []).map((school) => schoolSkillLevel(hero, school)))
}

export const castsOnAllStacks = (hero, spell, definitions) =>
  Boolean(spell?.targets) ||
  Boolean(spell?.earthquake) ||
  (Boolean(castRuleOf(spell)?.allAtExpert) &&
    spellSkillLevel(hero, spell, definitions) === SKILL_LEVELS.EXPERT)

export function spellCost(hero, spell, definitions, costChange = 0) {
  const cost = spell.costs?.[spellSkillLevel(hero, spell, definitions)] ?? spell.costs?.[0] ?? 0
  return Math.max(0, cost + costChange)
}

const powerOf = (hero, definitions) =>
  getHeroPrimarySkills({ entity: hero, definitions }).find(({ key }) => key === 'power').value

const sorceryPercentOf = (hero, definitions) =>
  withSkillSpecialty(
    hero,
    'SORCERY',
    definitions,
    SORCERY_BONUS_PERCENT[secondarySkillLevel(hero, 'SORCERY')] ?? 0
  )

const orbPercentOf = (hero, spell, definitions) =>
  artifactSpellDamagePercent(hero.artifacts, spell.schools ?? [], definitions)

export const raiseByPercent = (value, percent) => Math.floor((value * (100 + percent)) / 100)

// No skill in the school casts as Basic: the data repeats Basic's base for it.
export function spellDamage({ hero, spell, definitions }) {
  if (!spell.damage) {
    return 0
  }
  const power = powerOf(hero, definitions)
  const { base, perPower } = spell.damage
  const raisedBySorcery = raiseByPercent(
    base[spellSkillLevel(hero, spell, definitions)] + perPower * power,
    sorceryPercentOf(hero, definitions)
  )
  const raisedBySpecialty = raiseByPercent(
    raisedBySorcery,
    specialtySpellDamagePercent(hero, spellIdOf(spell, definitions), definitions)
  )
  return raiseByPercent(raisedBySpecialty, orbPercentOf(hero, spell, definitions))
}

export const healingAt = (spell, { skillLevel, power }) =>
  spell.heals.base[skillLevel] + spell.heals.perPower * power

export const spellHealing = ({ hero, spell, definitions }) =>
  healingAt(spell, {
    skillLevel: spellSkillLevel(hero, spell, definitions),
    power: powerOf(hero, definitions)
  })

// Each effect's value at the hero's skill level, for as many rounds as the hero's Power, or no
// rounds for a spell that lasts until the battle ends. One that ends on the stack's turn in the
// next round is cast for two.
function lastingRounds({ untilBattleEnds, untilOwnTurn, untilOwnAttack }, power) {
  if (untilBattleEnds || untilOwnAttack) {
    return null
  }
  return untilOwnTurn ? 2 : power
}

export function sacrificeHealing({ hero, spell, definitions, sacrificed }) {
  const extra = spell.sacrifices.healthPerCreature[spellSkillLevel(hero, spell, definitions)]
  return (powerOf(hero, definitions) + sacrificed.health + extra) * sacrificed.count
}

export const cloneRounds = (hero, definitions) => powerOf(hero, definitions)

export function lastingAt(spell, { skillLevel, power, sorceryPercent = 0, orbPercent = 0 }) {
  const effects = Object.fromEntries(
    Object.entries(spell.lasting.effects).map(([key, values]) => [key, values[skillLevel]])
  )
  if (spell.lasting.raisedBySorcery) {
    effects.sorceryPercent = sorceryPercent
    effects.orbPercent = orbPercent
  }
  return { effects, rounds: lastingRounds(spell.lasting, power) }
}

export const spellLasting = ({ hero, spell, definitions }) =>
  lastingAt(spell, {
    skillLevel: spellSkillLevel(hero, spell, definitions),
    power: powerOf(hero, definitions),
    sorceryPercent: sorceryPercentOf(hero, definitions),
    orbPercent: orbPercentOf(hero, spell, definitions)
  })

function healthLimit({ hero, spell, definitions }) {
  const limit = spell.lasting?.healthLimit
  return limit
    ? limit.base[spellSkillLevel(hero, spell, definitions)] +
        limit.perPower * powerOf(hero, definitions)
    : null
}

const spellIdOf = (spell, definitions) =>
  Object.keys(definitions?.spells ?? {}).find((id) => definitions.spells[id] === spell) ?? null

const HIGHEST_TIER = 7

function healthLimitByTier({ hero, spell, definitions }, spellId) {
  const limit = healthLimit({ hero, spell, definitions })
  return limit
    ? Array.from({ length: HIGHEST_TIER }, (_, index) =>
        raiseByPercent(limit, specialtySpellPercent(hero, spellId, index + 1, definitions))
      )
    : null
}

export function battleSpellTargeting({ hero, spell, definitions }) {
  const spellId = spellIdOf(spell, definitions)
  return spellTargeting(spell, spellSkillLevel(hero, spell, definitions), {
    healthBelowByTier: healthLimitByTier({ hero, spell, definitions }, spellId),
    spellId
  })
}

function popupText(spell, description, damage) {
  return damage > 0 && !spell.damageInDescription
    ? `${description} Does ${damage} points of damage.`
    : description
}

function schoolSortIndex(spell) {
  return Math.min(...(spell.schools ?? []).map((school) => SCHOOL_SORT_ORDER.indexOf(school)))
}

function compareSpells(a, b) {
  return (
    a.level - b.level || schoolSortIndex(a) - schoolSortIndex(b) || a.name.localeCompare(b.name)
  )
}

function describeSpell(id, spell, { hero, spellPoints, definitions, extraCost }) {
  const skillLevel = spellSkillLevel(hero, spell, definitions)
  const levelName = SPELL_LEVEL_NAMES[spell.level] ?? ''
  const cost = spellCost(hero, spell, definitions, extraCost)
  const description = spell.descriptions?.[skillLevel] ?? { title: spell.name, text: '' }
  return {
    id,
    name: spell.name,
    levelText: skillLevel > 0 ? `${levelName}/${SKILL_LEVEL_SHORT_NAMES[skillLevel]}` : levelName,
    cost,
    canAfford: cost <= spellPoints,
    schools: spell.schools ?? [],
    statusText: `${spell.name} (${levelName})`,
    description,
    popupText: popupText(spell, description.text, spellDamage({ hero, spell, definitions }))
  }
}

function spellsInBook({ hero, definitions, kind, school, extraCost }) {
  const { value: spellPoints } = getHeroSpellPoints({ entity: hero, definitions })
  return knownSpells(hero, definitions)
    .map((id) => [id, definitions?.spells?.[id]])
    .filter(
      ([, spell]) =>
        spell && spell.kind === kind && (school === ALL_SCHOOLS || spell.schools?.includes(school))
    )
    .sort(([, a], [, b]) => compareSpells(a, b))
    .map(([id, spell]) => describeSpell(id, spell, { hero, spellPoints, definitions, extraCost }))
}

function spreadsOf(spells, school) {
  if (school === ALL_SCHOOLS) {
    return Math.max(1, Math.ceil(spells.length / SPELLS_PER_SPREAD))
  }
  const onFirstSpread = SPELLS_PER_SPREAD - SCHOOL_HEADING_PLACES
  return 1 + Math.max(0, Math.ceil((spells.length - onFirstSpread) / SPELLS_PER_SPREAD))
}

function spellsOnSpread(spells, school, spread) {
  if (school === ALL_SCHOOLS) {
    return spells.slice(spread * SPELLS_PER_SPREAD, (spread + 1) * SPELLS_PER_SPREAD)
  }
  const start =
    spread === 0 ? 0 : SPELLS_PER_SPREAD - SCHOOL_HEADING_PLACES + (spread - 1) * SPELLS_PER_SPREAD
  const end = spread === 0 ? SPELLS_PER_SPREAD - SCHOOL_HEADING_PLACES : start + SPELLS_PER_SPREAD
  return spells.slice(start, end)
}

// One spread of the book: the spells on it, with the school's heading first on a school's first
// spread, and how many spreads the bookmark has.
export function describeSpellBookSpread({
  hero,
  definitions,
  kind,
  school,
  spread,
  extraCost = 0
}) {
  const spells = spellsInBook({ hero, definitions, kind, school, extraCost })
  const spreads = spreadsOf(spells, school)
  const shown = Math.min(Math.max(0, spread), spreads - 1)
  return {
    spread: shown,
    spreads,
    schoolHeading: school !== ALL_SCHOOLS && shown === 0 ? school : null,
    spells: spellsOnSpread(spells, school, shown)
  }
}

export const SPELL_AFFECTS_NO_ONE_TEXT = 'That spell will affect no one!'
export const EARTHQUAKE_NO_GOOD_TEXT =
  'An earthquake will do you no good unless there are town walls to damage.'

export function cannotAffordText(cost, spellPoints) {
  return `That spell costs ${cost} spell points.  Your hero only has ${spellPoints} spell points, and therefore can't cast the spell.`
}
