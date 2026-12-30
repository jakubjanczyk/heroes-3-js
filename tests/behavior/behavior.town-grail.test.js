// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  answerMessage,
  endTurns,
  expectResourceTotal,
  getTownInTownList,
  readMessage,
  readMessageButtons,
  readMoraleAndLuck
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import {
  aDwelling,
  aGrailDefinition,
  aHero,
  aScenario,
  aSpellDefinition,
  aTown
} from './builders.js'
import { clickHeroInHeroList, getHeroScreen, readHeroScreenBackpack } from './hero-screen.utils.js'
import { readAvailable } from './recruit-window.utils.js'
import {
  clickSpellBookControl,
  openSpellBookFromMap,
  readSpellBookSpellNames
} from './spell-book.utils.js'
import {
  clickBuildingOnPicture,
  closeHall,
  enterTownAt,
  getBuildButton,
  getHallIcon,
  leaveTown,
  openBuildingWindow,
  openFortWindow,
  openHall,
  openRecruitWindow,
  queryHall,
  readCreatureGrowth,
  readFortCard,
  readHallStatus,
  readTownIncome,
  readTownPicture
} from './town-screen.utils.js'

const HOME_OF_THE_GRAIL = 'Do you wish this to be the permanent home of the Grail?'
const HERO = 'Sir Christian'
const TOWN = { x: 4, y: 3 }
const GRIFFIN_TOWN = ['FORT', 'CITADEL', 'CASTLE', 'GRIFFIN_TOWER', 'GRIFFIN_BASTION']

const definitions = {
  hero: { name: HERO },
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  dwellings: readGameData('dwellings.json'),
  towns: readGameData('towns.json'),
  buildings: readGameData('buildings.json'),
  artifacts: { GRAIL: aGrailDefinition().build() }
}

const withGrailTeachingEverySpell = ({ CASTLE, ...towns }) => ({
  ...towns,
  CASTLE: {
    ...CASTLE,
    buildings: {
      ...CASTLE.buildings,
      GRAIL: { ...CASTLE.buildings.GRAIL, teachesEverySpell: true }
    }
  }
})

const aGriffinTower = (id, y) =>
  aDwelling().withId(id).withType('GRIFFIN_TOWER').ownedByPlayer().at(9, y)

const ARMY_WITH_NO_MORALE = [
  { creature: 'PIKEMAN', count: 10 },
  { creature: 'IMP', count: 10 }
]

async function setupApp({
  buildings = [],
  dwellings = [],
  hasSpellBook = false,
  gameDefinitions = definitions
} = {}) {
  const session = {
    eventLog: createMemoryEventLog(),
    loadGameOptions: aScenario()
      .withSize(12, 7)
      .withEntities(
        aHero()
          .withName(HERO)
          .withArmy(ARMY_WITH_NO_MORALE)
          .withArtifacts(['GRAIL'])
          .withSpellBook(hasSpellBook)
          .at(4, 5),
        aTown().named('Whitemoon').ownedByPlayer().withBuildings(buildings).at(TOWN.x, TOWN.y),
        ...dwellings
      )
      .withDefinitions(gameDefinitions)
      .withStartingResources({ GOLD_PILE: 20000, WOOD_PILE: 20, ORE_PILE: 20 })
      .build(),
    appConfig: { interactionModalTransitionMs: 0 }
  }
  const start = () => setupMovementBehaviorApp(session)
  const { user } = await start()
  return { user, reload: start }
}

async function enterTownWithGrail(options) {
  const app = await setupApp(options)
  await enterTownAt(TOWN.x, TOWN.y)
  return app
}

async function clickHallAndAnswer(user, answer) {
  await user.click(getHallIcon())
  await answerMessage(user, answer)
  await waitMs()
}

async function giveGrailToTown(options) {
  const app = await enterTownWithGrail(options)
  await clickHallAndAnswer(app.user, 'Yes')
  return app
}

describe('giving the Grail to a town', () => {
  test("clicking the panel's hall icon asks whether to make the town the Grail's home", async () => {
    const { user } = await enterTownWithGrail()

    await user.click(getHallIcon())

    expect(readMessage()).toBe(HOME_OF_THE_GRAIL)
    expect(readMessageButtons()).toEqual(['Yes', 'No'])
    expect(queryHall()).toBeNull()
  })

  test("clicking the hall on the town picture asks whether to make the town the Grail's home", async () => {
    const { user } = await enterTownWithGrail()

    await clickBuildingOnPicture(user, 'Village Hall')

    expect(readMessage()).toBe(HOME_OF_THE_GRAIL)
    expect(queryHall()).toBeNull()
  })

  test("answering Yes builds the town's Grail building", async () => {
    const { user } = await enterTownWithGrail()

    await clickHallAndAnswer(user, 'Yes')

    expect(readTownPicture()).toEqual(['Colossus', 'Village Hall'])
    expect(queryHall()).toBeNull()
  })

  test('answering Yes takes the Grail from the hero', async () => {
    const { user } = await enterTownWithGrail()

    await clickHallAndAnswer(user, 'Yes')
    await leaveTown(user)
    await clickHeroInHeroList(user, HERO)

    expect(readHeroScreenBackpack()).toEqual([])
  })

  test('answering No opens the Hall', async () => {
    const { user } = await enterTownWithGrail()

    await clickHallAndAnswer(user, 'No')

    expect(queryHall()).toBeTruthy()
    expect(readTownPicture()).toEqual(['Village Hall'])
  })

  test('after a No, clicking the hall asks again', async () => {
    const { user } = await enterTownWithGrail()
    await clickHallAndAnswer(user, 'No')
    await closeHall(user)

    await user.click(getHallIcon())

    expect(readMessage()).toBe(HOME_OF_THE_GRAIL)
  })

  test('a town that has already built today can still take the Grail', async () => {
    const { user } = await enterTownWithGrail()
    await clickHallAndAnswer(user, 'No')
    await user.click(getBuildButton(await openBuildingWindow(user, 'Tavern')))

    await clickHallAndAnswer(user, 'Yes')

    expect(readTownPicture()).toEqual(['Colossus', 'Tavern', 'Village Hall'])
  })

  test('nothing else can be built in the town on the day it takes the Grail', async () => {
    const { user } = await giveGrailToTown()

    await openHall(user)

    expect(readHallStatus('Tavern')).toBe('Already built here today')
  })

  test('after a reload the Grail building still stands and the hero no longer has the Grail', async () => {
    const { reload } = await giveGrailToTown()

    const { user } = await reload()

    expect(readTownPicture()).toEqual(['Colossus', 'Village Hall'])
    await leaveTown(user)
    await clickHeroInHeroList(user, HERO)
    expect(readHeroScreenBackpack()).toEqual([])
  })
})

describe('what the Grail building gives', () => {
  test('the town pays 5000 gold more a day', async () => {
    const { user } = await giveGrailToTown()
    expect(readTownIncome()).toBe('5500')
    await leaveTown(user)

    await endTurns(user, 1)

    expectResourceTotal('Gold', 20000 + 500 + 5000)
  })

  test('a new week brings half as many creatures again, over every other bonus and rounded down', async () => {
    const doubledByCastle = 7 * 2
    const griffinBastion = 3
    const twoMapDwellings = 2
    const withoutGrail = doubledByCastle + griffinBastion + twoMapDwellings
    const withGrail = 28
    const { user } = await giveGrailToTown({
      buildings: GRIFFIN_TOWN,
      dwellings: [aGriffinTower('dwelling-1', 5), aGriffinTower('dwelling-2', 2)]
    })
    expect(readCreatureGrowth()[2]).toBe(`Griffins +${withGrail}`)
    await leaveTown(user)

    await endTurns(user, 7)
    await user.dblClick(getTownInTownList('Whitemoon'))
    await openRecruitWindow(user, 'Griffins')

    expect(readAvailable()).toBe(withoutGrail + withGrail)
  })

  test("the Fort window counts the Grail's half for a dwelling not built yet", async () => {
    const { user } = await giveGrailToTown({ buildings: ['FORT'] })

    await openFortWindow(user, 'Fort')

    expect(readFortCard('Archers').stats.Growth).toBe('13')
  })

  test("after a reload Castle's Grail building still gives its owner's hero 2 more morale", async () => {
    const { reload } = await giveGrailToTown()

    const { user } = await reload()
    await leaveTown(user)
    await clickHeroInHeroList(user, HERO)

    expect(readMoraleAndLuck(getHeroScreen())).toEqual(['Morale +2', 'Luck 0'])
  })

  test('a hero who gives the Grail to a town whose Grail building teaches every spell learns them at once', async () => {
    const curse = aSpellDefinition().withName('Curse').withLevel(1).inMageGuildOf('INFERNO', 10)
    const { user } = await giveGrailToTown({
      buildings: ['MAGE_GUILD_1'],
      hasSpellBook: true,
      gameDefinitions: {
        ...definitions,
        towns: withGrailTeachingEverySpell(definitions.towns),
        spells: { CURSE: curse.build() }
      }
    })

    await leaveTown(user)
    await openSpellBookFromMap(user)
    await clickSpellBookControl(user, 'Combat spells')

    expect(readSpellBookSpellNames()).toEqual(['Curse'])
  })
})
