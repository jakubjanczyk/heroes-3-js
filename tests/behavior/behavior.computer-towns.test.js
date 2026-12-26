// @vitest-environment jsdom
import { screen } from '@testing-library/dom'
import { describe, expect, test } from 'vitest'

import { confirmTileClickByDispatch, holdRightButtonOn } from './adventure-map.utils.js'
import {
  clickEndTurn,
  expectResourceTotal,
  getTownInTownList,
  readTownBox
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { ARMY_THAT_WINS, aHero, aMine, aResource, aScenario, aTown } from './builders.js'
import { aMapWithWalls, aTwoWayPairAt, MONOLITHS } from './computer-monoliths.utils.js'
import {
  enterTownAt,
  leaveTown,
  openTavern,
  openThievesGuild,
  readThievesGuildRanking,
  readTownPicture
} from './town-screen.utils.js'

const buildings = readGameData('buildings.json')
const townsWithSilos = readGameData('towns.json')
const { income: _siloIncome, ...SILO_PAYING_NOTHING } =
  townsWithSilos.CASTLE.buildings.RESOURCE_SILO
const towns = {
  ...townsWithSilos,
  CASTLE: {
    ...townsWithSilos.CASTLE,
    buildings: { ...townsWithSilos.CASTLE.buildings, RESOURCE_SILO: SILO_PAYING_NOTHING }
  }
}

const gameDefinitions = {
  monsters: readGameData('monsters.json'),
  mines: readGameData('mines.json'),
  resources: readGameData('resources.json'),
  towns,
  buildings,
  tavern: readGameData('tavern.json'),
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  secondarySkills: readGameData('secondary-skills.json')
}

// Computer players start with 7500 gold, 10 wood, 10 ore and 4 of each rare resource, too little
// for some buildings; a test that needs one of them makes it cheaper.
function withBuildingCosts(costs) {
  const cheaper = (catalogue) =>
    Object.fromEntries(
      Object.entries(catalogue).map(([buildingId, building]) => [
        buildingId,
        costs[buildingId] ? { ...building, cost: costs[buildingId] } : building
      ])
    )
  return {
    ...gameDefinitions,
    buildings: cheaper(buildings),
    towns: { ...towns, CASTLE: { ...towns.CASTLE, buildings: cheaper(towns.CASTLE.buildings) } }
  }
}

// The player's hero can reach a town two tiles from it next turn, which makes a town with a Fort
// build its Citadel first; this one costs more than blue has.
const CITADEL_BEYOND_REACH = { CITADEL: { GOLD_PILE: 100000 } }

const CASTLE_HALL_BUILDINGS = towns.CASTLE.hall.flat(2)

const allCastleBuildingsExcept = (left) =>
  CASTLE_HALL_BUILDINGS.filter((buildingId) => !left.includes(buildingId))

const HALLS = ['TAVERN', 'TOWN_HALL', 'MAGE_GUILD_1', 'MARKETPLACE', 'BLACKSMITH', 'CITY_HALL']
const FORTS = ['FORT', 'CITADEL', 'CASTLE']

// Besides the Capitol, these need more gold, wood or rare resources than blue starts with, or
// water.
const UNAFFORDABLE_BUT_CAPITOL = [
  'MAGE_GUILD_3',
  'MAGE_GUILD_4',
  'SHIPYARD',
  'LIGHTHOUSE',
  'TRAINING_GROUNDS',
  'UPG_TRAINING_GROUNDS',
  'PORTAL_OF_GLORY',
  'UPG_PORTAL_OF_GLORY'
]

const COMPUTER_TURN_MS = 2000

// Blue's towns stand with their entrances at (4, 3) and (12, 3); each covers the two tiles either
// side of its entrance and the rows above. The player's hero starts two tiles below the first.
const KIRKWALL = { x: 4, y: 3 }
const GREENFIELD = { x: 12, y: 3 }

const aBlueKirkwall = () => aTown().withId('town-1').named('Kirkwall').ownedBy('blue').at(4, 3)
const aBlueGreenfield = () => aTown().withId('town-2').named('Greenfield').ownedBy('blue').at(12, 3)

const aRedHeroWithAnArmy = () => aHero().withArmy([{ creature: 'SKELETON', count: 10 }])

const aTownScenario = (...entities) =>
  aScenario()
    .withSize(30, 7)
    .withEntities(aRedHeroWithAnArmy().at(4, 5), ...entities)
    .withDefinitions(gameDefinitions)

async function setupApp(scenario, options = {}) {
  return setupMovementBehaviorApp({ loadGameOptions: scenario.build(), ...options })
}

async function endDays(user, days = 1) {
  for (let day = 0; day < days; day += 1) {
    await clickEndTurn(user)
    await waitMs(COMPUTER_TURN_MS)
  }
}

const PLAYER_WALK_MS = 1000

// The player takes the empty town and reads what stands in it.
async function readPictureOfTownTakenAt({ x, y }) {
  confirmTileClickByDispatch(x, y)
  await waitMs(PLAYER_WALK_MS)
  return readTownPicture()
}

// An Angel's AI value of 5019 is worth more than the Mage Guild's 2000 gold, 5 wood and 5 ore.
// Walled in by rock, blue's hero stays out of the way.
const aBlueHeroWith = (primarySkills) =>
  aHero()
    .withId('hero-2')
    .ownedBy('blue')
    .withPrimarySkills(primarySkills)
    .withSecondarySkills([])
    .withArmy([{ creature: 'ANGEL', count: 1 }])
    .at(28, 0)

// Spell Power and Knowledge of 10 outweigh no Attack and Defense; Knowledge 5 gives 50 spell points.
const aBlueSpellcaster = () => aBlueHeroWith({ attack: 0, defense: 0, power: 5, knowledge: 5 })
const aBlueFighter = () => aBlueHeroWith({ attack: 5, defense: 5, power: 1, knowledge: 1 })

describe('computer towns building behavior', () => {
  test("blue's town builds a Tavern on its first turn, on the way to its Town Hall", async () => {
    const { user } = await setupApp(aTownScenario(aBlueKirkwall()))

    await endDays(user)

    expect(await readPictureOfTownTakenAt(KIRKWALL)).toEqual(['Tavern', 'Village Hall'])
  })

  // Blue pays 500 for the Tavern and earns 500 from its Village Hall, so it still has 7500.
  test("blue's town builds its Town Hall the next day, once its Tavern stands", async () => {
    const { user } = await setupApp(aTownScenario(aBlueKirkwall()))

    await endDays(user, 2)

    expect(await readPictureOfTownTakenAt(KIRKWALL)).toEqual(['Tavern', 'Town Hall'])
  })

  // The Town Hall's 500 more gold a day is worth 2500, for its 2500; the Halberdiers' 14 a week
  // at 35 more AI value than Pikemen are worth 490, for 1000 gold and 5 ore (2250).
  test("blue's town builds its Town Hall before a dwelling upgrade worth less for its cost", async () => {
    const { user } = await setupApp(
      aTownScenario(
        aBlueKirkwall().withBuildings(['TAVERN', 'FORT', 'GUARDHOUSE'])
      ).withDefinitions(withBuildingCosts(CITADEL_BEYOND_REACH))
    )

    await endDays(user)

    const picture = await readPictureOfTownTakenAt(KIRKWALL)
    expect(picture).toContain('Town Hall')
    expect(picture).not.toContain('Upg. Guardhouse')
  })

  test("blue's town builds a cheap dwelling upgrade before its Town Hall when it is worth more for its cost", async () => {
    const { user } = await setupApp(
      aTownScenario(
        aBlueKirkwall().withBuildings(['TAVERN', 'FORT', 'GUARDHOUSE'])
      ).withDefinitions(
        withBuildingCosts({ ...CITADEL_BEYOND_REACH, UPG_GUARDHOUSE: { GOLD_PILE: 100 } })
      )
    )

    await endDays(user)

    const picture = await readPictureOfTownTakenAt(KIRKWALL)
    expect(picture).toContain('Upg. Guardhouse')
    expect(picture).not.toContain('Town Hall')
  })

  test("blue's town with all its halls builds its first dwelling", async () => {
    const { user } = await setupApp(
      aTownScenario(aBlueKirkwall().withBuildings([...HALLS, ...FORTS, 'CAPITOL']))
    )

    await endDays(user)

    expect(await readPictureOfTownTakenAt(KIRKWALL)).toEqual([
      'Blacksmith',
      'Capitol',
      'Castle',
      'Guardhouse',
      'Mage Guild Level 1',
      'Marketplace',
      'Tavern'
    ])
  })

  // The Tavern's chain is the first in the Hall after the halls and the forts.
  test("blue's town with all its halls and dwellings builds from the rest of the Hall", async () => {
    const { user } = await setupApp(
      aTownScenario(
        aBlueKirkwall().withBuildings(
          allCastleBuildingsExcept(['BROTHERHOOD_OF_THE_SWORD', 'RESOURCE_SILO'])
        )
      )
    )

    await endDays(user)

    const picture = await readPictureOfTownTakenAt(KIRKWALL)
    expect(picture).toContain('Brotherhood of the Sword')
    expect(picture).not.toContain('Resource Silo')
  })

  // Blue's 7500 gold and 500 a day would take 25 days to reach 20000, and the City Hall needs the
  // Town Hall too. Nothing else is worth anything without a Fort, which needs more wood than blue
  // has, so blue builds from the rest of the Hall.
  test("blue's town passes over a building it can't save for within a week of income", async () => {
    const { user } = await setupApp(
      aTownScenario(aBlueKirkwall().withBuildings(['TAVERN'])).withDefinitions(
        withBuildingCosts({ TOWN_HALL: { GOLD_PILE: 20000 } })
      )
    )

    await endDays(user)

    expect(await readPictureOfTownTakenAt(KIRKWALL)).toEqual([
      'Brotherhood of the Sword',
      'Tavern',
      'Village Hall'
    ])
  })

  // The Town Hall is worth 2500 for 1000 gold and 12 wood (4000), more for its cost than the
  // Guardhouse blue could pay for today (1120 for 3000); blue is 2 wood short, which its Sawmill
  // makes up in a day.
  test("blue's town that can't pay for the building it wants builds nothing that day", async () => {
    const { user } = await setupApp(
      aTownScenario(
        aBlueKirkwall().withBuildings(['TAVERN', 'FORT']),
        aMine().withType('SAWMILL').ownedBy('blue').at(22, 6)
      ).withDefinitions(
        withBuildingCosts({
          ...CITADEL_BEYOND_REACH,
          TOWN_HALL: { GOLD_PILE: 1000, WOOD_PILE: 12 }
        })
      )
    )

    await endDays(user)

    expect(await readPictureOfTownTakenAt(KIRKWALL)).toEqual(['Fort', 'Tavern', 'Village Hall'])
  })

  // Kirkwall saves for its Town Hall, 2 wood short with a Sawmill's 2 a day, and blue keeps its 2000
  // gold and 12 wood: 5500 gold, no wood and 10 ore are left. Greenfield's Town Hall and Archers'
  // Tower need wood, so it builds the upgrade it can pay for with what is left.
  test("blue's second town builds what blue can pay for beyond what its first town keeps", async () => {
    const { user } = await setupApp(
      aScenario()
        .withSize(30, 7)
        .withEntities(
          aHero().at(12, 5),
          aBlueKirkwall().withBuildings(['TAVERN']),
          aBlueGreenfield().withBuildings(['TAVERN', 'FORT', 'GUARDHOUSE']),
          aMine().withType('SAWMILL').ownedBy('blue').at(22, 6)
        )
        .withDefinitions(
          withBuildingCosts({
            ...CITADEL_BEYOND_REACH,
            TOWN_HALL: { GOLD_PILE: 2000, WOOD_PILE: 12 }
          })
        )
    )

    await endDays(user)

    const picture = await readPictureOfTownTakenAt(GREENFIELD)
    expect(picture).toContain('Upg. Guardhouse')
    expect(picture).not.toContain("Archers' Tower")
  })

  test("each of blue's towns builds on the same day", async () => {
    const { user } = await setupApp(aTownScenario(aBlueKirkwall(), aBlueGreenfield()))
    await endDays(user)
    await enterTownAt(KIRKWALL.x, KIRKWALL.y)
    await leaveTown(user)

    expect(await readPictureOfTownTakenAt(GREENFIELD)).toEqual(['Tavern', 'Village Hall'])
  })

  test("blue's second town doesn't build a Capitol while its first has one", async () => {
    const { user } = await setupApp(
      aScenario()
        .withSize(30, 7)
        .withEntities(
          aHero().at(12, 5),
          aBlueKirkwall().withBuildings(allCastleBuildingsExcept(UNAFFORDABLE_BUT_CAPITOL)),
          aBlueGreenfield().withBuildings([...HALLS, ...FORTS])
        )
        .withDefinitions(withBuildingCosts({ CAPITOL: { GOLD_PILE: 1000 } }))
    )

    await endDays(user)

    const picture = await readPictureOfTownTakenAt(GREENFIELD)
    expect(picture).not.toContain('Capitol')
    expect(picture).toContain('Guardhouse')
  })

  test("the player's resources don't change when blue builds", async () => {
    const { user } = await setupApp(aTownScenario(aBlueKirkwall()).withoutStartingResources())

    await endDays(user)

    expectResourceTotal('Gold', 20000)
  })

  // Blue pays 2500 for its Town Hall and earns 1000 from it: 6000 against tan's 7500. The player
  // starts with nothing and earns 500 from each Village Hall. The Gold row needs two Taverns.
  test("blue's building puts blue behind tan in the Thieves' Guild's gold row", async () => {
    // Their garrisons keep blue's hero away.
    const aTavernTown = (id, name, x) =>
      aTown()
        .withId(id)
        .named(name)
        .ownedByPlayer()
        .withBuildings(['TAVERN'])
        .withGarrison(ARMY_THAT_WINS)
        .at(x, 3)
    const { user } = await setupApp(
      aTownScenario(
        aBlueKirkwall().withBuildings(['TAVERN']),
        aTavernTown('town-3', 'Whitemoon', 18),
        aTavernTown('town-4', 'Stonehold', 24),
        aHero().withId('hero-3').ownedBy('tan').at(29, 0)
      )
    )

    await endDays(user)
    await user.dblClick(getTownInTownList('Whitemoon'))
    await openTavern(user)
    await openThievesGuild(user)

    expect(readThievesGuildRanking('Gold')).toEqual({
      '1st': ['tan'],
      '2nd': ['blue'],
      '3rd': ['red']
    })
  })

  test("the fort icon in blue's town box shows a Fort the day after blue builds one", async () => {
    const { user } = await setupApp(
      aTownScenario(aBlueKirkwall().withBuildings([...HALLS, 'CAPITOL'])).withDefinitions(
        withBuildingCosts({ FORT: { GOLD_PILE: 1000 } })
      )
    )

    await endDays(user)
    await holdRightButtonOn(user, KIRKWALL.x, KIRKWALL.y)

    expect(readTownBox(screen.getByRole('tooltip')).buildings).toEqual(['Fort'])
  })

  describe("while blue's hero walks after its town has built", () => {
    const STEP_MS = 100

    // Blue's hero walks along the bottom row from 15 to the tile next to its pile at 25, one
    // step every 100 ms.
    const aWatchedScenario = () =>
      aTownScenario(
        aBlueKirkwall(),
        aHero().withId('hero-2').ownedBy('blue').at(15, 6),
        aResource().withId('pile').at(25, 6)
      )

    async function setupWatchedApp(options = {}) {
      return setupApp(aWatchedScenario(), {
        movementStepDelayMs: STEP_MS,
        ...options
      })
    }

    test("after a reload during blue's turn, blue's town doesn't build a second building that day", async () => {
      const eventLog = createMemoryEventLog()
      const first = await setupWatchedApp({ eventLog })
      await clickEndTurn(first.user)
      await waitMs(2 * STEP_MS + STEP_MS / 2)
      await setupWatchedApp({ eventLog })

      await waitMs(COMPUTER_TURN_MS)

      expect(await readPictureOfTownTakenAt(KIRKWALL)).toEqual(['Tavern', 'Village Hall'])
    })
  })

  // The player's hero starts two tiles below Kirkwall's gate, so it can reach it next turn. With
  // only a Tavern and a Fort, Kirkwall would build its Town Hall.
  describe('a threatened town', () => {
    const readKirkwallFort = async (user) => {
      await holdRightButtonOn(user, KIRKWALL.x, KIRKWALL.y)
      return readTownBox(screen.getByRole('tooltip')).buildings
    }

    test("blue's town with a Fort builds its Citadel first when a red hero can reach its gate next turn", async () => {
      const { user } = await setupApp(
        aTownScenario(aBlueKirkwall().withBuildings(['TAVERN', 'FORT']))
      )

      await endDays(user)

      expect(await readKirkwallFort(user)).toEqual(['Citadel'])
    })

    test("blue's town with a Citadel builds its Castle first", async () => {
      const { user } = await setupApp(
        aTownScenario(aBlueKirkwall().withBuildings(['TAVERN', 'FORT', 'CITADEL']))
      )

      await endDays(user)

      expect(await readKirkwallFort(user)).toEqual(['Castle'])
    })

    test("blue's threatened town builds its Citadel though its garrison alone would hold it", async () => {
      const { user } = await setupApp(
        aTownScenario(
          aBlueKirkwall().withBuildings(['TAVERN', 'FORT']).withGarrison(ARMY_THAT_WINS)
        )
      )

      await endDays(user)

      expect(await readKirkwallFort(user)).toEqual(['Citadel'])
    })

    test("blue's threatened town with no Fort builds its Town Hall, not a Fort", async () => {
      const { user } = await setupApp(aTownScenario(aBlueKirkwall().withBuildings(['TAVERN'])))

      await endDays(user)

      expect(await readPictureOfTownTakenAt(KIRKWALL)).toEqual(['Tavern', 'Town Hall'])
    })

    test("blue's threatened town that can't pay for its Citadel builds its Town Hall", async () => {
      const { user } = await setupApp(
        aTownScenario(aBlueKirkwall().withBuildings(['TAVERN', 'FORT'])).withDefinitions(
          withBuildingCosts({ CITADEL: { GOLD_PILE: 20000 } })
        )
      )

      await endDays(user)

      expect(await readPictureOfTownTakenAt(KIRKWALL)).toEqual(['Fort', 'Tavern', 'Town Hall'])
    })

    test("blue's town builds its Town Hall when the red hero is too far to reach its gate next turn", async () => {
      const { user } = await setupApp(
        aScenario()
          .withSize(60, 7)
          .withEntities(
            aRedHeroWithAnArmy().at(40, 5),
            aBlueKirkwall().withBuildings(['TAVERN', 'FORT'])
          )
          .withDefinitions(gameDefinitions)
      )

      await endDays(user)

      expect(await readKirkwallFort(user)).toEqual(['Fort'])
    })

    test("blue's town that a red hero could reach only through a monolith builds its Citadel first", async () => {
      const { user } = await setupApp(
        aMapWithWalls({ width: 60, height: 7, walls: [30], redHeroTile: { x: 59, y: 0 } })
          .withEntities(
            aRedHeroWithAnArmy().at(40, 5),
            aBlueKirkwall().withBuildings(['TAVERN', 'FORT']),
            ...aTwoWayPairAt({ x: 10, y: 5 }, { x: 38, y: 5 })
          )
          .withDefinitions({ ...gameDefinitions, monoliths: MONOLITHS })
      )

      await endDays(user)

      expect(await readKirkwallFort(user)).toEqual(['Citadel'])
    })

    // Blue sees five tiles round Kirkwall; the red hero, 13 tiles from its gate, is out of
    // its sight. Red's town lets the player see Kirkwall.
    test("blue's town builds its Town Hall when the red hero stands on a tile blue hasn't explored", async () => {
      const { user } = await setupApp(
        aScenario()
          .withSize(30, 7)
          .withFogOfWar(true)
          .withEntities(
            aHero().at(17, 3),
            aTown().withId('town-3').named('Redwater').ownedByPlayer().at(7, 6),
            aBlueKirkwall().withBuildings(['TAVERN', 'FORT'])
          )
          .withDefinitions(gameDefinitions)
      )

      await endDays(user)

      expect(await readKirkwallFort(user)).toEqual(['Fort'])
    })

    // Kirkwall saves for its Town Hall, 2 wood short with a Sawmill's 2 a day, and keeps 6000 gold
    // and 12 wood: 1500 gold are left, too little for Greenfield's Citadel.
    test("blue's threatened second town doesn't build its Citadel with the gold its first town keeps", async () => {
      const { user } = await setupApp(
        aScenario()
          .withSize(30, 7)
          .withEntities(
            aHero().at(12, 5),
            aBlueKirkwall().withBuildings(['TAVERN']),
            aBlueGreenfield().withBuildings(['TAVERN', 'FORT']),
            aMine().withType('SAWMILL').ownedBy('blue').at(22, 6)
          )
          .withDefinitions(withBuildingCosts({ TOWN_HALL: { GOLD_PILE: 6000, WOOD_PILE: 12 } }))
      )

      await endDays(user)
      await holdRightButtonOn(user, GREENFIELD.x, GREENFIELD.y)

      expect(readTownBox(screen.getByRole('tooltip')).buildings).toEqual(['Fort'])
    })
  })

  describe('building for spellcasters', () => {
    test("blue's town builds its Mage Guild before its Town Hall when blue has a spellcaster", async () => {
      const { user } = await setupApp(
        aTownScenario(aBlueKirkwall().withBuildings(['TAVERN']), aBlueSpellcaster()).withRockAround(
          28,
          0
        )
      )

      await endDays(user)

      const picture = await readPictureOfTownTakenAt(KIRKWALL)
      expect(picture).toContain('Mage Guild Level 1')
      expect(picture).not.toContain('Town Hall')
    })

    test("blue's town builds its Town Hall when blue's hero is a fighter", async () => {
      const { user } = await setupApp(
        aTownScenario(aBlueKirkwall().withBuildings(['TAVERN']), aBlueFighter()).withRockAround(
          28,
          0
        )
      )

      await endDays(user)

      const picture = await readPictureOfTownTakenAt(KIRKWALL)
      expect(picture).toContain('Town Hall')
      expect(picture).not.toContain('Mage Guild Level 1')
    })

    test("blue's second town doesn't build a Mage Guild for its spellcaster when its first town has one", async () => {
      const { user } = await setupApp(
        aScenario()
          .withSize(30, 7)
          .withEntities(
            aHero().at(12, 5),
            aBlueKirkwall().withBuildings(['TAVERN', 'TOWN_HALL', 'MAGE_GUILD_1']),
            aBlueGreenfield().withBuildings(['TAVERN']),
            aBlueSpellcaster()
          )
          .withRockAround(28, 0)
          .withDefinitions(gameDefinitions)
      )

      await endDays(user)

      const picture = await readPictureOfTownTakenAt(GREENFIELD)
      expect(picture).toContain('Town Hall')
      expect(picture).not.toContain('Mage Guild Level 1')
    })
  })
})
