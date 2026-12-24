// @vitest-environment jsdom
import { screen } from '@testing-library/dom'
import {
  array,
  assert,
  asyncProperty,
  boolean,
  constantFrom,
  integer,
  oneof,
  record
} from 'fast-check'
import { describe, expect, test } from 'vitest'

import { PROPERTY_RUNS_CONFIG, PROPERTY_TIMEOUT_MS } from '../property/property-runs.js'
import { confirmTileClickByDispatch } from './adventure-map.utils.js'
import {
  getDateInResourceBar,
  getEndTurnButton,
  getResourceBarItems,
  readHeroList,
  readTownList
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { queryBattleScreen, readBattleStacks } from './battle.utils.js'
import { aHero, aMine, aMonster, aResource, aScenario, aTown, aTreasureChest } from './builders.js'

const MAP_SIZE = 8
const TOWN = { x: 3, y: 3 }
const CHEST = { x: 5, y: 3 }
const WOOD = { x: 2, y: 6 }
const MINE = { x: 6, y: 2 }
const SKELETONS = { x: 6, y: 6 }
const GOBLINS = { x: 1, y: 4 }
const LONG_ENOUGH_TO_SETTLE_MS = 3000
const SAME_ROLL_EVERY_TIME = () => 0.5

const REAL_DATA = {
  definitions: {
    hero: readGameData('hero.json'),
    monsters: readGameData('monsters.json'),
    resources: readGameData('resources.json'),
    towns: readGameData('towns.json'),
    buildings: readGameData('buildings.json'),
    mines: readGameData('mines.json'),
    spells: readGameData('spells.json'),
    artifacts: readGameData('artifacts.json'),
    secondarySkills: readGameData('secondary-skills.json'),
    heroes: readGameData('heroes.json'),
    heroClasses: readGameData('hero-classes.json'),
    tavern: readGameData('tavern.json')
  }
}

const aSmallKingdom = () => ({
  ...aScenario()
    .withSize(MAP_SIZE, MAP_SIZE)
    .withStartingResources({ GOLD_PILE: 20000, WOOD_PILE: 20, ORE_PILE: 20 })
    .withEntities(
      aHero()
        .withName('Sir Christian')
        .at(3, 5)
        .withArmy([
          { creature: 'ANGEL', count: 3 },
          { creature: 'ARCHER', count: 20 }
        ]),
      aHero()
        .withId('hero-2')
        .withName('Valeska')
        .at(0, 7)
        .withArmy([{ creature: 'PIKEMAN', count: 15 }]),
      aTown().ownedByPlayer().at(TOWN.x, TOWN.y),
      aTreasureChest().at(CHEST.x, CHEST.y),
      aResource().withType('WOOD_PILE').at(WOOD.x, WOOD.y),
      aMine().at(MINE.x, MINE.y),
      aMonster().withType('SKELETON').withCount(30).withStacks(2).at(SKELETONS.x, SKELETONS.y),
      aMonster().withId('monster-2').withType('GOBLIN').withCount(12).at(GOBLINS.x, GOBLINS.y)
    )
    .build(),
  ...REAL_DATA
})

const PLACES_WORTH_A_VISIT = [CHEST, WOOD, MINE, SKELETONS, GOBLINS, TOWN]

const aTile = oneof(
  constantFrom(...PLACES_WORTH_A_VISIT),
  record({ x: integer({ min: 0, max: MAP_SIZE - 1 }), y: integer({ min: 0, max: MAP_SIZE - 1 }) })
)

const aPlayerAction = record({
  tile: aTile,
  endsTurn: integer({ min: 0, max: 3 }).map((pick) => pick === 0),
  clicksHex: boolean(),
  pick: integer({ min: 0, max: 200 })
})

const startSession = (eventLog) =>
  setupMovementBehaviorApp({
    loadGameOptions: aSmallKingdom(),
    eventLog,
    appConfig: { random: SAME_ROLL_EVERY_TIME, abilityRandom: SAME_ROLL_EVERY_TIME }
  })

const topDialog = () =>
  [...document.querySelectorAll('dialog[open]')].at(-1) ?? screen.queryAllByRole('dialog').at(-1)

const enabledButtonsIn = (container) =>
  [...container.querySelectorAll('button')].filter(
    (button) => !button.disabled && button.getAttribute('aria-disabled') !== 'true'
  )

const hexesInReach = () => [
  ...document.querySelectorAll('[role="gridcell"]:not([aria-disabled="true"])')
]

const pickFrom = (choices, pick) => choices[pick % choices.length]

async function act({ user }, { tile, endsTurn, clicksHex, pick }) {
  const dialog = topDialog()
  const hexes = dialog && dialog === queryBattleScreen() && clicksHex ? hexesInReach() : []
  if (hexes.length > 0) {
    await user.click(pickFrom(hexes, pick))
  } else if (dialog) {
    const buttons = enabledButtonsIn(dialog)
    if (buttons.length > 0) await user.click(pickFrom(buttons, pick))
    else await user.keyboard('{Escape}')
  } else if (endsTurn) {
    await user.click(getEndTurnButton())
  } else {
    confirmTileClickByDispatch(tile.x, tile.y)
  }
  await waitMs(LONG_ENOUGH_TO_SETTLE_MS)
}

const readMapObjects = () =>
  [...document.querySelectorAll('.entity')]
    .map((entity) => {
      const { entityId, tileX, tileY } = entity.dataset
      const flags = [...entity.querySelectorAll('[aria-label$="player flag"]')]
      return [entityId, tileX, tileY, ...flags.map((flag) => flag.ariaLabel)].join(' ')
    })
    .sort()

const readGame = () => ({
  mapObjects: readMapObjects(),
  date: getDateInResourceBar().textContent,
  resources: getResourceBarItems(),
  heroes: readHeroList(),
  towns: readTownList(),
  battle: queryBattleScreen() ? readBattleStacks() : null
})

describe('Reloading', () => {
  test(
    'after any series of player actions, a reload shows the same game',
    async () => {
      await assert(
        asyncProperty(array(aPlayerAction, { minLength: 1, maxLength: 25 }), async (actions) => {
          const eventLog = createMemoryEventLog()
          const session = await startSession(eventLog)
          for (const action of actions) await act(session, action)
          const beforeReload = readGame()

          await startSession(eventLog)
          await waitMs(LONG_ENOUGH_TO_SETTLE_MS)

          const afterReload = readGame()
          expect(afterReload.mapObjects).toEqual(beforeReload.mapObjects)
          expect(afterReload.date).toEqual(beforeReload.date)
          expect(afterReload.resources).toEqual(beforeReload.resources)
          expect(afterReload.heroes).toEqual(beforeReload.heroes)
          expect(afterReload.towns).toEqual(beforeReload.towns)
          expect(afterReload.battle).toEqual(beforeReload.battle)
        }),
        PROPERTY_RUNS_CONFIG
      )
    },
    PROPERTY_TIMEOUT_MS
  )
})
