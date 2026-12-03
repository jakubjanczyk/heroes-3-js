import { calendarDateOfTurn } from './calendar.js'

const SPECIAL_WEEK_CHANCE = 0.25
export const SPECIAL_WEEK_GROWTH = 5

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

export function rollWeekName(turnNumber, { definitions, random }) {
  const { week, day } = calendarDateOfTurn(turnNumber)
  if (day !== 1 || turnNumber <= 1) {
    return null
  }
  return week === 1
    ? { turnNumber, kind: 'insect', name: pick(INSECTS, random) }
    : { turnNumber, ...rollWeekOf(definitions?.monsters, random) }
}

export function weekNameMessage(weekName, monsters = {}) {
  if (weekName.kind === 'insect') {
    return `Astrologers proclaim month of the ${weekName.name}. All dwellings increase population.`
  }
  if (weekName.kind === 'creature') {
    const name = monsters[weekName.creature]?.name ?? weekName.creature
    return `Astrologers proclaim week of the ${name}. ${name} growth +${SPECIAL_WEEK_GROWTH}. All dwellings increase population.`
  }
  return `Astrologers proclaim week of the ${weekName.name}. All dwellings increase population.`
}

export function specialWeekCreature(weekName, turnNumber) {
  return weekName?.kind === 'creature' && weekName.turnNumber === turnNumber
    ? weekName.creature
    : null
}
