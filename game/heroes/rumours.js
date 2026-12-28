import { calendarDateOfTurn } from './calendar.js'
import { playerName } from './game-end.js'
import { artifactsFound, dailyGold, kingdomArmyStrength, rankPlayers } from './thieves-guild.js'

const OPENING = 'After a generous tip, the barkeep whispers:'

const LEADER_HINTS = {
  artifacts: { value: artifactsFound, text: 'has found the most artifacts.' },
  army: { value: kingdomArmyStrength, text: 'has the most powerful forces.' },
  income: { value: dailyGold, text: 'earns the most gold.' }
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

// What is drawn is saved as it is: an index into the game's list, { scenario: index } or
// { leader, player }.
export function rollRumour({ definitions, scenarioRumours, kingdoms, turnNumber, random }) {
  const gamesList = (definitions.tavern?.rumours ?? []).map((_text, index) => index)
  const scenariosOwn = scenarioRumours.map((_text, index) => ({ scenario: index }))
  const hints = isFirstWeek(turnNumber) ? [] : leaderHints(kingdoms, definitions)

  const source = pick([gamesList, scenariosOwn, hints], random)
  return pick(source.length > 0 ? source : gamesList, random) ?? null
}

function textOf(rumour, { definitions, scenarioRumours }) {
  if (rumour?.leader) {
    return `${playerName(rumour.player)} ${LEADER_HINTS[rumour.leader].text}`
  }
  return rumour?.scenario === undefined
    ? definitions.tavern?.rumours?.[rumour]
    : scenarioRumours[rumour.scenario]
}

export function rumourText(rumour, sources) {
  const text = textOf(rumour, sources)
  return text ? `${OPENING} ${text}` : OPENING
}
