// @vitest-environment jsdom
import { within } from '@testing-library/dom'
import { describe, expect, test } from 'vitest'

import {
  confirmTileClickByDispatch,
  expectHeroAt,
  hoverTile,
  queryHoleOn
} from './adventure-map.utils.js'
import {
  clickEndTurn,
  closeInteractionModal,
  dig,
  expectMovementPoints,
  expectStatusBarText,
  getTownInTownList,
  openAdventureOptions,
  readMessage,
  readMessagePictures
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  pressKey,
  readGameData,
  setupMovementBehaviorApp
} from './app.utils.js'
import {
  aBonusObject,
  aGrailDefinition,
  aHero,
  anArtifactDefinition,
  aScenario,
  aTown
} from './builders.js'
import {
  clickEveryHeroScreenArtifactSlot,
  clickHeroInHeroList,
  clickHeroScreenBackpackFrame,
  readHeroScreenArtifacts,
  readHeroScreenBackpack,
  readHeroScreenHeldArtifact
} from './hero-screen.utils.js'

const NOTHING_HERE = 'Nothing here. Where could it be?'
const TRY_TOMORROW = 'Digging for artifacts requires a whole day, try again tomorrow.'
const FULL_BACKPACK =
  'Searching for the Grail is fruitless.  Your hero could not carry it even if he found it - all his artifact slots are full.'
const CLEAR_GROUND = 'Try searching on clear ground.'
const GRAIL_FOUND =
  'Congratulations! After spending many hours digging here, your hero has uncovered the Grail.'
const GRAIL_DESCRIPTION = 'Carry the Grail to a city.'
const OBELISK = { name: 'Obelisk', visits: 'oncePerPlayerEach', messages: {} }
const WORN_AND_FULL_BACKPACK = 65
const START = { x: 1, y: 0 }

const HERO = 'Sir Christian'

const aDigger = () => aHero().withName(HERO).at(START.x, START.y)
const anObelisk = () => aBonusObject().withType('OBELISK').at(4, 1)

async function setupApp({ entities = [aDigger()], grail = null } = {}) {
  const session = {
    eventLog: createMemoryEventLog(),
    loadGameOptions: aScenario()
      .withSize(5, 2)
      .withEntities(...entities)
      .withGrail(grail)
      .withDefinitions({
        towns: readGameData('towns.json'),
        buildings: readGameData('buildings.json'),
        artifacts: { AXE: anArtifactDefinition().build(), GRAIL: aGrailDefinition().build() },
        bonusObjects: { OBELISK }
      })
      .build()
  }
  const start = () => setupMovementBehaviorApp(session)
  const { user } = await start()
  return { user, reload: start }
}

const setupAppWithGrailUnderHero = () =>
  setupApp({ entities: [aDigger(), anObelisk()], grail: START })

async function digUpGrail(user) {
  await dig(user)
  await closeInteractionModal(user)
  await closeInteractionModal(user)
}

async function walkTo(x, y) {
  confirmTileClickByDispatch(x, y)
  await flushMicrotasks()
}

async function digAndWaitForTomorrow(user) {
  await dig(user)
  await closeInteractionModal(user)
  await clickEndTurn(user)
}

describe('digging', () => {
  test('digging where nothing is buried says so', async () => {
    const { user } = await setupApp()

    await dig(user)

    expect(readMessage()).toBe(NOTHING_HERE)
  })

  test("digging leaves a hole on the hero's tile", async () => {
    const { user } = await setupApp()

    await dig(user)

    expect(queryHoleOn(START.x, START.y)).toBeTruthy()
  })

  test("digging takes all of the hero's movement points", async () => {
    const { user } = await setupApp()
    expectMovementPoints(1500)

    await dig(user)

    expectMovementPoints(0)
  })

  test('the hole and the spent movement points are still there after a reload', async () => {
    const { user, reload } = await setupApp()
    await dig(user)

    await reload()

    expect(queryHoleOn(START.x, START.y)).toBeTruthy()
    expectMovementPoints(0)
  })
})

describe('finding the Grail', () => {
  test('digging on the buried spot tells the player, then shows the Grail with its description', async () => {
    const { user } = await setupAppWithGrailUnderHero()

    await dig(user)

    expect(readMessage()).toBe(GRAIL_FOUND)
    await closeInteractionModal(user)
    expect(readMessage()).toBe(GRAIL_DESCRIPTION)
    expect(readMessagePictures()).toEqual(['The Grail'])
  })

  test('digging on the buried spot leaves a hole', async () => {
    const { user } = await setupAppWithGrailUnderHero()

    await dig(user)

    expect(queryHoleOn(START.x, START.y)).toBeTruthy()
  })

  test("the Grail is in the hero's backpack, also after a reload", async () => {
    const { user, reload } = await setupAppWithGrailUnderHero()
    await digUpGrail(user)
    await clickHeroInHeroList(user, HERO)
    expect(readHeroScreenBackpack()).toEqual(['The Grail'])

    const { user: userAfterReload } = await reload()
    await clickHeroInHeroList(userAfterReload, HERO)

    expect(readHeroScreenBackpack()).toEqual(['The Grail'])
  })

  test('on a map with no obelisks, digging on the buried spot finds nothing', async () => {
    const { user } = await setupApp({ grail: START })

    await dig(user)

    expect(readMessage()).toBe(NOTHING_HERE)
  })
})

describe('carrying the Grail', () => {
  test("it can't be put on any of the hero's slots", async () => {
    const { user } = await setupApp({ entities: [aDigger().withArtifacts(['GRAIL'])] })
    await clickHeroInHeroList(user, HERO)
    await clickHeroScreenBackpackFrame(user, 1)

    await clickEveryHeroScreenArtifactSlot(user)

    expect(readHeroScreenHeldArtifact()).toBe('The Grail')
    expect(readHeroScreenArtifacts()).toEqual({})
  })
})

describe("when a hero can't dig", () => {
  test('a hero who has moved today is told to try again tomorrow, and keeps their movement points', async () => {
    const { user } = await setupApp()
    await walkTo(2, 0)

    await dig(user)

    expect(readMessage()).toBe(TRY_TOMORROW)
    expectMovementPoints(1400)
  })

  test('a hero with a full backpack is told the search is fruitless, and keeps their movement points', async () => {
    const { user } = await setupApp({
      entities: [aDigger().withArtifacts(new Array(WORN_AND_FULL_BACKPACK).fill('AXE'))]
    })

    await dig(user)

    expect(readMessage()).toBe(FULL_BACKPACK)
    expectMovementPoints(1500)
  })

  test('a hero in a town is told to search on clear ground', async () => {
    const { user } = await setupApp({
      entities: [aDigger(), aTown().ownedByPlayer().at(START.x, START.y)]
    })

    await dig(user)

    expect(readMessage()).toBe(CLEAR_GROUND)
  })

  test('a hero on a hole is told to search on clear ground', async () => {
    const { user } = await setupApp()
    await digAndWaitForTomorrow(user)

    await dig(user)

    expect(readMessage()).toBe(CLEAR_GROUND)
  })
})

describe('the Dig button', () => {
  test('D presses it while Adventure Options is open', async () => {
    const { user } = await setupApp()
    await openAdventureOptions(user)

    await pressKey(user, 'd')

    expect(readMessage()).toBe(NOTHING_HERE)
  })

  test('it is greyed out while a town is selected', async () => {
    const { user } = await setupApp({
      entities: [aDigger(), aTown().named('Whitemoon').ownedByPlayer().at(3, 1)]
    })
    await user.click(getTownInTownList('Whitemoon'))

    const adventureOptions = await openAdventureOptions(user)

    expect(within(adventureOptions).getByRole('button', { name: 'Dig' }).disabled).toBe(true)
  })
})

describe('the hole', () => {
  test('a hero can walk over it', async () => {
    const { user } = await setupApp()
    await digAndWaitForTomorrow(user)
    await walkTo(0, 0)

    await walkTo(START.x, START.y)

    expect(queryHoleOn(START.x, START.y)).toBeTruthy()
    expectHeroAt(START.x, START.y)
  })

  test('the status bar calls it "Hole"', async () => {
    const { user } = await setupApp()
    await digAndWaitForTomorrow(user)
    await walkTo(0, 0)

    await hoverTile(user, START.x, START.y)

    expectStatusBarText('Hole')
  })
})
