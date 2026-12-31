import { calendarDateOfTurn } from './calendar.js'
import { playerName } from './game-end.js'
import { artifactsFound, dailyGold, kingdomArmyStrength, rankPlayers } from './thieves-guild.js'

const OPENING = 'After a generous tip, the barkeep whispers:'

const ABOUT_THE_GRAIL = Symbol('about the Grail')

const LEADER_HINTS = {
  obelisks: { value: ({ obelisks }) => obelisks, text: 'has found the most obelisks.' },
  artifacts: { value: artifactsFound, text: 'has found the most artifacts.' },
  army: { value: kingdomArmyStrength, text: 'has the most powerful forces.' },
  income: { value: dailyGold, text: 'earns the most gold.' }
}

const GRAIL_TERRAINS = {
  dirt: 'in the dirt',
  sand: 'under a desert drift',
  grass: 'on a grassy plain',
  snow: 'in the driven snow',
  swamp: 'in a murky swamp',
  rough: 'in a parched wasteland',
  subterranean: 'in an underground cavern',
  lava: 'buried in barren lava'
}

const MAP_REGIONS = [
  ['northwestern', 'northern', 'northeastern'],
  ['western', 'central', 'eastern'],
  ['southwestern', 'southern', 'southeastern']
]

const GRAIL_HINTS = {
  terrain: ({ tile, map }) =>
    `The ultimate artifact may be found ${GRAIL_TERRAINS[map.getTerrainType(tile).name]}.`,
  region: ({ tile, map }) =>
    `The Grail may be found in the ${regionOf(tile, map)} regions of the world.`
}

function regionOf({ x, y }, { width, height }) {
  return MAP_REGIONS[Math.floor((y * 3) / height)][Math.floor((x * 3) / width)]
}

function pick(items, random) {
  return items[Math.floor(random() * items.length)]
}

function leaderHints(kingdoms, definitions) {
  return Object.entries(LEADER_HINTS).flatMap(([leader, { value }]) => {
    const [first = []] = rankPlayers(
      kingdoms.map((kingdom) => ({ player: kingdom.player, value: value(kingdom, definitions) }))
    )
    return first.length === 1 ? [{ leader, player: first[0] }] : []
  })
}

function isFirstWeek(turnNumber) {
  const { month, week } = calendarDateOfTurn(turnNumber)
  return month === 1 && week === 1
}

// What is drawn is saved as it is: an index into the game's list, { scenario: index },
// { leader, player } or { grail: 'terrain' | 'region' }.
export function rollRumour({
  definitions,
  scenarioRumours,
  kingdoms,
  isGrailHidden,
  turnNumber,
  random
}) {
  const gamesList = (definitions.tavern?.rumours ?? []).map((_text, index) => index)
  const scenariosOwn = scenarioRumours.map((_text, index) => ({ scenario: index }))
  const aboutPlayers = isFirstWeek(turnNumber) ? [] : leaderHints(kingdoms, definitions)
  const hints = [...aboutPlayers, ...(isGrailHidden ? [ABOUT_THE_GRAIL] : [])]

  const source = pick([gamesList, scenariosOwn, hints], random)
  const rumour = pick(source.length > 0 ? source : gamesList, random) ?? null
  return rumour === ABOUT_THE_GRAIL ? { grail: pick(Object.keys(GRAIL_HINTS), random) } : rumour
}

function textOf(rumour, { definitions, scenarioRumours, grailTile, map }) {
  if (rumour?.leader) {
    return `${playerName(rumour.player)} ${LEADER_HINTS[rumour.leader].text}`
  }
  if (rumour?.grail) {
    return GRAIL_HINTS[rumour.grail]({ tile: grailTile, map })
  }
  return rumour?.scenario === undefined
    ? definitions.tavern?.rumours?.[rumour]
    : scenarioRumours[rumour.scenario]
}

export function rumourText(rumour, sources) {
  const text = textOf(rumour, sources)
  return text ? `${OPENING} ${text}` : OPENING
}
