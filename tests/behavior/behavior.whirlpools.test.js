// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { confirmTileClickByDispatch, expectBoatAt, expectHeroAt } from './adventure-map.utils.js'
import {
  closeInteractionModal,
  expectInteractionModalClosed,
  expectMovementPoints,
  readInfoBoxArmy,
  readMessage,
  readMessageRewards
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  pressKey,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { queryBattleScreen } from './battle.utils.js'
import {
  aBoat,
  aCreatureDefinition,
  aHero,
  anArtifactDefinition,
  aScenario,
  aWhirlpool
} from './builders.js'
import { WATER } from './terrain-codes.js'

const FALLEN_OVERBOARD = 'A whirlpool engulfs your ship.  Some of your army has fallen overboard.'

const SPACE = ' '
const EMPTY = ''

const TROLL = 'TROLL'
const RAT = 'RAT'
const HAT = 'HAT'
const CAP = 'CAP'

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  monsters: {
    [TROLL]: aCreatureDefinition()
      .withName('Troll')
      .withNamePlural('Trolls')
      .withFightValue(100)
      .withAiValue(100)
      .build(),
    [RAT]: aCreatureDefinition()
      .withName('Rat')
      .withNamePlural('Rats')
      .withFightValue(10)
      .withAiValue(1000)
      .build()
  },
  artifacts: {
    [HAT]: anArtifactDefinition()
      .withName('Hat')
      .withSlot('HELMET')
      .withProtectsFromWhirlpools(true)
      .build(),
    [CAP]: anArtifactDefinition().withName('Cap').withSlot('HELMET').build()
  },
  whirlpools: {
    WHIRLPOOL: {
      name: 'Whirlpool',
      set: 'WHIRLPOOL',
      isExit: true,
      entrances: [
        { x: -2, y: -1 },
        { x: -1, y: -1 },
        { x: 0, y: -1 },
        { x: -2, y: 0 },
        { x: -1, y: 0 }
      ]
    }
  }
}

const WIDTH = 30
const HEIGHT = 12

const START = { x: 2, y: 4 }
const WAY_IN = { x: 3, y: 4 }
const ENTERED = { x: 5, y: 4 }
const ABOVE_THE_ENTERED = { x: 4, y: 2 }
const WAY_IN_FROM_ABOVE = { x: 4, y: 3 }
const BEYOND_THE_ENTERED = { x: 6, y: 4 }
const A_FULL_DAY_FROM_THE_WAY_OUT = { x: 20, y: 4 }

const OTHER = { x: 13, y: 9 }
const OTHER_FIRST_ENTRANCE = { x: 11, y: 8 }
const NEXT_TO_THE_OTHER = { x: 14, y: 9 }
const ANOTHER_TILE_OF_THE_OTHER = { x: 12, y: 9 }
const TILES_OF_THE_OTHER = [8, 9].flatMap((y) => [11, 12, 13].map((x) => ({ x, y })))

const THIRD = { x: 24, y: 9 }
const THIRD_LAST_ENTRANCE = { x: 23, y: 9 }

const FULL_MOVEMENT_POINTS = 1500
const STEP_COST = 100
const DIAGONAL_STEP_COST = 141

const PICKS_THE_FIRST = () => 0
const PICKS_THE_LAST = () => 0.999

const at = (entity, { x, y }) => entity.at(x, y)

const troll = (count) => ({ creature: TROLL, count })
const rats = (count) => ({ creature: RAT, count })

const theHero = () =>
  aHero()
    .withName('Christian')
    .withArmy([troll(10)])

const theEntered = () => at(aWhirlpool().withId('entered'), ENTERED)
const theOther = () => at(aWhirlpool().withId('other'), OTHER)
const theThird = () => at(aWhirlpool().withId('third'), THIRD)
const anEmptyBoat = (tile, index = 0) => at(aBoat().withId(`empty-boat-${index}`), tile)

const aSeaWith = (hero, startTile, ...entities) =>
  aScenario()
    .withSize(WIDTH, HEIGHT)
    .withTiles(new Array(WIDTH * HEIGHT).fill(WATER))
    .withEntities(at(hero, startTile), at(aBoat(), startTile), ...entities)
    .withDefinitions(gameDefinitions)

const aSeaWithTwoWhirlpools = ({ hero = theHero(), start = START, others = [] } = {}) =>
  aSeaWith(hero, start, theEntered(), theOther(), ...others)

const aSeaWithTheArmy = (...army) => aSeaWithTwoWhirlpools({ hero: theHero().withArmy(army) })

function setupApp(scenario, { random = PICKS_THE_FIRST, eventLog } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { interactionModalTransitionMs: 0, random },
    eventLog
  })
}

async function sailTo({ x, y }) {
  confirmTileClickByDispatch(x, y)
  await waitMs()
}

const expectChristianAt = ({ x, y }) => expectHeroAt(x, y)
const expectChristiansBoatAt = ({ x, y }) => expectBoatAt(x, y)

const readArmy = () => readInfoBoxArmy().filter((slot) => slot !== EMPTY)

describe('whirlpools behavior', () => {
  describe('the trip', () => {
    test('a hero who sails into a whirlpool comes out of the other one, in their boat', async () => {
      await setupApp(aSeaWithTwoWhirlpools())

      await sailTo(WAY_IN)

      expectChristianAt(OTHER)
      expectChristiansBoatAt(OTHER)
    })

    test.each([
      { roll: 'lowest', random: PICKS_THE_FIRST, exit: OTHER },
      { roll: 'highest', random: PICKS_THE_LAST, exit: THIRD_LAST_ENTRANCE }
    ])('with several others, the $roll roll decides which one and which of its tiles', async ({
      random,
      exit
    }) => {
      await setupApp(aSeaWithTwoWhirlpools({ others: [theThird()] }), { random })

      await sailTo(WAY_IN)

      expectChristianAt(exit)
    })

    test('the trip costs only the step into the whirlpool', async () => {
      const { user } = await setupApp(aSeaWithTwoWhirlpools())

      await sailTo(WAY_IN)
      await closeInteractionModal(user)

      expectChristianAt(OTHER)
      expectMovementPoints(FULL_MOVEMENT_POINTS - STEP_COST, FULL_MOVEMENT_POINTS)
    })

    test('a hero can sail in from the row above', async () => {
      await setupApp(aSeaWithTwoWhirlpools({ start: ABOVE_THE_ENTERED }))

      await sailTo(WAY_IN_FROM_ABOVE)

      expectChristianAt(OTHER)
      expect(readMessage()).toBe(FALLEN_OVERBOARD)
    })

    test('a hero who came out can sail on from there the same day', async () => {
      const { user } = await setupApp(aSeaWithTwoWhirlpools())
      await sailTo(WAY_IN)
      await closeInteractionModal(user)

      await sailTo(NEXT_TO_THE_OTHER)

      expectChristianAt(NEXT_TO_THE_OTHER)
    })

    test('a hero who moves to another tile of the whirlpool they came out of is taken again', async () => {
      const { user } = await setupApp(aSeaWithTwoWhirlpools())
      await sailTo(WAY_IN)
      await closeInteractionModal(user)

      await sailTo(ANOTHER_TILE_OF_THE_OTHER)

      expectChristianAt(ENTERED)
    })

    test('Space takes a hero with no movement points left through again', async () => {
      const { user } = await setupApp(aSeaWithTwoWhirlpools({ start: A_FULL_DAY_FROM_THE_WAY_OUT }))
      await sailTo(ENTERED)
      await closeInteractionModal(user)
      expectChristianAt(OTHER)
      expectMovementPoints(0, FULL_MOVEMENT_POINTS)

      await pressKey(user, SPACE)

      expectChristianAt(ENTERED)
    })

    test('a route to a tile beyond a whirlpool goes around it', async () => {
      await setupApp(aSeaWithTwoWhirlpools())

      await sailTo(BEYOND_THE_ENTERED)

      expectChristianAt(BEYOND_THE_ENTERED)
      expectMovementPoints(
        FULL_MOVEMENT_POINTS - 2 * STEP_COST - 2 * DIAGONAL_STEP_COST,
        FULL_MOVEMENT_POINTS
      )
    })

    test('a tile with another hero on it is left out of the draw', async () => {
      const enemy = at(aHero().withId('enemy').withName('Valeska').ownedBy('blue'), OTHER)
      await setupApp(aSeaWithTwoWhirlpools({ others: [enemy, anEmptyBoat(OTHER)] }))

      await sailTo(WAY_IN)

      expectChristianAt(OTHER_FIRST_ENTRANCE)
      expect(queryBattleScreen()).toBeNull()
    })

    test('a tile with an empty boat on it is left out of the draw', async () => {
      await setupApp(aSeaWithTwoWhirlpools({ others: [anEmptyBoat(OTHER)] }))

      await sailTo(WAY_IN)

      expectChristianAt(OTHER_FIRST_ENTRANCE)
    })

    test('after a reload the hero is where they came out, with the army they had left', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aSeaWithTwoWhirlpools()
      await setupApp(scenario, { eventLog })
      await sailTo(WAY_IN)

      await setupApp(scenario, { eventLog, random: PICKS_THE_LAST })

      expectChristianAt(OTHER)
      expectChristiansBoatAt(OTHER)
      expect(readArmy()).toEqual(['Trolls 5'])
    })
  })

  describe('what falls overboard', () => {
    test('the weakest stack loses half, rounded up, and the message says so with the creatures lost', async () => {
      await setupApp(aSeaWithTheArmy(troll(10), rats(5)))

      await sailTo(WAY_IN)

      expect(readMessage()).toBe(FALLEN_OVERBOARD)
      expect(readMessageRewards()).toEqual(['-3 Rats'])
      expect(readArmy()).toEqual(['Trolls 10', 'Rats 2'])
    })

    test('the weakest stack is the one with the lowest Fight Value for its whole count, though its AI Value is higher', async () => {
      const trollsWorth200 = troll(2)
      const ratsWorth100 = rats(10)
      await setupApp(aSeaWithTheArmy(trollsWorth200, ratsWorth100))

      await sailTo(WAY_IN)

      expect(readArmy()).toEqual(['Trolls 2', 'Rats 5'])
    })

    test('of two equally weak stacks, the first loses creatures', async () => {
      await setupApp(aSeaWithTheArmy(troll(10), rats(20), troll(2)))

      await sailTo(WAY_IN)

      expect(readArmy()).toEqual(['Trolls 10', 'Rats 10', 'Trolls 2'])
    })

    test('a weakest stack of one creature is gone', async () => {
      await setupApp(aSeaWithTheArmy(rats(1), troll(10)))

      await sailTo(WAY_IN)

      expect(readMessageRewards()).toEqual(['-1 Rat'])
      expect(readArmy()).toEqual(['Trolls 10'])
    })

    test('a hero with a single creature goes through without a loss or a message', async () => {
      await setupApp(aSeaWithTheArmy(rats(1)))

      await sailTo(WAY_IN)

      expectChristianAt(OTHER)
      expectInteractionModalClosed()
      expect(readArmy()).toEqual(['Rat 1'])
    })

    test("a hero wearing the Sea Captain's Hat goes through without a loss or a message", async () => {
      await setupApp(aSeaWithTwoWhirlpools({ hero: theHero().withArtifacts([HAT]) }))

      await sailTo(WAY_IN)

      expectChristianAt(OTHER)
      expectInteractionModalClosed()
      expect(readArmy()).toEqual(['Trolls 10'])
    })

    test('a hero with the hat in the backpack loses creatures', async () => {
      const wearingTheCapInstead = theHero().withArtifacts([CAP, HAT])
      await setupApp(aSeaWithTwoWhirlpools({ hero: wearingTheCapInstead }))

      await sailTo(WAY_IN)

      expect(readArmy()).toEqual(['Trolls 5'])
    })

    test('in the only whirlpool of the map, the hero stays and loses creatures', async () => {
      await setupApp(aSeaWith(theHero(), START, theEntered()))

      await sailTo(WAY_IN)

      expectChristianAt(WAY_IN)
      expect(readMessage()).toBe(FALLEN_OVERBOARD)
      expect(readArmy()).toEqual(['Trolls 5'])
    })

    test('with every exit tile taken, the hero stays and loses creatures', async () => {
      const boats = TILES_OF_THE_OTHER.map(anEmptyBoat)
      await setupApp(aSeaWithTwoWhirlpools({ others: boats }))

      await sailTo(WAY_IN)

      expectChristianAt(WAY_IN)
      expect(readArmy()).toEqual(['Trolls 5'])
    })
  })
})
