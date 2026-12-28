// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import {
  confirmTileClickByDispatch,
  dispatchTileClick,
  expectHeroAt,
  expectNoPreview,
  holdRightButtonOn,
  hoverTile,
  readInfoPopupLines
} from './adventure-map.utils.js'
import {
  closeInteractionModal,
  expectInteractionModalOpen,
  expectStatusBarText,
  getTownInTownList,
  readMessage,
  readMessageTitle
} from './adventure-panels.utils.js'
import { flushMicrotasks, readGameData, setupMovementBehaviorApp } from './app.utils.js'
import { aDenOfThieves, aHero, aScenario, aTown } from './builders.js'
import {
  getThievesGuildExit,
  openTavern,
  openThievesGuild,
  queryThievesGuild,
  queryTownScreen,
  readFilledThievesGuildRows
} from './town-screen.utils.js'

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  towns: readGameData('towns.json'),
  buildings: readGameData('buildings.json'),
  tavern: readGameData('tavern.json'),
  densOfThieves: {
    DEN_OF_THIEVES: { name: 'Den of Thieves', footprint: [{ x: -1, y: 0 }], taverns: 5 }
  }
}

const SECRET_ENTRANCE_FOUND =
  'Searching through the underbrush, you find the secret entrance to the Den of Thieves.  An old "acquaintance" fills you in on all he has learned since your last meeting.'

const EVERY_ROW = [
  'Number of Towns',
  'Number of Heroes',
  'Gold',
  'Wood & Ore',
  'Merc, Sulf, Cryst & Gems',
  'Obelisks Found',
  'Artifacts',
  'Kingdom Army Strength',
  'Income',
  'Best Hero',
  'Personality',
  'Best Monster'
]
const ROWS_WITH_ONE_TAVERN = ['Number of Towns', 'Number of Heroes', 'Best Hero']

const ENTRANCE = { x: 2, y: 5 }
const BLOCKED_TILE = { x: 1, y: 5 }
const BELOW_THE_ENTRANCE = { x: 2, y: 6 }

const aTownWithATavern = () =>
  aTown().named('Whitemoon').ownedByPlayer().withBuildings(['TAVERN']).at(12, 3)

const aDenScenario = ({ towns = [] } = {}) =>
  aScenario()
    .withSize(16, 7)
    .withEntities(
      aHero().withName('Sir Christian').at(BELOW_THE_ENTRANCE.x, BELOW_THE_ENTRANCE.y),
      aHero().withId('hero-2').withName('Valeska').ownedBy('blue').at(15, 6),
      aDenOfThieves().at(ENTRANCE.x, ENTRANCE.y),
      ...towns
    )
    .withDefinitions(gameDefinitions)

function setupApp(scenario = aDenScenario()) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { interactionModalTransitionMs: 0, random: () => 0 }
  })
}

async function walkTo({ x, y }) {
  confirmTileClickByDispatch(x, y)
  await flushMicrotasks()
}

async function closeDenMessage(user) {
  expectInteractionModalOpen()
  await closeInteractionModal(user)
  await flushMicrotasks()
}

async function startInDen(scenario) {
  const app = await setupApp(scenario)
  await walkTo(ENTRANCE)
  await closeDenMessage(app.user)
  return app
}

const exitGuild = (user) => user.click(getThievesGuildExit())

describe('den of thieves behavior', () => {
  describe('visiting', () => {
    test('stepping onto the entrance shows the Den of Thieves message', async () => {
      await setupApp()

      await walkTo(ENTRANCE)

      expect(readMessageTitle()).toBe('Den of Thieves')
      expect(readMessage()).toBe(SECRET_ENTRANCE_FOUND)
    })

    test("closing the message opens the Thieves' Guild window", async () => {
      const { user } = await setupApp()
      await walkTo(ENTRANCE)
      expect(queryThievesGuild()).toBeNull()

      await closeDenMessage(user)

      expect(queryThievesGuild()).toBeTruthy()
    })

    test('the window opens over the adventure map, not a town screen', async () => {
      await startInDen(aDenScenario({ towns: [aTownWithATavern()] }))

      expect(queryThievesGuild()).toBeTruthy()
      expect(queryTownScreen()).toBeNull()
    })

    test('Exit closes the window, with the hero on the entrance', async () => {
      const { user } = await startInDen()

      await exitGuild(user)

      expect(queryThievesGuild()).toBeNull()
      expectHeroAt(ENTRANCE.x, ENTRANCE.y)
    })

    test('Escape closes the window', async () => {
      const { user } = await startInDen()
      expect(queryThievesGuild()).toBeTruthy()

      await user.keyboard('{Escape}')

      expect(queryThievesGuild()).toBeNull()
    })

    test('after closing the window, the hero can walk on', async () => {
      const { user } = await startInDen()
      await exitGuild(user)

      await walkTo(BELOW_THE_ENTRANCE)

      expectHeroAt(BELOW_THE_ENTRANCE.x, BELOW_THE_ENTRANCE.y)
    })

    test('a hero who steps off and comes back gets the message and the window again', async () => {
      const { user } = await startInDen()
      await exitGuild(user)
      await walkTo(BELOW_THE_ENTRANCE)

      await walkTo(ENTRANCE)

      expect(readMessage()).toBe(SECRET_ENTRANCE_FOUND)
      await closeDenMessage(user)
      expect(queryThievesGuild()).toBeTruthy()
    })
  })

  describe('what it shows', () => {
    test("with no Tavern owned, every row of the Thieves' Guild is filled in", async () => {
      await startInDen()

      expect(readFilledThievesGuildRows()).toEqual(EVERY_ROW)
    })

    test("after a visit, the Thieves' Guild in a town's Tavern still shows only what the player's Taverns allow", async () => {
      const { user } = await startInDen(aDenScenario({ towns: [aTownWithATavern()] }))
      await exitGuild(user)

      await user.dblClick(getTownInTownList('Whitemoon'))
      await openTavern(user)
      await openThievesGuild(user)

      expect(readFilledThievesGuildRows()).toEqual(ROWS_WITH_ONE_TAVERN)
    })
  })

  describe('on the map', () => {
    test('shows no route to the tile west of the entrance, which it blocks', async () => {
      await setupApp()

      dispatchTileClick(BLOCKED_TILE.x, BLOCKED_TILE.y)

      expectNoPreview()
    })

    test('the status bar shows only its name, also after a visit', async () => {
      const { user } = await startInDen()
      await exitGuild(user)
      await walkTo(BELOW_THE_ENTRANCE)

      await hoverTile(user, ENTRANCE.x, ENTRANCE.y)

      expectStatusBarText('Den of Thieves')
    })

    test('the right-click popup shows only its name', async () => {
      const { user } = await setupApp()

      await holdRightButtonOn(user, ENTRANCE.x, ENTRANCE.y)

      expect(readInfoPopupLines()).toEqual(['Den of Thieves'])
    })
  })
})
