// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import {
  confirmTileClickByDispatch,
  expectHeroAt,
  getMapViewCentreTile,
  isTileExplored
} from './adventure-map.utils.js'
import {
  expectInteractionModalClosed,
  expectMovementPoints,
  readMessage
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { loadAppStyles } from './app-styles.js'
import { queryBattleScreen, winBattle } from './battle.utils.js'
import { ARMY_THAT_WINS, aHero, aMonolith, aMonster, aScenario } from './builders.js'

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  monsters: readGameData('monsters.json'),
  monoliths: {
    RED_ENTRANCE: { name: 'Red Entrance', set: 'RED', isEntrance: true, isExit: false },
    RED_EXIT: { name: 'Red Exit', set: 'RED', isEntrance: false, isExit: true },
    BLUE_EXIT: { name: 'Blue Exit', set: 'BLUE', isEntrance: false, isExit: true },
    TWO_WAY: { name: 'Two Way', set: 'GREEN', isEntrance: true, isExit: true }
  }
}

const NO_LONGER_WORKS =
  'This structure is obviously a travel gate, but it no longer appears to be functioning.'

const START = { x: 2, y: 6 }
const ENTRANCE = { x: 2, y: 5 }
const EXIT = { x: 25, y: 12 }
const SECOND_EXIT = { x: 15, y: 3 }
const BELOW_THE_EXIT = { x: 25, y: 13 }

const FULL_MOVEMENT_POINTS = 2000
const STEP_COST = 100

const PICKS_THE_FIRST = () => 0
const PICKS_THE_LAST = () => 0.99

const at = (entity, { x, y }) => entity.at(x, y)

const theHero = () => at(aHero().withName('Christian').withArmy(ARMY_THAT_WINS), START)
const anotherHero = () => aHero().withId('hero-2').withName('Valeska')
const anEnemyHero = () => anotherHero().ownedBy('blue')

const anEntrance = () => at(aMonolith().withId('entrance').withType('RED_ENTRANCE'), ENTRANCE)
const anExit = () => at(aMonolith().withId('exit').withType('RED_EXIT'), EXIT)
const aSecondExit = () => at(aMonolith().withId('exit-2').withType('RED_EXIT'), SECOND_EXIT)

const twoWay = (id, tile) => at(aMonolith().withId(id).withType('TWO_WAY'), tile)
const aTwoWayPair = () => [twoWay('gate-1', ENTRANCE), twoWay('gate-2', EXIT)]

const aMapWith = (...entities) =>
  aScenario()
    .withSize(50, 24)
    .withEntities(theHero(), ...entities)
    .withDefinitions(gameDefinitions)

function setupApp(scenario, { random = PICKS_THE_FIRST, ...options } = {}) {
  return setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { interactionModalTransitionMs: 0, random },
    ...options
  })
}

async function walkTo({ x, y }) {
  confirmTileClickByDispatch(x, y)
  await waitMs()
}

const expectSelectedHeroAt = ({ x, y }) => expectHeroAt(x, y)

describe('monoliths behavior', () => {
  describe('one way', () => {
    test('stepping onto an entrance puts the hero on the exit of its set', async () => {
      await setupApp(aMapWith(anEntrance(), anExit()))

      await walkTo(ENTRANCE)

      expectSelectedHeroAt(EXIT)
    })

    test("an entrance doesn't lead to another set's exit", async () => {
      const anotherSetsExit = at(aMonolith().withId('blue').withType('BLUE_EXIT'), SECOND_EXIT)
      await setupApp(aMapWith(anEntrance(), anotherSetsExit, anExit()))

      await walkTo(ENTRANCE)

      expectSelectedHeroAt(EXIT)
    })

    test.each([
      { roll: 'lowest', random: PICKS_THE_FIRST, exit: EXIT },
      { roll: 'highest', random: PICKS_THE_LAST, exit: SECOND_EXIT }
    ])('with several exits, the $roll roll decides which one', async ({ random, exit }) => {
      await setupApp(aMapWith(anEntrance(), anExit(), aSecondExit()), { random })

      await walkTo(ENTRANCE)

      expectSelectedHeroAt(exit)
    })

    test('stepping onto an exit shows that it no longer appears to be functioning, and the hero stays', async () => {
      const exitNextToTheHero = at(aMonolith().withId('exit').withType('RED_EXIT'), ENTRANCE)
      await setupApp(aMapWith(exitNextToTheHero, aSecondExit()))

      await walkTo(ENTRANCE)

      expect(readMessage()).toBe(NO_LONGER_WORKS)
      expectSelectedHeroAt(ENTRANCE)
    })
  })

  describe('two way', () => {
    test('stepping onto one puts the hero on the other of its set', async () => {
      await setupApp(aMapWith(...aTwoWayPair()))

      await walkTo(ENTRANCE)

      expectSelectedHeroAt(EXIT)
    })

    test.each([
      { roll: 'lowest', random: PICKS_THE_FIRST, exit: EXIT },
      { roll: 'highest', random: PICKS_THE_LAST, exit: SECOND_EXIT }
    ])('with three in a set, the hero never comes out where they went in, at the $roll roll', async ({
      random,
      exit
    }) => {
      await setupApp(aMapWith(...aTwoWayPair(), twoWay('gate-3', SECOND_EXIT)), { random })

      await walkTo(ENTRANCE)

      expectSelectedHeroAt(exit)
    })

    test('the hero stays on the one they arrive at', async () => {
      await setupApp(aMapWith(...aTwoWayPair()))
      await walkTo(ENTRANCE)

      await waitMs(5000)

      expectSelectedHeroAt(EXIT)
    })

    test('stepping off and on again takes the hero back', async () => {
      await setupApp(aMapWith(...aTwoWayPair()))
      await walkTo(ENTRANCE)
      await walkTo(BELOW_THE_EXIT)

      await walkTo(EXIT)

      expectSelectedHeroAt(ENTRANCE)
    })
  })

  describe('the trip', () => {
    test('it costs only the step onto the monolith', async () => {
      await setupApp(aMapWith(anEntrance(), anExit()))

      await walkTo(ENTRANCE)

      expectSelectedHeroAt(EXIT)
      expectMovementPoints(FULL_MOVEMENT_POINTS - STEP_COST, FULL_MOVEMENT_POINTS)
    })

    test('the land around the exit is revealed', async () => {
      await setupApp(aMapWith(anEntrance(), anExit()).withFogOfWar(true))
      await loadAppStyles()
      expect(isTileExplored(EXIT.x + 3, EXIT.y)).toBe(false)

      await walkTo(ENTRANCE)

      expect(isTileExplored(EXIT.x + 3, EXIT.y)).toBe(true)
    })

    test('the map view moves to the hero', async () => {
      await setupApp(aMapWith(anEntrance(), anExit()), {
        viewportSize: { width: 1000, height: 700 }
      })

      await walkTo(ENTRANCE)

      expect(getMapViewCentreTile()).toEqual({ x: 25, y: 12 })
    })

    test('the hero can walk on the same day', async () => {
      await setupApp(aMapWith(anEntrance(), anExit()))
      await walkTo(ENTRANCE)

      await walkTo(BELOW_THE_EXIT)

      expectSelectedHeroAt(BELOW_THE_EXIT)
    })

    test('after a reload, the hero is still at the exit', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aMapWith(anEntrance(), anExit(), aSecondExit())
      await setupApp(scenario, { eventLog })
      await walkTo(ENTRANCE)

      await setupApp(scenario, { eventLog, random: PICKS_THE_LAST })

      expectSelectedHeroAt(EXIT)
    })
  })

  describe('who stands in the way', () => {
    test("a monster next to the exit doesn't attack the arriving hero", async () => {
      await setupApp(aMapWith(anEntrance(), anExit(), aMonster().at(EXIT.x + 1, EXIT.y)))

      await walkTo(ENTRANCE)

      expectSelectedHeroAt(EXIT)
      expect(queryBattleScreen()).toBeNull()
    })

    test('a monster guarding the entrance is fought first, then the hero travels', async () => {
      const { user } = await setupApp(
        aMapWith(anEntrance(), anExit(), aMonster().at(ENTRANCE.x + 1, ENTRANCE.y - 1))
      )
      await walkTo(ENTRANCE)
      expectSelectedHeroAt(ENTRANCE)

      await winBattle(user)

      expectSelectedHeroAt(EXIT)
    })

    test("an exit with the player's own hero on it is passed over for another", async () => {
      await setupApp(aMapWith(anEntrance(), anExit(), aSecondExit(), at(anotherHero(), EXIT)))

      await walkTo(ENTRANCE)

      expectSelectedHeroAt(SECOND_EXIT)
    })

    test("with the player's own hero on the only exit, the hero stays at the entrance", async () => {
      await setupApp(aMapWith(anEntrance(), anExit(), at(anotherHero(), EXIT)))

      await walkTo(ENTRANCE)

      expectSelectedHeroAt(ENTRANCE)
      expect(queryBattleScreen()).toBeNull()
      expectInteractionModalClosed()
    })

    test('with no exit on the map, the hero stays at the entrance', async () => {
      await setupApp(aMapWith(anEntrance()))

      await walkTo(ENTRANCE)

      expectSelectedHeroAt(ENTRANCE)
      expectInteractionModalClosed()
    })

    test('an enemy hero on the exit starts a battle', async () => {
      await setupApp(aMapWith(anEntrance(), anExit(), at(anEnemyHero(), EXIT)))

      await walkTo(ENTRANCE)

      expect(queryBattleScreen()).toBeTruthy()
    })

    test('after winning that battle, the hero is still at the entrance', async () => {
      const { user } = await setupApp(aMapWith(anEntrance(), anExit(), at(anEnemyHero(), EXIT)))
      await walkTo(ENTRANCE)

      await winBattle(user)

      expect(queryBattleScreen()).toBeNull()
      expectSelectedHeroAt(ENTRANCE)
    })
  })
})
