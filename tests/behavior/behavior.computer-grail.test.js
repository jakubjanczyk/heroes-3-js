// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  confirmTileClickByDispatch,
  expectHeroAt,
  expectResourceNotPresent,
  expectResourcePresent,
  getDwellingEntity,
  getHeroEntity,
  queryHoleOn,
  readOwnerFlags
} from './adventure-map.utils.js'
import {
  clickEndTurn,
  closeInteractionModal,
  closePuzzleMap,
  dig,
  queryPuzzleMap,
  readMessage
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { LOWEST_ROLLS } from './battle.utils.js'
import {
  ARMY_THAT_WINS,
  aBonusObject,
  aDwelling,
  aGrailDefinition,
  aHero,
  anArtifactDefinition,
  aResource,
  aScenario,
  aTown
} from './builders.js'
import { readTownPicture } from './town-screen.utils.js'

const definitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  resources: {
    GOLD_PILE: { name: 'Gold', amount: 100, price: 1 },
    WOOD_PILE: { name: 'Wood', amount: 5, price: 250 },
    GEMS_PILE: { name: 'Gems', amount: 5, price: 500 }
  },
  monsters: readGameData('monsters.json'),
  dwellings: readGameData('dwellings.json'),
  towns: readGameData('towns.json'),
  buildings: readGameData('buildings.json'),
  tavern: readGameData('tavern.json'),
  bonusObjects: {
    OBELISK: {
      name: 'Obelisk',
      visits: 'oncePerPlayerEach',
      messages: { gives: 'An inscription.' }
    }
  },
  artifacts: { AXE: anArtifactDefinition().build(), GRAIL: aGrailDefinition().build() }
}

const COMPUTER_TURN_MS = 2000
const NO_SKILLS = { attack: 0, defense: 0, power: 1, knowledge: 1 }
const WORN_AND_FULL_BACKPACK = 65

const ARMY_THAT_WINS_AT_PEASANT_PACE = [...ARMY_THAT_WINS, { creature: 'PEASANT', count: 1 }]

const skeletons = (count) => [{ creature: 'SKELETON', count }]

const ARMY_WITH_NO_ROOM_FOR_RECRUITS = [
  'SKELETON',
  'ZOMBIE',
  'IMP',
  'GREMLIN',
  'CENTAUR',
  'TROGLODYTE',
  'GNOLL'
].map((creature) => ({ creature, count: 1 }))

const WALKED_ROW = 3
const OBJECT_ROW = 2
const BLUE_START = 18
const OBELISK = { x: 19, y: OBJECT_ROW }
const SPOT = { x: 23, y: WALKED_ROW }

const aBlueHero = (x = BLUE_START, id = 'hero-2') =>
  aHero()
    .withId(id)
    .ownedBy('blue')
    .withPrimarySkills(NO_SKILLS)
    .withArmy(skeletons(10))
    .at(x, WALKED_ROW)

const aStrongRedHero = (x) =>
  aHero().withPrimarySkills(NO_SKILLS).withArmy(ARMY_THAT_WINS_AT_PEASANT_PACE).at(x, WALKED_ROW)

const anObelisk = (x = OBELISK.x, id = 'obelisk-1') =>
  aBonusObject().withId(id).withType('OBELISK').at(x, OBJECT_ROW)

const aPile = (type, x) => aResource().withType(type).at(x, WALKED_ROW)

const aBlueTown = (x, id = 'town-1') =>
  aTown().withId(id).named('Whitemoon').ownedBy('blue').at(x, OBJECT_ROW)

const aMapWith = (...entities) =>
  aScenario()
    .withSize(60, 4)
    .withEntities(...entities)
    .withDefinitions(definitions)

const aMapWithWalledInRed = (...entities) => {
  const scenario = aMapWith(aHero().at(0, WALKED_ROW), ...entities)
  return scenario.withRockAround(0, WALKED_ROW)
}

async function setupApp(scenario) {
  const session = {
    eventLog: createMemoryEventLog(),
    loadGameOptions: scenario.build(),
    appConfig: { random: LOWEST_ROLLS, interactionModalTransitionMs: 0 }
  }
  const start = () => setupMovementBehaviorApp(session)
  const { user } = await start()
  return { user, reload: start }
}

async function endTurn(user) {
  await clickEndTurn(user)
  await waitMs(COMPUTER_TURN_MS)
}

async function startBlueTurn(scenario) {
  const app = await setupApp(scenario)
  await endTurn(app.user)
  return app
}

async function walkRedTo(x, y = WALKED_ROW) {
  confirmTileClickByDispatch(x, y)
  await waitMs(COMPUTER_TURN_MS)
}

const blueHeroX = () => Number(getHeroEntity('hero-2').dataset.tileX)

const expectBlueHeroAt = ({ x, y }) => expectHeroAt(x, y, 'hero-2')

describe('computer heroes visiting obelisks', () => {
  test("blue's hero visits an obelisk before a nearer dwelling worth less for its days", async () => {
    await startBlueTurn(
      aMapWithWalledInRed(
        aBlueHero(),
        aDwelling().withType('GUARDHOUSE').at(13, OBJECT_ROW),
        anObelisk(29)
      )
    )

    expect(readOwnerFlags(getDwellingEntity())).toEqual([])
    expect(blueHeroX()).toBeGreaterThan(BLUE_START)
  })

  test("blue's hero picks up a pile next to it before an obelisk two days away", async () => {
    await startBlueTurn(
      aMapWithWalledInRed(aBlueHero(), aPile('WOOD_PILE', BLUE_START - 1), anObelisk(40))
    )

    expectResourceNotPresent()
  })

  test("blue's hero leaves alone an obelisk another blue hero has visited", async () => {
    const otherHeroX = 45
    const pileADayFromTheObelisk = 31
    await startBlueTurn(
      aMapWithWalledInRed(
        aBlueHero(),
        aBlueHero(otherHeroX, 'hero-3'),
        anObelisk(),
        aPile('GOLD_PILE', pileADayFromTheObelisk)
      )
    )

    expectResourceNotPresent()
    expectHeroAt(otherHeroX, WALKED_ROW, 'hero-3')
  })

  test("blue's hero visits an obelisk only the player has visited", async () => {
    const { user } = await setupApp(aMapWith(aStrongRedHero(17), aBlueHero(36), anObelisk(18)))
    await walkRedTo(18, OBJECT_ROW)
    await closeInteractionModal(user)
    await closePuzzleMap(user)
    await walkRedTo(6)
    await endTurn(user)
    await walkRedTo(0)

    await endTurn(user)
    await endTurn(user)

    expectBlueHeroAt({ x: 18, y: OBJECT_ROW })
  })

  test("no message or puzzle map opens for the player when blue's hero visits an obelisk", async () => {
    await startBlueTurn(aMapWithWalledInRed(aBlueHero(), anObelisk()))

    expectBlueHeroAt(OBELISK)
    expect(readMessage()).toBeNull()
    expect(queryPuzzleMap()).toBeNull()
  })
})

describe('computer heroes digging for the Grail', () => {
  test("blue's hero whose puzzle shows the cross walks to the spot and digs there the next day", async () => {
    const { user } = await startBlueTurn(
      aMapWithWalledInRed(aBlueHero(), anObelisk()).withGrail(SPOT)
    )
    expect(queryHoleOn(SPOT.x, SPOT.y)).toBeNull()

    await endTurn(user)

    expect(queryHoleOn(SPOT.x, SPOT.y)).toBeTruthy()
  })

  test("blue's hero who gets there with movement left stays on the spot instead of going for a pile", async () => {
    await startBlueTurn(
      aMapWithWalledInRed(aBlueHero(), anObelisk(), aPile('WOOD_PILE', 26)).withGrail(SPOT)
    )

    expectBlueHeroAt(SPOT)
    expectResourcePresent()
  })

  test("blue's hero doesn't go to the spot while its puzzle still covers the cross", async () => {
    const walledInObeliskX = 50
    await startBlueTurn(
      aMapWithWalledInRed(aBlueHero(), anObelisk(), anObelisk(walledInObeliskX, 'obelisk-2'))
        .withRockAround(walledInObeliskX, OBJECT_ROW)
        .withGrail(SPOT)
    )

    expectBlueHeroAt(OBELISK)
  })

  test("blue's hero with a full backpack leaves the spot alone", async () => {
    await startBlueTurn(
      aMapWithWalledInRed(
        aBlueHero().withArtifacts(new Array(WORN_AND_FULL_BACKPACK).fill('AXE')),
        anObelisk()
      ).withGrail(SPOT)
    )

    expectBlueHeroAt(OBELISK)
  })

  test("blue's hero leaves the spot alone once the player has dug there", async () => {
    const spotOutOfRedsReachFromTheEdge = { x: 17, y: WALKED_ROW }
    const { user } = await setupApp(
      aMapWith(
        aStrongRedHero(spotOutOfRedsReachFromTheEdge.x),
        aBlueHero(35),
        anObelisk(36)
      ).withGrail(spotOutOfRedsReachFromTheEdge)
    )
    await dig(user)
    await closeInteractionModal(user)
    await closeInteractionModal(user)
    await endTurn(user)
    await walkRedTo(3)
    await endTurn(user)
    await walkRedTo(0)

    await endTurn(user)

    expectBlueHeroAt({ x: 36, y: OBJECT_ROW })
  })

  test("blue's hero waiting on the spot flees a stronger red hero who can reach it", async () => {
    const { user } = await startBlueTurn(
      aMapWith(aStrongRedHero(0), aBlueHero(), anObelisk()).withGrail(SPOT)
    )
    expectBlueHeroAt(SPOT)
    await walkRedTo(10)

    await endTurn(user)

    expect(queryHoleOn(SPOT.x, SPOT.y)).toBeNull()
    expect(blueHeroX()).toBeGreaterThan(SPOT.x)
  })

  test("blue's hero doesn't go to the spot while a stronger red hero can reach it", async () => {
    const spotADayFromTheObelisk = { x: 6, y: WALKED_ROW }
    await startBlueTurn(
      aMapWith(aStrongRedHero(0), aBlueHero(), anObelisk()).withGrail(spotADayFromTheObelisk)
    )

    expectBlueHeroAt(OBELISK)
  })

  test("no message opens for the player when blue's hero digs up the Grail", async () => {
    const { user } = await startBlueTurn(
      aMapWithWalledInRed(aBlueHero(), anObelisk()).withGrail(SPOT)
    )

    await endTurn(user)

    expect(queryHoleOn(SPOT.x, SPOT.y)).toBeTruthy()
    expect(readMessage()).toBeNull()
  })
})

describe('computer heroes taking the Grail home', () => {
  const TOWN_X = 30
  const GATE = { x: TOWN_X, y: OBJECT_ROW }

  const aGrailCarrier = (x) => aBlueHero(x).withArtifacts(['GRAIL'])

  async function takeTownWithRed(user) {
    await walkRedTo(15)
    await endTurn(user)
    await walkRedTo(TOWN_X - 1)
    await endTurn(user)
    await walkRedTo(GATE.x, GATE.y)
  }

  test("blue's hero with the Grail walks to its town, and the player who takes the town finds the Grail building there", async () => {
    const { user } = await startBlueTurn(
      aMapWith(aStrongRedHero(0), aGrailCarrier(26), aBlueTown(TOWN_X), aPile('GEMS_PILE', 38))
    )

    await takeTownWithRed(user)

    expect(readTownPicture()).toContain('Colossus')
  })

  test("blue's hero who starts its turn in its town with the Grail settles it there", async () => {
    const { user } = await startBlueTurn(
      aMapWith(
        aStrongRedHero(0),
        aGrailCarrier(TOWN_X).at(GATE.x, GATE.y),
        aBlueTown(TOWN_X),
        aPile('GEMS_PILE', 38)
      )
    )

    await takeTownWithRed(user)

    expect(readTownPicture()).toContain('Colossus')
  })

  test("of two equally far towns, blue's hero takes the Grail to the one whose creatures gain more from it", async () => {
    const townWithCreatures = aBlueTown(36, 'town-2').withBuildings(['FORT', 'GUARDHOUSE'])
    await startBlueTurn(
      aMapWithWalledInRed(
        aGrailCarrier(30).withArmy(ARMY_WITH_NO_ROOM_FOR_RECRUITS),
        aBlueTown(24),
        townWithCreatures
      )
    )

    expectBlueHeroAt({ x: 36, y: OBJECT_ROW })
  })

  test("blue's hero with the Grail and no town goes on to its other targets", async () => {
    await startBlueTurn(aMapWithWalledInRed(aGrailCarrier(30), aPile('GOLD_PILE', 34)))

    expectResourceNotPresent()
  })

  test("blue's hero with the Grail leaves alone a pile in a stronger red hero's reach that it would take without it", async () => {
    await startBlueTurn(aMapWith(aStrongRedHero(0), aGrailCarrier(20), aPile('GEMS_PILE', 14)))

    expectResourcePresent()
  })

  test("after a reload on the day after the dig, blue's hero still brings the Grail home", async () => {
    const { user, reload } = await startBlueTurn(
      aMapWithWalledInRed(aBlueHero(), anObelisk(), aBlueTown(TOWN_X)).withGrail(SPOT)
    )
    await endTurn(user)
    expect(queryHoleOn(SPOT.x, SPOT.y)).toBeTruthy()

    const { user: userAfterReload } = await reload()
    await endTurn(userAfterReload)

    expectBlueHeroAt(GATE)
  })
})
