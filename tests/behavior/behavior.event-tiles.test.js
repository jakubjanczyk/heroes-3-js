// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  clickTile,
  confirmMove,
  expectHeroAt,
  expectPreviewTargetAt,
  expectResourceNotPresent,
  getEventEntity,
  getHeroEntity,
  hoverTile,
  readInfoPopupLines
} from './adventure-map.utils.js'
import {
  clickEndTurn,
  closeInteractionModal,
  expectInteractionModalClosed,
  expectResourceTotal,
  expectStatusBarText,
  readMessage,
  readMessagePictures,
  readMessageRewards
} from './adventure-panels.utils.js'
import { castSpellFromMap } from './adventure-spells.utils.js'
import {
  createMemoryEventLog,
  flushMicrotasks,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import {
  closeBattleResults,
  LOWEST_ROLLS,
  queryBattleScreen,
  retreat,
  winBattle
} from './battle.utils.js'
import {
  ARMY_THAT_WINS,
  aHero,
  aMonster,
  anEvent,
  aResource,
  aScenario,
  aSpellDefinition,
  aTown
} from './builders.js'
import { clickHeroInHeroList, holdRightButtonOnHeroScreenBox } from './hero-screen.utils.js'
import { GRASS, ROCK } from './terrain-codes.js'
import { openThievesGuildOf, readThievesGuildRanking } from './town-screen.utils.js'

const HERO = 'Sir Christian'
const OTHER_HERO = 'Edric'
const MESSAGE = 'An old man waves you over to his cart.'
const EVENT_TILE = { x: 2, y: 0 }
const STARTING_GOLD = 500
const COMPUTER_STARTING_WOOD_AND_ORE = 20
const COMPUTER_TURN_MS = 2000

const DIMENSION_DOOR = aSpellDefinition()
  .withName('Dimension Door')
  .withLevel(5)
  .withSchools(['AIR'])
  .withKind('adventure')
  .withCosts([25, 20, 20, 20])
  .describedAs('Dimension Door description.')
  .withDimensionDoor({
    castsPerDay: [1, 2, 3, 4],
    movementPoints: [300, 300, 300, 200],
    range: { x: 9, y: 8 }
  })
  .build()

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  monsters: readGameData('monsters.json'),
  resources: readGameData('resources.json'),
  towns: readGameData('towns.json'),
  buildings: readGameData('buildings.json'),
  tavern: readGameData('tavern.json'),
  spells: { DIMENSION_DOOR }
}

const anEventOnTheWay = () => anEvent().withMessage(MESSAGE).at(EVENT_TILE.x, EVENT_TILE.y)
const aGiftOfGold = (gold = 1000) =>
  anEventOnTheWay().withContents({ resources: { GOLD_PILE: gold } })

const aWalkingHero = () => aHero().withName(HERO).withSecondarySkills([]).at(0, 0)

const aCorridor = ({ hero = aWalkingHero(), event = anEventOnTheWay(), others = [] } = {}) =>
  aScenario()
    .withSize(6, 1)
    .withEntities(hero, event, ...others)
    .withDefinitions(gameDefinitions)
    .withStartingResources({ GOLD_PILE: STARTING_GOLD })

const aCorridorWithTwoHeroes = (event) =>
  aCorridor({
    hero: aWalkingHero().at(1, 0),
    event,
    others: [aHero().withId('hero-2').withName(OTHER_HERO).at(0, 0)]
  })

const aFieldWithAGuardedEvent = ({ army }) =>
  aScenario()
    .withSize(6, 3)
    .withEntities(
      aWalkingHero().withArmy(army).at(0, 2),
      aHero().withId('hero-2').withName(OTHER_HERO).at(0, 0),
      aGiftOfGold(1000).at(3, 2),
      aMonster().at(4, 1)
    )
    .withDefinitions(gameDefinitions)
    .withStartingResources({ GOLD_PILE: STARTING_GOLD })

const aTownWithTavern = (name) =>
  aTown().withId(name).named(name).ownedByPlayer().withBuildings(['TAVERN'])

const BLUE_START = { x: 40, y: 12 }
const ON_BLUES_WAY = { x: 38, y: 12 }
const BLUES_PILE = { x: 36, y: 12 }

const MAP_WITH_BLUE = { width: 60, height: 13 }

const isBesideBluesWay = (x, y) =>
  (y === BLUE_START.y - 1 && x >= BLUES_PILE.x - 1 && x <= BLUE_START.x + 1) ||
  (y === BLUE_START.y && (x === BLUES_PILE.x - 1 || x === BLUE_START.x + 1))

const tilesWithBluesWayWalledIn = () =>
  Array.from({ length: MAP_WITH_BLUE.width * MAP_WITH_BLUE.height }, (_, index) =>
    isBesideBluesWay(index % MAP_WITH_BLUE.width, Math.floor(index / MAP_WITH_BLUE.width))
      ? ROCK
      : GRASS
  )

const aHeroWalledInWithDimensionDoor = () =>
  aHero()
    .withName(HERO)
    .withPrimarySkills({ knowledge: 10 })
    .withSecondarySkills([])
    .withSpellBook(true)
    .withSpells(['DIMENSION_DOOR'])
    .at(32, 8)

const aGameAgainstBlue = (event) =>
  aScenario()
    .withSize(MAP_WITH_BLUE.width, MAP_WITH_BLUE.height)
    .withTiles(tilesWithBluesWayWalledIn())
    .withRockAround(32, 8)
    .withEntities(
      aHeroWalledInWithDimensionDoor(),
      aHero().withId('blue-hero').ownedBy('blue').at(BLUE_START.x, BLUE_START.y),
      aResource().withId('pile').at(BLUES_PILE.x, BLUES_PILE.y),
      event.at(ON_BLUES_WAY.x, ON_BLUES_WAY.y),
      aTownWithTavern('Whitemoon').at(4, 3),
      aTownWithTavern('Blackburn').at(12, 3)
    )
    .withDefinitions(gameDefinitions)
    .withStartingResources({ WOOD_PILE: COMPUTER_STARTING_WOOD_AND_ORE + 1 })

function setupApp(scenario, { eventLog } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { random: LOWEST_ROLLS, fadeOutMsByKind: { MONSTER: 0 } },
    eventLog
  })
}

async function walkTo(user, x, y) {
  await confirmMove(user, x, y)
  await waitMs()
}

async function closeMessage(user) {
  await closeInteractionModal(user)
  await flushMicrotasks()
}

async function playBluesTurn(user) {
  await clickEndTurn(user)
  await waitMs(COMPUTER_TURN_MS)
}

async function closeResults(user) {
  await closeBattleResults(user)
  await flushMicrotasks()
}

describe('event tiles behavior', () => {
  describe('an event tile', () => {
    test('is not drawn on the map', async () => {
      await setupApp(aCorridor())

      expect(getEventEntity()).toBeNull()
    })

    test('shows nothing in the status bar, as an empty tile', async () => {
      const { user } = await setupApp(aCorridor())

      await hoverTile(user, EVENT_TILE.x, EVENT_TILE.y)

      expectStatusBarText('Grass')
    })

    test('stops a hero walking over it and shows its message', async () => {
      const { user } = await setupApp(aCorridor())

      await walkTo(user, 5, 0)

      expectHeroAt(EVENT_TILE.x, EVENT_TILE.y)
      expect(readMessage()).toBe(MESSAGE)
    })

    test('leaves the rest of the route to walk with one more click', async () => {
      const { user } = await setupApp(aCorridor())
      await walkTo(user, 5, 0)
      await closeMessage(user)
      expectPreviewTargetAt(5, 0)

      await clickTile(user, 5, 0)
      await waitMs()

      expectHeroAt(5, 0)
    })

    test('gives what it holds, one message for each kind of thing, after its own message', async () => {
      const { user } = await setupApp(
        aCorridor({
          event: anEventOnTheWay().withContents({
            primarySkills: { attack: 2 },
            resources: { GOLD_PILE: 1000 }
          })
        })
      )

      await walkTo(user, 5, 0)

      expect(readMessage()).toBe(MESSAGE)
      expect(readMessagePictures()).toEqual([])
      await closeMessage(user)
      expect(readMessage()).toBe('Sir Christian learns something.')
      expect(readMessageRewards()).toEqual(['+2 Attack'])
      await closeMessage(user)
      expect(readMessage()).toBe('Sir Christian has found treasure.')
      expect(readMessageRewards()).toEqual(['1000 Gold'])
      expectResourceTotal('Gold', STARTING_GOLD + 1000)
    })

    test('shows only its message when it holds nothing', async () => {
      const { user } = await setupApp(aCorridor())

      await walkTo(user, 5, 0)
      expect(readMessage()).toBe(MESSAGE)
      await closeMessage(user)

      expectInteractionModalClosed()
    })

    test('shows only the messages for what it gives when it has none of its own', async () => {
      const { user } = await setupApp(
        aCorridor({ event: aGiftOfGold(1000).withMessage(undefined) })
      )

      await walkTo(user, 5, 0)
      expect(readMessage()).toBe('Sir Christian has found treasure.')
      await closeMessage(user)

      expectInteractionModalClosed()
    })

    test('is listed as an Event Visit among what changes the morale of a hero it cheered', async () => {
      const { user } = await setupApp(
        aCorridor({ event: anEventOnTheWay().withContents({ morale: 1 }) })
      )
      await walkTo(user, 5, 0)
      await closeMessage(user)
      await closeMessage(user)

      await clickHeroInHeroList(user, HERO)
      await holdRightButtonOnHeroScreenBox(user, 'Morale')

      expect(readInfoPopupLines()).toContain('Event Visit +1')
    })
  })

  describe('how often it happens', () => {
    test('a one-time event lets the next hero walk over it', async () => {
      const { user } = await setupApp(aCorridorWithTwoHeroes(aGiftOfGold(1000)))
      await walkTo(user, EVENT_TILE.x, EVENT_TILE.y)
      await closeMessage(user)
      await closeMessage(user)
      await walkTo(user, 5, 0)

      await clickHeroInHeroList(user, OTHER_HERO)
      await walkTo(user, 4, 0)

      expectHeroAt(4, 0, 'hero-2')
      expectInteractionModalClosed()
      expectResourceTotal('Gold', STARTING_GOLD + 1000)
    })

    test('an event for every visit happens again when a hero comes back', async () => {
      const { user } = await setupApp(aCorridor({ event: anEventOnTheWay().onEveryVisit() }))
      await walkTo(user, EVENT_TILE.x, EVENT_TILE.y)
      await closeMessage(user)
      await walkTo(user, 4, 0)
      expectInteractionModalClosed()

      await walkTo(user, 0, 0)

      expectHeroAt(EVENT_TILE.x, EVENT_TILE.y)
      expect(readMessage()).toBe(MESSAGE)
    })
  })

  describe('who it is for', () => {
    test("a hero of a player it doesn't name walks over it", async () => {
      const { user } = await setupApp(aCorridor({ event: anEventOnTheWay().forPlayers('blue') }))

      await walkTo(user, 5, 0)

      expectHeroAt(5, 0)
      expectInteractionModalClosed()
    })

    test('a computer hero gets what it holds, and the player sees no message', async () => {
      const { user } = await setupApp(
        aGameAgainstBlue(anEventOnTheWay().withContents({ resources: { WOOD_PILE: 5 } }))
      )

      await playBluesTurn(user)

      expectInteractionModalClosed()
      expectResourceNotPresent('pile')
      await openThievesGuildOf(user, 'Whitemoon')
      expect(readThievesGuildRanking('Wood & Ore')).toEqual({ '1st': ['blue'], '2nd': ['red'] })
    })

    test("a one-time event a computer hero set off is gone for the player's heroes", async () => {
      const { user } = await setupApp(aGameAgainstBlue(anEventOnTheWay()))
      await playBluesTurn(user)

      await castSpellFromMap(user, 'Dimension Door')
      await clickTile(user, ON_BLUES_WAY.x + 1, ON_BLUES_WAY.y)
      await walkTo(user, ON_BLUES_WAY.x, ON_BLUES_WAY.y)

      expectHeroAt(ON_BLUES_WAY.x, ON_BLUES_WAY.y)
      expectInteractionModalClosed()
    })
  })

  describe('on a tile a monster guards', () => {
    test('the event comes after the battle is won', async () => {
      const { user } = await setupApp(aFieldWithAGuardedEvent({ army: ARMY_THAT_WINS }))

      await walkTo(user, 3, 2)
      expect(queryBattleScreen()).toBeTruthy()
      expectInteractionModalClosed()
      await winBattle(user)
      await flushMicrotasks()

      expect(readMessage()).toBe(MESSAGE)
      expectResourceTotal('Gold', STARTING_GOLD + 1000)
    })

    test("the event doesn't happen when the hero retreats", async () => {
      const { user } = await setupApp(
        aFieldWithAGuardedEvent({ army: [{ creature: 'MARKSMAN', count: 20 }] })
      )

      await walkTo(user, 3, 2)
      await retreat(user)
      await closeResults(user)

      expect(getHeroEntity()).toBeNull()
      expectInteractionModalClosed()
      expectResourceTotal('Gold', STARTING_GOLD)
    })
  })

  describe('after a reload', () => {
    test("the hero keeps what it gave, and it doesn't happen again", async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aCorridor({ event: aGiftOfGold(1000) })
      const { user } = await setupApp(scenario, { eventLog })
      await walkTo(user, 3, 0)

      const reloaded = await setupApp(scenario, { eventLog })
      await walkTo(reloaded.user, 4, 0)
      await walkTo(reloaded.user, 1, 0)

      expectHeroAt(1, 0)
      expectInteractionModalClosed()
      expectResourceTotal('Gold', STARTING_GOLD + 1000)
    })
  })
})
