// @vitest-environment jsdom
import { screen } from '@testing-library/dom'
import { describe, expect, test } from 'vitest'

import {
  expectHeroAt,
  expectResourceNotPresent,
  expectResourcePresent,
  getGarrisonEntity,
  getHeroEntity,
  readOwnerFlags
} from './adventure-map.utils.js'
import { clickEndTurn, readArmySlots, readTurnBox } from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import {
  clickBattleButton,
  closeResultsAndWait,
  getBattleButton,
  LOWEST_ROLLS,
  moveActiveStackTo,
  queryBattleScreen,
  readBattleCasualties,
  readBattleHeroes,
  readBattleResultsMessage,
  readBattleStackNames,
  readBattleStacks,
  waitForBattleResults
} from './battle.utils.js'
import {
  ARMY_THAT_WINS,
  aCreatureDefinition,
  aGarrison,
  aHero,
  aResource,
  aScenario,
  aSpellDefinition
} from './builders.js'
import { queryGarrisonWindow, readGarrisonPopup } from './garrison-window.utils.js'

const aCreature = ({ name, aiValue, power = 0, damage = 1, health = 1, speed = 5 }) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withAttack(power)
    .withDefense(power)
    .withDamage({ min: damage, max: damage })
    .withHealth(health)
    .withSpeed(speed)
    .withAiValue(aiValue)
    .build()

const definitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  resources: { GOLD_PILE: { name: 'Gold', amount: 100, price: 1 } },
  monsters: {
    KNIGHT: aCreature({ name: 'Knight', aiValue: 100, power: 20, damage: 50, health: 100 }),
    WEAKLING: aCreature({ name: 'Weakling', aiValue: 100 }),
    PUNCHBAG: aCreature({ name: 'Punchbag', aiValue: 1, health: 1000 }),
    PAPER_TIGER: aCreature({
      name: 'Paper Tiger',
      aiValue: 1,
      power: 50,
      damage: 1000,
      health: 1000
    }),
    GLASS_TIGER: aCreature({
      name: 'Glass Tiger',
      aiValue: 1,
      power: 50,
      damage: 1000,
      health: 100
    }),
    STINGER: aCreature({ name: 'Stinger', aiValue: 100, damage: 50, speed: 20 })
  },
  spells: {
    MAGIC_ARROW: aSpellDefinition()
      .withName('Magic Arrow')
      .withSchools(['AIR'])
      .withCosts([5, 5, 5, 5])
      .withDamage({ base: [10, 10, 10, 10], perPower: 0 })
      .build()
  },
  garrisons: {
    GARRISON: { name: 'Garrison' },
    ANTI_MAGIC: { name: 'Anti-magic Garrison', blocksMagic: true }
  }
}

const COMPUTER_TURN_MS = 2000

const HERO = 'Lord Haart'
const BLUE_HERO = 'Valeska'

const GARRISON_TILE = { x: 19, y: 0 }

const stack = (creature, count) => ({ creature, count })

const aBlueHero = (count) =>
  aHero()
    .withId('hero-2')
    .withName(BLUE_HERO)
    .ownedBy('blue')
    .withPrimarySkills({ attack: 0, defense: 0, power: 1, knowledge: 1 })
    .withArmy([stack('KNIGHT', count)])
    .at(15, 0)

const aGarrisonOf = (creature, count) => aGarrison().withCreatures([stack(creature, count)])

const aRedGarrisonOf = (creature, count) =>
  aGarrisonOf(creature, count).ownedBy('red').at(GARRISON_TILE.x, GARRISON_TILE.y)

const aPile = (x) => aResource().withId('pile').at(x, 0)

const aRowScenario = (...entities) =>
  aScenario()
    .withSize(30)
    .withRockAround(0, 0)
    .withEntities(aHero().withArmy(ARMY_THAT_WINS).at(0, 0), ...entities)
    .withDefinitions({
      ...definitions,
      monsters: { ...readGameData('monsters.json'), ...definitions.monsters }
    })

const setupApp = (scenario, options = {}) =>
  setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    appConfig: { random: LOWEST_ROLLS },
    ...options
  })

async function endTurn(user) {
  await clickEndTurn(user)
  await waitMs(COMPUTER_TURN_MS)
}

async function startBlueTurn(scenario, options) {
  const app = await setupApp(scenario, options)
  await endTurn(app.user)
  return app
}

async function playWithAutoCombat(user) {
  await clickBattleButton(user, 'Auto combat')
  await waitForBattleResults()
}

const aGarrisonThatWins = () => aRowScenario(aBlueHero(10), aRedGarrisonOf('PAPER_TIGER', 1))

const aGarrisonThatLoses = (...others) =>
  aRowScenario(aBlueHero(10), aRedGarrisonOf('WEAKLING', 1), ...others)

const readGarrisonFlags = () => readOwnerFlags(getGarrisonEntity())

const BLUE_FLAG = ['Blue player flag']
const RED_FLAG = ['Red player flag']

describe('computer heroes attacking garrisons behavior', () => {
  describe('choosing a garrison', () => {
    test("blue's hero attacks a neutral garrison it is stronger than, which then flies blue's flag", async () => {
      const { user } = await setupApp(
        aRowScenario(aBlueHero(10), aGarrisonOf('WEAKLING', 5).at(19, 0))
      )

      await endTurn(user)

      expect(readGarrisonFlags()).toEqual(BLUE_FLAG)
    })

    test("blue's hero attacks tan's garrison it is stronger than, which then flies blue's flag", async () => {
      const { user } = await setupApp(
        aRowScenario(aBlueHero(10), aGarrisonOf('WEAKLING', 5).ownedBy('tan').at(19, 0))
      )

      await endTurn(user)

      expect(readGarrisonFlags()).toEqual(BLUE_FLAG)
    })

    test("blue's hero leaves alone a garrison it isn't stronger than by more than a tenth", async () => {
      const { user } = await setupApp(
        aRowScenario(aBlueHero(11), aGarrisonOf('WEAKLING', 10).at(19, 0))
      )

      await endTurn(user)

      expectHeroAt(15, 0, 'hero-2')
      expect(readGarrisonFlags()).toEqual([])
    })

    test("blue's hero goes to a farther garrison worth more experience than a nearer small pile", async () => {
      const { user } = await setupApp(
        aRowScenario(aBlueHero(10), aPile(4), aGarrisonOf('PUNCHBAG', 1).at(28, 0))
      )

      await endTurn(user)

      expect(readGarrisonFlags()).toEqual(BLUE_FLAG)
      expectResourcePresent('pile')
    })

    test("blue's hero doesn't set out for an empty neutral garrison", async () => {
      const { user } = await setupApp(aRowScenario(aBlueHero(10), aGarrison().at(19, 0)))

      await endTurn(user)

      expectHeroAt(15, 0, 'hero-2')
    })

    test("blue's hero leaves alone an Anti-Magic Garrison it would beat only with its magic", async () => {
      const { user } = await setupApp(
        aRowScenario(
          aBlueHero(11).withSpellBook(true).withSpells(['MAGIC_ARROW']),
          aGarrisonOf('WEAKLING', 10).withType('ANTI_MAGIC').at(19, 0)
        )
      )

      await endTurn(user)

      expectHeroAt(15, 0, 'hero-2')
      expect(readGarrisonFlags()).toEqual([])
    })

    test("blue's hero attacks a plain garrison it beats only with its magic", async () => {
      const { user } = await setupApp(
        aRowScenario(
          aBlueHero(11).withSpellBook(true).withSpells(['MAGIC_ARROW']),
          aGarrisonOf('WEAKLING', 10).at(19, 0)
        )
      )

      await endTurn(user)

      expect(readGarrisonFlags()).toEqual(BLUE_FLAG)
    })

    test("blue's hero attacks the player's garrison it is stronger than, on the battle screen during blue's turn", async () => {
      await startBlueTurn(aGarrisonThatWins())

      expect(readBattleHeroes(HERO, BLUE_HERO)).toEqual([BLUE_HERO])
      expect(readBattleStacks()).toEqual([
        { stack: 'Knights 10', row: 6, column: 1 },
        { stack: 'Paper Tiger 1', row: 6, column: 15 }
      ])
      expect(readTurnBox().name).toBe("Blue player's turn")
    })

    test("the player's hero standing on their garrison is attacked instead of it, without its creatures", async () => {
      await startBlueTurn(
        aRowScenario(
          aBlueHero(10),
          aRedGarrisonOf('PAPER_TIGER', 1),
          aHero()
            .withId('hero-5')
            .withName(HERO)
            .withArmy([stack('WEAKLING', 2)])
            .at(GARRISON_TILE.x, GARRISON_TILE.y)
        )
      )

      expect(readBattleHeroes(HERO, BLUE_HERO)).toEqual([BLUE_HERO, HERO])
      expect(readBattleStackNames()).toEqual(['Knights 10', 'Weaklings 2'])
    })
  })

  describe("the player's garrison defends", () => {
    test("the player moves the garrison's stack", async () => {
      const { user } = await startBlueTurn(aGarrisonThatWins())

      await moveActiveStackTo(user, 6, 11)

      expect(readBattleStacks()).toContainEqual({ stack: 'Paper Tiger 1', row: 6, column: 11 })
    })

    test('Cast spell, Retreat and Surrender are disabled', async () => {
      await startBlueTurn(aGarrisonThatWins())

      expect(getBattleButton('Cast spell').disabled).toBe(true)
      expect(getBattleButton('Retreat').disabled).toBe(true)
      expect(getBattleButton('Surrender').disabled).toBe(true)
    })

    test("winning: blue's hero is gone from the map, and the garrison still flies the player's flag", async () => {
      const { user } = await startBlueTurn(aGarrisonThatWins())
      await playWithAutoCombat(user)

      await closeResultsAndWait(user)

      expect(getHeroEntity('hero-2')).toBeNull()
      expect(readGarrisonFlags()).toEqual(RED_FLAG)
    })

    test('winning: the garrison keeps the creatures that survived', async () => {
      const { user } = await startBlueTurn(
        aRowScenario(
          aBlueHero(10).withArmy([stack('STINGER', 10)]),
          aRedGarrisonOf('GLASS_TIGER', 5)
        )
      )
      await playWithAutoCombat(user)
      expect(readBattleCasualties('Defender')).toEqual(['Glass Tiger 1'])
      await closeResultsAndWait(user)

      const popup = await readGarrisonPopup(user, GARRISON_TILE)

      expect(readArmySlots(popup, 'Garrison')[0]).toBe('Glass Tigers 4')
    })

    test('winning: the results window gives no experience', async () => {
      const { user } = await startBlueTurn(aGarrisonThatWins())

      await playWithAutoCombat(user)

      expect(readBattleResultsMessage()).toEqual(['A glorious victory!'])
    })

    test("losing: the garrison flies blue's flag", async () => {
      const { user } = await startBlueTurn(aGarrisonThatLoses())
      await playWithAutoCombat(user)

      await closeResultsAndWait(user)

      expect(readGarrisonFlags()).toEqual(BLUE_FLAG)
    })

    test('losing: no garrison window opens for the player', async () => {
      const { user } = await startBlueTurn(aGarrisonThatLoses())
      await playWithAutoCombat(user)
      expect(readBattleResultsMessage()).toEqual(['Your forces suffer a bitter defeat.'])

      await closeResultsAndWait(user)

      expect(queryGarrisonWindow()).toBeNull()
    })

    test("losing: once the results window is closed, blue's hero goes through and picks up the pile behind the garrison", async () => {
      const { user } = await startBlueTurn(aGarrisonThatLoses(aPile(22)))
      await playWithAutoCombat(user)

      await closeResultsAndWait(user)

      expectHeroAt(21, 0, 'hero-2')
      expectResourceNotPresent('pile')
    })

    test("after a reload during the battle, the player goes on playing the garrison's stack", async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aGarrisonThatWins()
      await startBlueTurn(scenario, { eventLog })

      const { user } = await setupApp(scenario, { eventLog })
      await waitMs()
      await moveActiveStackTo(user, 6, 11)

      expect(readBattleStacks()).toContainEqual({ stack: 'Paper Tiger 1', row: 6, column: 11 })
    })
  })

  describe('after the battle', () => {
    test("winning: blue's hero goes through and picks up the pile behind the garrison the same day", async () => {
      const { user } = await setupApp(
        aRowScenario(aBlueHero(10), aGarrisonOf('WEAKLING', 5).at(19, 0), aPile(22))
      )

      await endTurn(user)

      expectHeroAt(21, 0, 'hero-2')
      expectResourceNotPresent('pile')
    })

    test('winning: no battle screen, garrison window or other dialog opens for the player', async () => {
      const { user } = await setupApp(
        aRowScenario(aBlueHero(10), aGarrisonOf('WEAKLING', 5).at(19, 0))
      )

      await endTurn(user)

      expect(readGarrisonFlags()).toEqual(BLUE_FLAG)
      expect(queryBattleScreen()).toBeNull()
      expect(queryGarrisonWindow()).toBeNull()
      expect(screen.queryByRole('dialog')).toBeNull()
    })

    test("losing: blue's hero is gone from the map, and the garrison keeps its flag", async () => {
      const { user } = await setupApp(
        aRowScenario(aBlueHero(1), aGarrisonOf('PAPER_TIGER', 1).ownedBy('tan').at(19, 0))
      )

      await endTurn(user)

      expect(getHeroEntity('hero-2')).toBeNull()
      expect(readGarrisonFlags()).toEqual(['Tan player flag'])
    })

    test("after a reload, the garrison blue took still flies blue's flag", async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aRowScenario(aBlueHero(10), aGarrisonOf('WEAKLING', 5).at(19, 0))
      const { user } = await setupApp(scenario, { eventLog })
      await endTurn(user)

      await setupApp(scenario, { eventLog })

      expect(readGarrisonFlags()).toEqual(BLUE_FLAG)
    })
  })
})
