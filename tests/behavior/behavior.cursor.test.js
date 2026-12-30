// @vitest-environment jsdom
import { screen } from '@testing-library/dom'
import { describe, expect, test } from 'vitest'
import {
  confirmMove,
  confirmTileClickByDispatch,
  getMapCursor,
  holdMouseOverMap,
  hoverTile,
  moveMouseOntoTile,
  pointerOverTile
} from './adventure-map.utils.js'
import {
  endTurns,
  expectStatusBarText,
  getTownInTownList,
  getTreasureChestDialog,
  takeFromTreasureChestDialog
} from './adventure-panels.utils.js'
import { getCursorOver, readGameData, setupMovementBehaviorApp, waitMs } from './app.utils.js'
import { loadAppStyles } from './app-styles.js'
import { winBattle } from './battle.utils.js'
import {
  ARMY_THAT_WINS,
  aBoat,
  aBonusObject,
  aDwelling,
  aHero,
  aMine,
  aMonster,
  aResource,
  aResourceGenerator,
  aScenario,
  aShipyard,
  aTown,
  aTreasureChest
} from './builders.js'
import { GRASS, ROCK, SWAMP, WATER } from './terrain-codes.js'

const gameDefinitions = {
  hero: readGameData('hero.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  towns: readGameData('towns.json'),
  mines: readGameData('mines.json'),
  dwellings: readGameData('dwellings.json'),
  resourceGenerators: readGameData('resource-generators.json'),
  shipyards: readGameData('shipyards.json'),
  bonusObjects: {
    CRATE: {
      name: 'Crate',
      footprint: [],
      visits: 'always',
      pickedUp: true,
      rewards: [{ type: 'resources', anyOf: ['WOOD_PILE'], amount: { min: 5, max: 5 } }],
      messages: { gives: 'You fish a crate out of the sea.' }
    },
    WRECK: {
      name: 'Wreck',
      footprint: [],
      visits: 'always',
      standsBeside: true,
      visitedFromShore: true,
      rewards: [{ type: 'resources', anyOf: ['WOOD_PILE'], amount: { min: 5, max: 5 } }],
      messages: { gives: 'You search the wreck.' }
    }
  }
}

async function setupApp(scenario) {
  const app = await setupMovementBehaviorApp({
    loadGameOptions: scenario.withDefinitions(gameDefinitions).build(),
    appConfig: { fadeOutMsByKind: { MONSTER: 0, RESOURCE: 0 } }
  })
  await loadAppStyles()
  return app
}

// On grass the hero walks 15 tiles a day.
function aLongRow() {
  return aScenario().withSize(70)
}

async function moveHeroTo(x, y) {
  confirmTileClickByDispatch(x, y)
  await waitMs()
}

describe('adventure map cursor behavior', () => {
  test('given the mouse is over the HUD then the cursor is the arrow', async () => {
    const { user } = await setupApp(aScenario().withSize(3))
    const endTurnButton = screen.getByRole('button', { name: 'End turn' })

    await user.hover(endTurnButton)

    expect(getCursorOver(endTurnButton)).toBe('arrow')
  })

  test('given the mouse is over the map when it leaves the map then the cursor is the arrow', async () => {
    const { user } = await setupApp(aScenario().withSize(3))
    await hoverTile(user, 1, 0)
    const endTurnButton = screen.getByRole('button', { name: 'End turn' })

    await user.hover(endTurnButton)

    expect(getCursorOver(endTurnButton)).toBe('arrow')
    expect(getMapCursor()).toBe('arrow')
  })

  test('given an empty tile the hero can reach today when the mouse is over it then the cursor is the horse', async () => {
    const { user } = await setupApp(aLongRow())

    await hoverTile(user, 15, 0)

    expect(getMapCursor()).toBe('move')
  })

  test.each([
    { x: 16, cursor: 'move-2' },
    { x: 30, cursor: 'move-2' },
    { x: 31, cursor: 'move-3' },
    { x: 46, cursor: 'move-4' }
  ])('given an empty tile the hero reaches later when the mouse is over x=$x then the cursor is $cursor', async ({
    x,
    cursor
  }) => {
    const { user } = await setupApp(aLongRow())

    await hoverTile(user, x, 0)

    expect(getMapCursor()).toBe(cursor)
  })

  test('given an empty tile more than 4 days away when the mouse is over it then the horse shows 4', async () => {
    const { user } = await setupApp(aLongRow())

    await hoverTile(user, 65, 0)

    expect(getMapCursor()).toBe('move-4')
  })

  test('given a tile enclosed by water when the mouse is over it then the cursor is the arrow', async () => {
    const { user } = await setupApp(aScenario().withSize(4).withTiles([GRASS, WATER, GRASS, GRASS]))

    await hoverTile(user, 2, 0)

    expect(getMapCursor()).toBe('arrow')
  })

  test.each([
    { name: 'water', terrain: WATER },
    { name: 'rock', terrain: ROCK }
  ])('given $name when the mouse is over it then the cursor is the arrow', async ({ terrain }) => {
    const { user } = await setupApp(aScenario().withSize(3).withTiles([GRASS, terrain, GRASS]))

    await hoverTile(user, 1, 0)

    expect(getMapCursor()).toBe('arrow')
  })

  test('given a monster when the mouse is over it then the cursor is the crossed swords', async () => {
    const { user } = await setupApp(
      aScenario().withSize(3).withEntities(aHero(), aMonster().at(2, 0))
    )

    await hoverTile(user, 2, 0)

    expect(getMapCursor()).toBe('attack')
  })

  test('given a monster 2 days away when the mouse is over it then the swords show 2', async () => {
    const { user } = await setupApp(aLongRow().withEntities(aHero(), aMonster().at(20, 0)))

    await hoverTile(user, 20, 0)

    expect(getMapCursor()).toBe('attack-2')
  })

  test('given a tile next to a monster when the mouse is over it then the cursor is the crossed swords', async () => {
    const { user } = await setupApp(
      aScenario().withSize(4).withEntities(aHero(), aMonster().at(3, 0))
    )

    await hoverTile(user, 2, 0)

    expect(getMapCursor()).toBe('attack')
  })

  test('given a tile next to a monster 2 days away when the mouse is over it then the swords show 2', async () => {
    const { user } = await setupApp(aLongRow().withEntities(aHero(), aMonster().at(21, 0)))

    await hoverTile(user, 20, 0)

    expect(getMapCursor()).toBe('attack-2')
  })

  test('given the step onto a monster is out of reach today but the tile next to it is not when the mouse is over the monster then the swords show no day', async () => {
    const { user } = await setupApp(
      aScenario()
        .withSize(10)
        .withTiles(new Array(10).fill(SWAMP))
        .withEntities(aHero(), aMonster().at(9, 0))
    )

    // 8 swamp steps cost 1400 of 1500: the hero gets next to the monster today.
    await hoverTile(user, 9, 0)

    expect(getMapCursor()).toBe('attack')
  })

  test.each([
    {
      name: 'a resource',
      scenario: () => aScenario().withSize(5, 3).withEntities(aHero(), aResource().at(2, 1)),
      x: 2,
      y: 1
    },
    {
      name: 'a treasure chest',
      scenario: () => aScenario().withSize(5, 3).withEntities(aHero(), aTreasureChest().at(2, 1)),
      x: 2,
      y: 1
    },
    {
      name: "a mine's entrance",
      scenario: () => aScenario().withSize(5, 3).withEntities(aHero().at(0, 2), aMine().at(2, 1)),
      x: 2,
      y: 1
    },
    {
      name: "a dwelling's entrance",
      scenario: () =>
        aScenario().withSize(5, 3).withEntities(aHero().at(0, 2), aDwelling().at(2, 1)),
      x: 2,
      y: 1
    },
    {
      name: "a town's entrance",
      scenario: () => aScenario().withSize(5, 4).withEntities(aHero().at(0, 3), aTown().at(2, 2)),
      x: 2,
      y: 2
    },
    {
      name: "a windmill's entrance",
      scenario: () =>
        aScenario().withSize(5, 3).withEntities(aHero().at(0, 2), aResourceGenerator().at(2, 1)),
      x: 2,
      y: 1
    }
  ])('given $name when the mouse is over it then the cursor is the rearing horse', async ({
    scenario,
    x,
    y
  }) => {
    const { user } = await setupApp(scenario())

    await hoverTile(user, x, y)

    expect(getMapCursor()).toBe('visit')
  })

  test.each([
    {
      name: 'mine',
      scenario: () => aScenario().withSize(5, 3).withEntities(aHero().at(0, 2), aMine().at(2, 1)),
      x: 1,
      y: 1
    },
    {
      name: 'town',
      scenario: () => aScenario().withSize(5, 4).withEntities(aHero().at(0, 3), aTown().at(2, 2)),
      x: 0,
      y: 1
    },
    {
      name: 'dwelling',
      scenario: () =>
        aScenario().withSize(5, 3).withEntities(aHero().at(0, 2), aDwelling().at(2, 1)),
      x: 1,
      y: 0
    },
    {
      name: 'water wheel',
      scenario: () =>
        aScenario()
          .withSize(5, 3)
          .withEntities(aHero().at(0, 2), aResourceGenerator().withType('WATER_WHEEL').at(2, 1)),
      x: 1,
      y: 1
    }
  ])('given the building of a $name when the mouse is over it then the cursor is the arrow', async ({
    scenario,
    x,
    y
  }) => {
    const { user } = await setupApp(scenario())

    await hoverTile(user, x, y)

    expect(getMapCursor()).toBe('arrow')
  })

  test("given the building of the player's own town when the mouse is over it then the cursor is the castle", async () => {
    const { user } = await setupApp(
      aScenario().withSize(5, 4).withEntities(aHero().at(0, 3), aTown().ownedByPlayer().at(2, 2))
    )

    await hoverTile(user, 0, 1)

    expect(getMapCursor()).toBe('castle')
  })

  test("given the entrance of the player's own town when the mouse is over it then the cursor is the rearing horse", async () => {
    const { user } = await setupApp(
      aScenario().withSize(5, 4).withEntities(aHero().at(0, 3), aTown().ownedByPlayer().at(2, 2))
    )

    await hoverTile(user, 2, 2)

    expect(getMapCursor()).toBe('visit')
  })

  test('given a town is selected in the town list when the mouse is over an empty tile then the cursor is the arrow', async () => {
    const { user } = await setupApp(
      aScenario()
        .withSize(5, 4)
        .withEntities(aHero().at(0, 3), aTown().named('Whitemoon').ownedByPlayer().at(2, 2))
    )
    await user.click(getTownInTownList('Whitemoon'))

    await hoverTile(user, 4, 3)

    expect(getMapCursor()).toBe('arrow')
  })

  test('given the hero when the mouse is over it then the cursor is the hero helmet', async () => {
    const { user } = await setupApp(aScenario().withSize(3).withEntities(aHero().at(1, 0)))

    await hoverTile(user, 1, 0)

    expect(getMapCursor()).toBe('hero')
  })

  test("given another of the player's heroes the selected hero can reach when the mouse is over them then the cursor is the exchange cursor", async () => {
    const { user } = await setupApp(
      aScenario().withSize(6).withEntities(aHero().at(0, 0), aHero().withId('hero-2').at(4, 0))
    )

    await hoverTile(user, 4, 0)

    expect(getMapCursor()).toBe('exchange')
  })

  test("given another of the player's heroes the selected hero can't reach when the mouse is over them then the cursor is the hero helmet", async () => {
    const { user } = await setupApp(
      aScenario()
        .withSize(6)
        .withTiles([GRASS, GRASS, WATER, GRASS, GRASS, GRASS])
        .withEntities(aHero().at(0, 0), aHero().withId('hero-2').at(4, 0))
    )

    await hoverTile(user, 4, 0)

    expect(getMapCursor()).toBe('hero')
  })

  test('given the hero has used all its movement when the mouse is over the next tile then the horse shows 2', async () => {
    const { user } = await setupApp(aLongRow())
    await moveHeroTo(15, 0)

    await hoverTile(user, 16, 0)

    expect(getMapCursor()).toBe('move-2')
  })

  test('given a hero with no movement points left and the mouse on a tile they reach tomorrow when the player ends the day with the E key then the cursor is the horse for today', async () => {
    const { user } = await setupApp(aLongRow())
    await moveHeroTo(15, 0)
    await hoverTile(user, 16, 0)

    await user.keyboard('e')

    expect(getMapCursor()).toBe('move')
  })

  test("given the hero has moved when the mouse is over a tile then the day counts from the hero's new tile", async () => {
    const { user } = await setupApp(aLongRow())
    await moveHeroTo(10, 0)

    await hoverTile(user, 15, 0)

    expect(getMapCursor()).toBe('move')
  })

  test('given the mouse is over the tile the hero walks to when the hero arrives then the cursor is the hero helmet', async () => {
    const { user } = await setupApp(aScenario().withSize(4))
    await hoverTile(user, 2, 0)

    await moveHeroTo(2, 0)

    expect(getMapCursor()).toBe('hero')
  })

  test('given a defeated monster when the mouse is over its tile then the cursor is the horse', async () => {
    const { user } = await setupApp(
      aScenario().withSize(3).withEntities(aHero().withArmy(ARMY_THAT_WINS), aMonster().at(1, 0))
    )
    await moveHeroTo(1, 0)
    await winBattle(user)
    await waitMs()

    await hoverTile(user, 1, 0)

    expect(getMapCursor()).toBe('move')
  })

  test('given a collected resource when the mouse is over its tile then the cursor is the horse', async () => {
    const { user } = await setupApp(
      aScenario().withSize(3).withEntities(aHero(), aResource().at(1, 0))
    )
    await moveHeroTo(1, 0)
    await waitMs()

    await hoverTile(user, 1, 0)

    expect(getMapCursor()).toBe('move')
  })

  describe('a Shipyard', () => {
    const SIDE = { x: 1, y: 1 }
    const ENTRANCE = { x: 2, y: 1 }

    const aShipyardScenario = (shipyard, { rockRow = 9 } = {}) =>
      aScenario()
        .withSize(5, 8)
        .withTiles(new Array(5 * 8).fill(GRASS).fill(ROCK, rockRow * 5, rockRow * 5 + 5))
        .withEntities(
          aHero().at(4, 3),
          shipyard.at(ENTRANCE.x, ENTRANCE.y),
          aTown().named('Whitemoon').ownedByPlayer().at(2, 7)
        )

    test("given the player's own Shipyard when the mouse is over its side then the cursor is the ship", async () => {
      const { user } = await setupApp(aShipyardScenario(aShipyard().ownedBy('red')))

      await hoverTile(user, SIDE.x, SIDE.y)

      expect(getMapCursor()).toBe('sail')
    })

    test("given the player's own Shipyard the hero can't get to when the mouse is over its entrance then the cursor is the ship", async () => {
      const { user } = await setupApp(aShipyardScenario(aShipyard().ownedBy('red'), { rockRow: 2 }))

      await hoverTile(user, ENTRANCE.x, ENTRANCE.y)

      expect(getMapCursor()).toBe('sail')
    })

    test("given the player's own Shipyard the hero can get to when the mouse is over its entrance then the cursor is the rearing horse", async () => {
      const { user } = await setupApp(aShipyardScenario(aShipyard().ownedBy('red')))

      await hoverTile(user, ENTRANCE.x, ENTRANCE.y)

      expect(getMapCursor()).toBe('visit')
    })

    test.each([
      { owner: 'an enemy', shipyard: aShipyard().ownedBy('blue') },
      { owner: 'nobody', shipyard: aShipyard() }
    ])('given a Shipyard of $owner when the mouse is over its side then the cursor is the arrow', async ({
      shipyard
    }) => {
      const { user } = await setupApp(aShipyardScenario(shipyard))

      await hoverTile(user, SIDE.x, SIDE.y)

      expect(getMapCursor()).toBe('arrow')
    })

    test("given a town is selected when the mouse is over the player's own Shipyard then the cursor is the arrow", async () => {
      const { user } = await setupApp(aShipyardScenario(aShipyard().ownedBy('red')))
      await user.click(getTownInTownList('Whitemoon'))

      await hoverTile(user, SIDE.x, SIDE.y)

      expect(getMapCursor()).toBe('arrow')
    })
  })

  describe('boats', () => {
    const aLakeScenario = ({ waterTiles = 2, others = [] } = {}) =>
      aScenario()
        .withSize(waterTiles + 3, 1)
        .withTiles([GRASS, ...new Array(waterTiles).fill(WATER), GRASS, GRASS])
        .withEntities(aHero(), aBoat().at(1, 0), ...others)

    async function setupHeroAtSea(scenario) {
      const app = await setupApp(scenario)
      await confirmMove(app.user, 1, 0)
      await endTurns(app.user, 1)
      return app
    }

    test('given a boat the hero can board when the mouse is over it then the cursor is the ship', async () => {
      const { user } = await setupApp(aLakeScenario())

      await hoverTile(user, 1, 0)

      expect(getMapCursor()).toBe('sail')
    })

    test('given a hero at sea when the mouse is over water they can sail to then the cursor is the ship', async () => {
      const { user } = await setupHeroAtSea(aLakeScenario())

      await hoverTile(user, 2, 0)

      expect(getMapCursor()).toBe('sail')
    })

    test('given a hero at sea when the mouse is over water they reach tomorrow then the ship shows 2', async () => {
      const { user } = await setupHeroAtSea(aLakeScenario({ waterTiles: 20 }))

      await hoverTile(user, 17, 0)

      expect(getMapCursor()).toBe('sail-2')
    })

    test('given a hero at sea when the mouse is over a clear shore tile then the cursor is the anchor', async () => {
      const { user } = await setupHeroAtSea(aLakeScenario())

      await hoverTile(user, 3, 0)

      expect(getMapCursor()).toBe('land')
    })

    test('given a hero at sea when the mouse is over a shore tile next to a monster then the cursor is the crossed swords', async () => {
      const { user } = await setupHeroAtSea(aLakeScenario({ others: [aMonster().at(4, 0)] }))

      await hoverTile(user, 3, 0)

      expect(getMapCursor()).toBe('attack')
    })

    test('given a hero at sea when the mouse is over a shore tile with something on it then the cursor is the arrow', async () => {
      const { user } = await setupHeroAtSea(aLakeScenario({ others: [aResource().at(3, 0)] }))

      await hoverTile(user, 3, 0)

      expect(getMapCursor()).toBe('arrow')
    })

    test('given a hero at sea when the mouse is over a pickup on the water they can sail to then the cursor is the ship', async () => {
      const { user } = await setupHeroAtSea(
        aLakeScenario({ others: [aBonusObject().withType('CRATE').at(2, 0)] })
      )

      await hoverTile(user, 2, 0)

      expect(getMapCursor()).toBe('sail')
    })

    test('given a hero ashore when the mouse is over a bank on the water they can visit from there then the cursor is the rearing horse', async () => {
      const { user } = await setupApp(
        aScenario()
          .withTerrain('ggw')
          .withEntities(aHero(), aBonusObject().withType('WRECK').at(2, 0))
      )

      await hoverTile(user, 2, 0)

      expect(getMapCursor()).toBe('visit')
    })

    test('given a hero in a boat when the mouse is over a monster on the water then the cursor is the crossed swords', async () => {
      const { user } = await setupApp(
        aScenario()
          .withSize(2, 1)
          .withTiles([WATER, WATER])
          .withEntities(aHero(), aBoat().at(0, 0), aMonster().at(1, 0))
      )

      await hoverTile(user, 1, 0)

      expect(getMapCursor()).toBe('attack')
    })

    test('given a boat next to a monster on the water when the mouse is over the boat then the cursor is the ship', async () => {
      const { user } = await setupApp(aLakeScenario({ others: [aMonster().at(2, 0)] }))

      await hoverTile(user, 1, 0)

      expect(getMapCursor()).toBe('sail')
    })

    const ON_THE_SHORE = { where: 'on the shore', boats: [] }
    const IN_A_BOAT = { where: 'in a boat', boats: [aBoat().at(1, 0)] }

    const aHeroNextToTheSea = ({ boats }) => aHero().at(boats.length, 0)

    const aMeetingAtSea = (from, other) =>
      aScenario()
        .withSize(3, 1)
        .withTiles([GRASS, WATER, WATER])
        .withEntities(
          aHeroNextToTheSea(from),
          ...from.boats,
          other.withId('hero-2').at(from.boats.length + 1, 0),
          aBoat()
            .withId('boat-2')
            .at(from.boats.length + 1, 0)
        )

    test.each([
      ON_THE_SHORE,
      IN_A_BOAT
    ])('given a hero $where when the mouse is over an enemy hero in a boat next to them then the cursor is the crossed swords', async (from) => {
      const { user } = await setupApp(aMeetingAtSea(from, aHero().ownedBy('blue')))

      await hoverTile(user, from.boats.length + 1, 0)

      expect(getMapCursor()).toBe('attack')
    })

    test.each([
      ON_THE_SHORE,
      IN_A_BOAT
    ])("given a hero $where when the mouse is over another of the player's heroes in a boat next to them then the cursor is the exchange", async (from) => {
      const { user } = await setupApp(aMeetingAtSea(from, aHero()))

      await hoverTile(user, from.boats.length + 1, 0)

      expect(getMapCursor()).toBe('exchange')
    })

    test('given a hero in a boat when the mouse is over an enemy hero on the shore then the cursor is the arrow', async () => {
      const { user } = await setupApp(
        aScenario()
          .withSize(2, 1)
          .withTiles([WATER, GRASS])
          .withEntities(
            aHero(),
            aBoat().at(0, 0),
            aHero().withId('hero-2').ownedBy('blue').at(1, 0)
          )
      )

      await hoverTile(user, 1, 0)

      expect(getMapCursor()).toBe('arrow')
    })
  })

  describe('with a dialog open over the map', () => {
    // Stepping onto the chest opens its dialog; the dialog lies over the map, tile (4, 2) under it.
    async function openChestDialog() {
      const app = await setupApp(
        aScenario().withSize(5, 3).withEntities(aHero().at(0, 1), aTreasureChest().at(1, 1))
      )
      await moveHeroTo(1, 1)
      return app
    }

    async function hoverDialogOverTile(user, x, y) {
      const { coords } = pointerOverTile(x, y)
      await user.pointer({ target: getTreasureChestDialog(), coords })
    }

    test('given the chest dialog is open when the mouse is over the dialog then the cursor is the arrow', async () => {
      const { user } = await openChestDialog()

      await hoverDialogOverTile(user, 4, 2)

      expect(getCursorOver(getTreasureChestDialog())).toBe('arrow')
    })

    test('given the chest dialog is open when the mouse is over the dialog then the status bar is empty', async () => {
      const { user } = await openChestDialog()

      await hoverDialogOverTile(user, 4, 2)

      expectStatusBarText('')
    })

    test('given the chest dialog was closed when the mouse is over a tile then the cursor shows the route again', async () => {
      const { user } = await openChestDialog()
      await hoverDialogOverTile(user, 4, 2)
      await takeFromTreasureChestDialog(user, 'gold')

      await hoverTile(user, 4, 2)

      expect(getMapCursor()).toBe('move')
    })
  })

  describe('edge scrolling', () => {
    // 1000x700 map view over a 60x40 map, with the hero in the middle so it can scroll every way.
    async function setupScrollableMap(hero = aHero().at(30, 20)) {
      return setupMovementBehaviorApp({
        loadGameOptions: aScenario()
          .withSize(60, 40)
          .withEntities(hero)
          .withDefinitions(gameDefinitions)
          .build(),
        viewportSize: { width: 1000, height: 700 }
      }).then(async (app) => {
        await loadAppStyles()
        return app
      })
    }

    test.each([
      { edge: 'top', x: 500, y: 5, cursor: 'scroll-n' },
      { edge: 'top right corner', x: 995, y: 5, cursor: 'scroll-ne' },
      { edge: 'right', x: 995, y: 350, cursor: 'scroll-e' },
      { edge: 'bottom right corner', x: 995, y: 695, cursor: 'scroll-se' },
      { edge: 'bottom', x: 500, y: 695, cursor: 'scroll-s' },
      { edge: 'bottom left corner', x: 5, y: 695, cursor: 'scroll-sw' },
      { edge: 'left', x: 5, y: 350, cursor: 'scroll-w' },
      { edge: 'top left corner', x: 5, y: 5, cursor: 'scroll-nw' }
    ])('given the mouse stays at the $edge of the map when the map scrolls then the cursor is $cursor', async ({
      x,
      y,
      cursor
    }) => {
      await setupScrollableMap()

      await holdMouseOverMap(x, y)

      expect(getMapCursor()).toBe(cursor)
    })

    test('given the map is at its left border when the mouse stays at the left edge then the cursor is not a scroll arrow', async () => {
      await setupScrollableMap(aHero().at(1, 20))

      await holdMouseOverMap(5, 350)

      expect(getMapCursor()).toBe('move')
    })

    test('given the map is at its top border when the mouse stays in the top left corner then the cursor points left only', async () => {
      await setupScrollableMap(aHero().at(30, 1))

      await holdMouseOverMap(5, 5)

      expect(getMapCursor()).toBe('scroll-w')
    })

    test('given the map is scrolling when the mouse moves onto the hero then the cursor is the hero helmet', async () => {
      await setupScrollableMap()
      await holdMouseOverMap(5, 350)

      moveMouseOntoTile(30, 20)

      expect(getMapCursor()).toBe('hero')
    })
  })
})
