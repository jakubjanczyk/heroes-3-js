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
import { clickEndTurn } from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import { LOWEST_ROLLS, queryBattleScreen } from './battle.utils.js'
import {
  ARMY_THAT_WINS,
  aCreatureDefinition,
  aGarrison,
  aHero,
  aResource,
  aScenario,
  aSpellDefinition
} from './builders.js'
import { queryGarrisonWindow } from './garrison-window.utils.js'

const aCreature = ({ name, aiValue, power = 0, damage = 1, health = 1 }) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withAttack(power)
    .withDefense(power)
    .withDamage({ min: damage, max: damage })
    .withHealth(health)
    .withSpeed(5)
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
    })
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

const stack = (creature, count) => ({ creature, count })

const aBlueHero = (count) =>
  aHero()
    .withId('hero-2')
    .ownedBy('blue')
    .withPrimarySkills({ attack: 0, defense: 0, power: 1, knowledge: 1 })
    .withArmy([stack('KNIGHT', count)])
    .at(15, 0)

const aGarrisonOf = (creature, count) => aGarrison().withCreatures([stack(creature, count)])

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

const readGarrisonFlags = () => readOwnerFlags(getGarrisonEntity())

const BLUE_FLAG = ['Blue player flag']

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

    test("blue's hero leaves alone the player's garrison, however weak", async () => {
      const { user } = await setupApp(
        aRowScenario(aBlueHero(10), aGarrisonOf('WEAKLING', 1).ownedBy('red').at(19, 0))
      )

      await endTurn(user)

      expectHeroAt(15, 0, 'hero-2')
      expect(readGarrisonFlags()).toEqual(['Red player flag'])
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
