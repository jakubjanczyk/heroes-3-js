// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { confirmTileClickByDispatch } from './adventure-map.utils.js'
import {
  clickEndTurn,
  closeInteractionModal,
  endTurns,
  expectResourceTotal,
  getHeroInHeroList,
  getTownInTownList
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  setupMovementBehaviorApp
} from './app.utils.js'
import { aDwelling, aHero, aScenario, aTown, aTownDefinition } from './builders.js'
import {
  cancelRecruiting,
  dragRecruitSlider,
  queryRecruitWindow,
  readAvailable,
  recruit
} from './recruit-window.utils.js'
import {
  buildInTown,
  clickBuildingOnPicture,
  enterTownAt,
  leaveTown,
  openRecruitWindow,
  readCreatureGrowth,
  readGarrison,
  readTownMessage
} from './town-screen.utils.js'

const PORTAL = 'Portal of Summoning'
const NOTHING_TO_SUMMON =
  'An external creature dwelling must be flagged to summon creatures through the portal.'

const FIRST_CREATURE = () => 0
const LAST_CREATURE = () => 0.99

const ARCHERS_GROWTH = 9
const GRIFFINS_GROWTH = 7
const ARCHERS_IN_A_PLAGUE = Math.floor(ARCHERS_GROWTH / 2)
const STARTING_GOLD = 10000
const ARCHER_COST = 100

const portalTownType = aTownDefinition()
  .withName('Den')
  .withBuildings({
    PORTAL: { name: PORTAL, cost: { GOLD_PILE: 2500 }, summoningPortal: true },
    ...Object.fromEntries(
      ['PIKEMAN', 'ARCHER', 'GRIFFIN', 'SWORDSMAN', 'MONK', 'CAVALIER', 'ANGEL'].map((creature) => [
        `${creature}_HOME`,
        { name: `${creature} Home`, cost: {}, creature }
      ])
    )
  })
  .withHall([[['VILLAGE_HALL'], ['PORTAL']]])
  .withPicture({ VILLAGE_HALL: { x: 100, y: 100 }, PORTAL: { x: 300, y: 100 } })
  .build()

const monsters = readGameData('monsters.json')

const gameDefinitions = {
  hero: { name: 'Sir Christian' },
  monsters,
  resources: readGameData('resources.json'),
  buildings: readGameData('buildings.json'),
  dwellings: {
    ARCHER_POST: { name: 'Archer Post', creature: 'ARCHER' },
    GRIFFIN_POST: { name: 'Griffin Post', creature: 'GRIFFIN' }
  },
  towns: { DEN: portalTownType }
}

const anArcherPost = () => aDwelling().withId('archer-post').withType('ARCHER_POST').at(1, 5)
const aGriffinPost = () => aDwelling().withId('griffin-post').withType('GRIFFIN_POST').at(7, 5)

const aCavern = (buildings = ['PORTAL']) =>
  aTown().withType('DEN').named('Cavern').ownedByPlayer().withBuildings(buildings).at(4, 3)

const aPortalScenario = ({ town = aCavern(), dwellings = [anArcherPost().ownedByPlayer()] } = {}) =>
  aScenario()
    .withSize(10, 7)
    .withEntities(aHero().at(4, 5), town, ...dwellings)
    .withDefinitions(gameDefinitions)
    .withStartingResources({ GOLD_PILE: STARTING_GOLD })

function setupApp({
  scenario = aPortalScenario(),
  random = FIRST_CREATURE,
  weekRandom,
  eventLog
} = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: {
      random,
      interactionModalTransitionMs: 0,
      ...(weekRandom ? { weekRandom } : {})
    },
    eventLog
  })
}

async function openCavern(user) {
  await user.dblClick(getTownInTownList('Cavern'))
}

async function clickPortal(user) {
  await openCavern(user)
  await clickBuildingOnPicture(user, PORTAL)
}

async function enterDwellingAt(x, y) {
  confirmTileClickByDispatch(x, y)
  await flushMicrotasks()
}

function readPortalOffer() {
  return { window: queryRecruitWindow()?.getAttribute('aria-label'), available: readAvailable() }
}

function rollsInTurn(...values) {
  let next = 0
  return () => {
    const value = values[next % values.length]
    next += 1
    return value
  }
}

const NOT_SPECIAL = 0.99
const ANIMAL_WEEK = [NOT_SPECIAL, 0]
const PLAGUE_MONTH = 0.45
const monthOfPlague = () =>
  rollsInTurn(...ANIMAL_WEEK, ...ANIMAL_WEEK, ...ANIMAL_WEEK, PLAGUE_MONTH, 0)

async function startNextWeek(user) {
  await endTurns(user, 6)
  await clickEndTurn(user)
  await closeInteractionModal(user)
}

describe('Portal of Summoning', () => {
  test("building it offers the flagged dwelling's creature with that creature's growth", async () => {
    const { user } = await setupApp({ scenario: aPortalScenario({ town: aCavern([]) }) })
    await openCavern(user)
    await buildInTown(user, PORTAL)

    await clickBuildingOnPicture(user, PORTAL)

    const offer = readPortalOffer()
    expect(offer.window).toBe('Recruit Archers')
    expect(offer.available).toBe(ARCHERS_GROWTH)
  })

  test('with no flagged dwelling it says a dwelling must be flagged', async () => {
    const { user } = await setupApp({ scenario: aPortalScenario({ dwellings: [anArcherPost()] }) })

    await clickPortal(user)

    expect(readTownMessage()).toBe(NOTHING_TO_SUMMON)
  })

  test('flagging a dwelling while the portal is empty makes it offer that creature at once', async () => {
    const { user } = await setupApp({ scenario: aPortalScenario({ dwellings: [anArcherPost()] }) })
    await enterDwellingAt(1, 5)
    await cancelRecruiting(user)

    await clickPortal(user)

    expect(readAvailable()).toBe(ARCHERS_GROWTH)
  })

  describe('recruiting from it', () => {
    async function recruitThreeArchers(user) {
      await clickPortal(user)
      dragRecruitSlider(3)
      await recruit(user)
    }

    test('puts the creatures in the garrison', async () => {
      const { user } = await setupApp()

      await recruitThreeArchers(user)

      expect(readGarrison()[0]).toBe('Archers 3')
    })

    test('spends their cost', async () => {
      const { user } = await setupApp()

      await recruitThreeArchers(user)
      await leaveTown(user)

      expectResourceTotal('Gold', STARTING_GOLD - 3 * ARCHER_COST)
    })

    test('leaves fewer in the portal', async () => {
      const { user } = await setupApp()
      await recruitThreeArchers(user)

      await clickBuildingOnPicture(user, PORTAL)

      expect(readAvailable()).toBe(ARCHERS_GROWTH - 3)
    })

    test("leaves the map dwelling's creatures as they were", async () => {
      const { user } = await setupApp()
      await recruitThreeArchers(user)
      await leaveTown(user)
      await user.click(getHeroInHeroList('Sir Christian'))

      await enterDwellingAt(1, 5)

      expect(readAvailable()).toBe(ARCHERS_GROWTH)
    })
  })

  test('a new week replaces the creatures left with a new roll', async () => {
    const { user } = await setupApp({
      scenario: aPortalScenario({
        dwellings: [anArcherPost().ownedByPlayer(), aGriffinPost().ownedByPlayer()]
      }),
      random: LAST_CREATURE
    })
    await clickPortal(user)
    await cancelRecruiting(user)
    await leaveTown(user)

    await startNextWeek(user)
    await clickPortal(user)

    const offer = readPortalOffer()
    expect(offer.window).toBe('Recruit Griffins')
    expect(offer.available).toBe(GRIFFINS_GROWTH)
  })

  test('a new week does not add to the creatures left', async () => {
    const { user } = await setupApp()

    await startNextWeek(user)
    await clickPortal(user)

    expect(readAvailable()).toBe(ARCHERS_GROWTH)
  })

  test('a portal rolled at the start of the Plague offers half the growth', async () => {
    const { user } = await setupApp({ weekRandom: monthOfPlague() })

    for (let week = 0; week < 4; week += 1) {
      await startNextWeek(user)
    }
    await clickPortal(user)

    expect(readAvailable()).toBe(ARCHERS_IN_A_PLAGUE)
  })

  test('capturing a town with a portal makes it offer the new owner a creature', async () => {
    const neutralCavern = aTown().withType('DEN').named('Cavern').withBuildings(['PORTAL']).at(4, 3)
    const { user } = await setupApp({
      scenario: aPortalScenario({ town: neutralCavern })
    })

    await enterTownAt(4, 3)
    await clickBuildingOnPicture(user, PORTAL)

    expect(readAvailable()).toBe(ARCHERS_GROWTH)
  })

  test('after a reload the portal offers the same creature and count', async () => {
    const eventLog = createMemoryEventLog()
    const { user } = await setupApp({
      scenario: aPortalScenario({
        dwellings: [anArcherPost().ownedByPlayer(), aGriffinPost().ownedByPlayer()]
      }),
      random: LAST_CREATURE,
      eventLog
    })
    await startNextWeek(user)

    const reloaded = await setupApp({
      scenario: aPortalScenario({
        dwellings: [anArcherPost().ownedByPlayer(), aGriffinPost().ownedByPlayer()]
      }),
      random: FIRST_CREATURE,
      eventLog
    })
    await clickPortal(reloaded.user)

    const offer = readPortalOffer()
    expect(offer.window).toBe('Recruit Griffins')
    expect(offer.available).toBe(GRIFFINS_GROWTH)
  })

  describe('in the creature panel', () => {
    test("shows the portal's creature and how many it offers in the first frame", async () => {
      const { user } = await setupApp()

      await openCavern(user)

      expect(readCreatureGrowth()[0]).toBe(`Archers ${ARCHERS_GROWTH}`)
    })

    test('shows it in the first frame no dwelling of the town fills', async () => {
      const { user } = await setupApp({
        scenario: aPortalScenario({ town: aCavern(['PORTAL', 'PIKEMAN_HOME']) })
      })

      await openCavern(user)

      expect(readCreatureGrowth()[1]).toBe(`Archers ${ARCHERS_GROWTH}`)
    })

    test('shows it after the seven tiers when the town has a dwelling of each', async () => {
      const allTiers = ['PIKEMAN', 'ARCHER', 'GRIFFIN', 'SWORDSMAN', 'MONK', 'CAVALIER', 'ANGEL']
      const { user } = await setupApp({
        scenario: aPortalScenario({
          town: aCavern(['PORTAL', ...allTiers.map((creature) => `${creature}_HOME`)])
        })
      })

      await openCavern(user)

      expect(readCreatureGrowth()[7]).toBe(`Archers ${ARCHERS_GROWTH}`)
    })

    test('shows what is left after recruiting from it', async () => {
      const { user } = await setupApp()
      await clickPortal(user)
      dragRecruitSlider(3)

      await recruit(user)

      expect(readCreatureGrowth()[0]).toBe(`Archers ${ARCHERS_GROWTH - 3}`)
    })

    test("clicking it opens the portal's recruit window", async () => {
      const { user } = await setupApp()
      await openCavern(user)

      await openRecruitWindow(user, 'Archers')

      expect(readAvailable()).toBe(ARCHERS_GROWTH)
    })

    test('with nothing to summon the panel shows only the seven tiers', async () => {
      const { user } = await setupApp({
        scenario: aPortalScenario({ dwellings: [anArcherPost()] })
      })

      await openCavern(user)

      expect(readCreatureGrowth()).toHaveLength(7)
    })
  })
})
