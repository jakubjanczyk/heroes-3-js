import { calendarDateOfTurn } from './calendar.js'
import { townBuildingsCatalogue } from './town-buildings.js'

const SPECIAL_WEEK_CHANCE = 0.25
const CREATURE_MONTH_CHANCE = 0.4
const PLAGUE_CHANCE = 0.1
const SPECIAL_WEEK_GROWTH = 5

const ANIMALS = [
  'Squirrel',
  'Rabbit',
  'Gopher',
  'Badger',
  'Rat',
  'Eagle',
  'Weasel',
  'Raven',
  'Mongoose',
  'Dog',
  'Aardvark',
  'Lizard',
  'Tortoise',
  'Hedgehog',
  'Condor'
]
const INSECTS = [
  'Grasshopper',
  'Ant',
  'Ladybug',
  'Spider',
  'Butterfly',
  'Bumblebee',
  'Locust',
  'Earthworm',
  'Hornet',
  'Beetle'
]

function pick(list, random) {
  return list[Math.min(list.length - 1, Math.floor(random() * list.length))]
}

function townCreatures(monsters = {}) {
  return Object.keys(monsters).filter((id) => {
    const { faction } = monsters[id]
    return Boolean(faction) && faction !== 'NEUTRAL'
  })
}

function rollWeekOf(monsters, random) {
  const creatures = townCreatures(monsters)
  if (random() < SPECIAL_WEEK_CHANCE && creatures.length > 0) {
    return { kind: 'creature', creature: pick(creatures, random) }
  }
  return { kind: 'animal', name: pick(ANIMALS, random) }
}

function monthCreatures(monsters = {}) {
  return Object.keys(monsters).filter((id) => monsters[id].monthOfCreature)
}

function rollMonth(monsters, random) {
  const kindRoll = random()
  const creatures = monthCreatures(monsters)
  if (kindRoll < CREATURE_MONTH_CHANCE && creatures.length > 0) {
    return { kind: 'creature-month', creature: pick(creatures, random) }
  }
  if (kindRoll < CREATURE_MONTH_CHANCE + PLAGUE_CHANCE) {
    return { kind: 'plague' }
  }
  return { kind: 'insect', name: pick(INSECTS, random) }
}

function weekSetByTowns(towns, definitions) {
  for (const { type, built } of towns) {
    const { buildings } = townBuildingsCatalogue(definitions, type)
    const buildingId = built.find((id) => buildings[id]?.everyWeekOf)
    if (buildingId) {
      return { kind: 'every-week', ...buildings[buildingId].everyWeekOf }
    }
  }
  return null
}

export function rollWeekName(turnNumber, { definitions, towns, random }) {
  const { week, day } = calendarDateOfTurn(turnNumber)
  if (day !== 1 || turnNumber <= 1) {
    return null
  }
  const weekSet = weekSetByTowns(towns, definitions)
  if (weekSet) {
    return { turnNumber, ...weekSet }
  }
  return week === 1
    ? { turnNumber, ...rollMonth(definitions?.monsters, random) }
    : { turnNumber, ...rollWeekOf(definitions?.monsters, random) }
}

function everyWeekMessage({ creature, growth }, monsters) {
  const { name, upgradesTo } = monsters[creature]
  const growths = [name, monsters[upgradesTo]?.name]
    .filter(Boolean)
    .map((grower) => `${grower} growth +${growth}.`)
  return `Astrologers proclaim week of the ${name}. ${growths.join(' ')} All dwellings increase in population.`
}

export function weekNameMessage(weekName, monsters = {}) {
  if (weekName.kind === 'every-week') {
    return everyWeekMessage(weekName, monsters)
  }
  if (weekName.kind === 'insect') {
    return `Astrologers proclaim month of the ${weekName.name}. All dwellings increase population.`
  }
  if (weekName.kind === 'plague') {
    return 'Astrologers proclaim month of the PLAGUE! All populations are halved.'
  }
  if (weekName.kind === 'creature-month') {
    const name = monsters[weekName.creature]?.name ?? weekName.creature
    return `Astrologers proclaim month of the ${name}. ${name} population doubles! All dwellings increase population.`
  }
  if (weekName.kind === 'creature') {
    const name = monsters[weekName.creature]?.name ?? weekName.creature
    return `Astrologers proclaim week of the ${name}. ${name} growth +${SPECIAL_WEEK_GROWTH}. All dwellings increase population.`
  }
  return `Astrologers proclaim week of the ${weekName.name}. All dwellings increase population.`
}

function isSameDwellingsCreature(creature, other, monsters) {
  return (
    creature === other ||
    creature === monsters?.[other]?.upgradesTo ||
    monsters?.[creature]?.upgradesTo === other
  )
}

// A creature's week helps only a dwelling that makes that very creature; a creature's month doubles
// its dwellings whether or not they are upgraded.
export function creaturesAtWeekStart(weekName, { creature, growth, left }, monsters) {
  const grown = left + growth
  switch (weekName?.kind) {
    case 'plague':
      return Math.floor(left / 2)
    case 'creature':
      return creature === weekName.creature ? grown + SPECIAL_WEEK_GROWTH : grown
    case 'creature-month':
      return isSameDwellingsCreature(creature, weekName.creature, monsters) ? grown * 2 : grown
    case 'every-week':
      return isSameDwellingsCreature(creature, weekName.creature, monsters)
        ? grown + weekName.growth
        : grown
    default:
      return grown
  }
}

export function startsMonth({ turnNumber }) {
  return calendarDateOfTurn(turnNumber).week === 1
}

export function weekNameOfTurn(weekName, turnNumber) {
  return weekName?.turnNumber === turnNumber ? weekName : null
}
