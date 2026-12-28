// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { confirmTileClickByDispatch } from './adventure-map.utils.js'
import { clickEndTurn } from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  getCursorOver,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { loadAppStyles } from './app-styles.js'
import {
  clickBattleButton,
  clickBattleHex,
  countCatapultStones,
  getBattleHex,
  getBattleStatusBarText,
  hoverBattleHex,
  LOWEST_ROLLS,
  readActiveStack,
  readBattleWalls,
  readCombatMessages
} from './battle.utils.js'
import { aCreatureDefinition, aHero, aScenario, aTown } from './builders.js'

const aSturdyCreature = (name) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withAttack(0)
    .withDefense(50)
    .withDamage({ min: 1, max: 1 })
    .withHealth(1000)
    .withAiValue(1)

const aThrower = (name, level) =>
  aSturdyCreature(name)
    .withSpeed(20)
    .withShots(10)
    .withAbilities(['ranged'])
    .withBattersWalls(level)
    .build()

const THROWER = aThrower('Thrower', 'BASIC')
const HURLER = aThrower('Hurler', 'ADVANCED')
const ARCHER = aSturdyCreature('Archer')
  .withSpeed(1)
  .withShots(99)
  .withAbilities(['ranged'])
  .build()
const BRUTE = aSturdyCreature('Brute').withSpeed(1).withAiValue(1000).build()

const definitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  resources: readGameData('resources.json'),
  monsters: { ...readGameData('monsters.json'), THROWER, HURLER, ARCHER, BRUTE },
  spells: readGameData('spells.json'),
  heroes: readGameData('heroes.json'),
  towns: readGameData('towns.json'),
  buildings: readGameData('buildings.json'),
  tavern: readGameData('tavern.json')
}

const stack = (creature, count = 1) => ({ creature, count })

const UPPER_WALL = { row: 2, column: 12 }
const MID_UPPER_WALL = { row: 5, column: 10 }
const MID_LOWER_WALL = { row: 8, column: 11 }
const OUTER_DRAWBRIDGE = { row: 6, column: 10 }
const ARCHERS_HEX = { row: 6, column: 15 }

const HITS = 0
const MISSES_AT_BASIC = 0.61
const AT_THE_FIRST = 0
const ONE_POINT = 0
const TWO_POINTS = 0.5
const HARMLESS_CATAPULT_SHOT = [AT_THE_FIRST, HITS, 0]

function wallRolls(...values) {
  const rolls = [...values]
  return () => rolls.shift() ?? 0
}

const wallAt = (hex) =>
  readBattleWalls().find(({ row, column }) => row === hex.row && column === hex.column)?.wall

const throwMessages = (name) =>
  readCombatMessages().filter((message) => message.startsWith(`The ${name}`))

const TOWN_ENTRANCE = { x: 4, y: 3 }

const anAttacker = (army) =>
  aHero()
    .withName('Lord Haart')
    .withSecondarySkills([{ skill: 'BALLISTICS', level: 'BASIC' }])
    .withArmy(army)
    .at(4, 5)

const anAttackScenario = ({ army = [stack('THROWER', 5)], buildings = ['FORT'] } = {}) =>
  aScenario()
    .withSize(9, 7)
    .withEntities(
      anAttacker(army),
      aTown()
        .named('Kirkwall')
        .ownedBy('blue')
        .withBuildings(buildings)
        .withGarrison([stack('ARCHER')])
        .at(TOWN_ENTRANCE.x, TOWN_ENTRANCE.y)
    )
    .withDefinitions(definitions)

const setupApp = (scenario, { rolls = [], stepDelayMs = 0, eventLog } = {}) =>
  setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: {
      random: LOWEST_ROLLS,
      catapultRandom: wallRolls(...rolls),
      battleStepDelayMs: stepDelayMs,
      interactionModalTransitionMs: 0
    },
    ...(eventLog ? { eventLog } : {})
  })

// The hero's catapult passes its turn, so the throwers' turn comes next.
async function attackTown(scenario = anAttackScenario(), options) {
  const app = await setupApp(scenario, options)
  confirmTileClickByDispatch(TOWN_ENTRANCE.x, TOWN_ENTRANCE.y)
  await waitMs()
  await clickBattleButton(app.user, 'Defend')
  await waitMs()
  return app
}

async function throwAt(user, hex) {
  await clickBattleHex(user, hex.row, hex.column)
  await waitMs(1000)
}

describe('Cyclopes battering the walls behavior', () => {
  describe('the cursor and the status bar', () => {
    test('over a standing wall segment the cursor is the catapult', async () => {
      const { user } = await attackTown()
      await loadAppStyles()

      await hoverBattleHex(user, UPPER_WALL.row, UPPER_WALL.column)

      expect(getCursorOver(getBattleHex(UPPER_WALL.row, UPPER_WALL.column))).toBe('battle-catapult')
    })

    test('over a standing wall segment the status bar offers the throw', async () => {
      const { user } = await attackTown()

      await hoverBattleHex(user, UPPER_WALL.row, UPPER_WALL.column)

      expect(getBattleStatusBarText()).toBe('Throw a boulder at the Upper Wall')
    })

    test('over the drawbridge there is no throw', async () => {
      const { user } = await attackTown()

      await hoverBattleHex(user, OUTER_DRAWBRIDGE.row, OUTER_DRAWBRIDGE.column)

      expect(getBattleStatusBarText()).not.toContain('Throw a boulder')
    })

    test('over an enemy stack the usual shot is offered', async () => {
      const { user } = await attackTown()
      await loadAppStyles()

      await hoverBattleHex(user, ARCHERS_HEX.row, ARCHERS_HEX.column)

      expect(getCursorOver(getBattleHex(ARCHERS_HEX.row, ARCHERS_HEX.column))).toMatch(
        /^battle-shoot/
      )
      expect(getBattleStatusBarText()).toMatch(/^Shoot Archer/)
    })

    test('with every segment destroyed the walls show no catapult cursor', async () => {
      const { user } = await attackTown(anAttackScenario(), { rolls: [HITS, TWO_POINTS] })
      await throwAt(user, UPPER_WALL)
      await clickBattleButton(user, 'Defend')
      await waitMs(1000)
      await clickBattleButton(user, 'Defend')
      await waitMs()
      await loadAppStyles()

      await hoverBattleHex(user, UPPER_WALL.row, UPPER_WALL.column)

      expect(getCursorOver(getBattleHex(UPPER_WALL.row, UPPER_WALL.column))).not.toBe(
        'battle-catapult'
      )
    })
  })

  describe('a throw at Basic', () => {
    test('a hit damages the segment clicked and the log names it', async () => {
      const { user } = await attackTown(anAttackScenario(), { rolls: [HITS, ONE_POINT] })

      await throwAt(user, UPPER_WALL)

      expect(throwMessages('Throwers')).toEqual(['The Throwers hit the Upper Wall.'])
      expect(wallAt(UPPER_WALL)).toBe('Damaged wall')
    })

    test('a damage roll of half or more brings the segment down', async () => {
      const { user } = await attackTown(anAttackScenario(), { rolls: [HITS, TWO_POINTS] })

      await throwAt(user, UPPER_WALL)

      expect(throwMessages('Throwers')).toEqual(['The Throwers destroy the Upper Wall.'])
      expect(wallAt(UPPER_WALL)).toBe('Destroyed wall')
    })

    test('a roll past the 60% chance lands on the nearest standing segment', async () => {
      const { user } = await attackTown(anAttackScenario(), {
        rolls: [MISSES_AT_BASIC, AT_THE_FIRST, ONE_POINT]
      })

      await throwAt(user, UPPER_WALL)

      expect(throwMessages('Throwers')).toEqual(['The Throwers hit the Mid-Upper Wall.'])
      expect(wallAt(MID_UPPER_WALL)).toBe('Damaged wall')
    })

    test('one creature is named alone', async () => {
      const { user } = await attackTown(anAttackScenario({ army: [stack('THROWER', 1)] }), {
        rolls: [HITS, ONE_POINT]
      })

      await throwAt(user, MID_LOWER_WALL)

      expect(throwMessages('Thrower')).toEqual(['The Thrower hits the Mid-Lower Wall.'])
    })

    test('a boulder flies to the wall', async () => {
      const { user } = await attackTown(anAttackScenario(), {
        rolls: [HITS, ONE_POINT],
        stepDelayMs: 100
      })

      await clickBattleHex(user, UPPER_WALL.row, UPPER_WALL.column)
      await waitMs(100)

      expect(countCatapultStones()).toBe(1)
    })

    test("the throw ends the stack's turn", async () => {
      const { user } = await attackTown(
        anAttackScenario({ army: [stack('THROWER', 5), stack('BRUTE')] }),
        {
          rolls: [HITS, ONE_POINT]
        }
      )

      await throwAt(user, UPPER_WALL)

      expect(readActiveStack().stack).not.toBe('Throwers 5')
    })

    test('the throw uses up no shot', async () => {
      const { user } = await attackTown(anAttackScenario(), { rolls: [HITS, ONE_POINT] })

      await throwAt(user, UPPER_WALL)
      await clickBattleButton(user, 'Defend')
      await waitMs()
      await hoverBattleHex(user, ARCHERS_HEX.row, ARCHERS_HEX.column)

      expect(getBattleStatusBarText()).toContain('10 shots left')
    })
  })

  describe('throws at Advanced', () => {
    test('one click throws two boulders at the segment clicked', async () => {
      const { user } = await attackTown(anAttackScenario({ army: [stack('HURLER', 5)] }), {
        rolls: [HITS, ONE_POINT, HITS, ONE_POINT]
      })

      await throwAt(user, UPPER_WALL)

      expect(throwMessages('Hurlers')).toEqual([
        'The Hurlers hit the Upper Wall.',
        'The Hurlers destroy the Upper Wall.'
      ])
    })

    test('once the first brings the segment down the second goes at the nearest standing part', async () => {
      const { user } = await attackTown(anAttackScenario({ army: [stack('HURLER', 5)] }), {
        rolls: [HITS, TWO_POINTS, AT_THE_FIRST, HITS, ONE_POINT]
      })

      await throwAt(user, UPPER_WALL)

      expect(throwMessages('Hurlers')).toEqual([
        'The Hurlers destroy the Upper Wall.',
        'The Hurlers hit the Mid-Upper Wall.'
      ])
    })
  })

  describe('outside a siege or on the other side', () => {
    test('the defenders of a town have no throw at their own walls', async () => {
      const app = await setupApp(aDefenceScenario(), { rolls: HARMLESS_CATAPULT_SHOT })
      await clickEndTurn(app.user)
      await waitMs(2000)
      await loadAppStyles()

      await hoverBattleHex(app.user, UPPER_WALL.row, UPPER_WALL.column)

      expect(readActiveStack().stack).toBe('Throwers 5')
      expect(getCursorOver(getBattleHex(UPPER_WALL.row, UPPER_WALL.column))).not.toBe(
        'battle-catapult'
      )
    })
  })

  describe('reloading', () => {
    test('after a reload the wall is still damaged and the turn has passed', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = () => anAttackScenario({ army: [stack('THROWER', 5), stack('BRUTE')] })
      const { user } = await attackTown(scenario(), { rolls: [HITS, ONE_POINT], eventLog })
      await throwAt(user, UPPER_WALL)
      const activeBefore = readActiveStack().stack

      await setupApp(scenario(), { eventLog })
      await waitMs(1000)

      expect(wallAt(UPPER_WALL)).toBe('Damaged wall')
      expect(readActiveStack().stack).toBe(activeBefore)
    })
  })
})

const PLAYERS_GATE = { x: 20, y: 2 }

function aDefenceScenario() {
  return aScenario()
    .withSize(30, 6)
    .withRockAround(2, 5)
    .withEntities(
      aHero()
        .withId('hero-5')
        .withArmy([stack('BRUTE', 50)])
        .at(2, 5),
      aTown()
        .withId('town-1')
        .named('Whitemoon')
        .ownedByPlayer()
        .withBuildings(['FORT'])
        .at(PLAYERS_GATE.x, PLAYERS_GATE.y),
      aHero()
        .withName('Lord Haart')
        .withArmy([stack('THROWER', 5)])
        .at(PLAYERS_GATE.x, PLAYERS_GATE.y),
      aHero()
        .withId('hero-2')
        .withName('Valeska')
        .ownedBy('blue')
        .withArmy([stack('BRUTE')])
        .at(20, 5)
    )
    .withDefinitions(definitions)
}
