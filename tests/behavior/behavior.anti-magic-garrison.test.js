// @vitest-environment jsdom
import { screen } from '@testing-library/dom'
import { describe, expect, test } from 'vitest'

import { createMemoryEventLog, getCursorOver, readGameData, waitMs } from './app.utils.js'
import {
  attackBattleHexFrom,
  clickBattleButton,
  getBattleButton,
  getBattleHex,
  hoverBattleHex,
  readActiveStack,
  readBattleQuestion,
  readBattleStacks,
  readCombatMessages,
  reloadBattle,
  startBattle
} from './battle.utils.js'
import { aCreatureDefinition, aGarrison, aHero, aScenario, aSpellDefinition } from './builders.js'
import { querySpellBook } from './spell-book.utils.js'

const SUPPRESSES_MAGIC = 'This garrison has a powerful enchantment that suppresses all other magic.'

const SPELLS = {
  MAGIC_ARROW: aSpellDefinition()
    .withName('Magic Arrow')
    .withSchools(['AIR'])
    .withCosts([5, 5, 5, 5])
    .withDamage({ base: [10, 10, 10, 10], perPower: 0 })
    .build(),
  HASTE: aSpellDefinition()
    .withName('Haste')
    .withSchools(['AIR'])
    .withCosts([6, 5, 5, 5])
    .withLasting({ target: 'own', allAtExpert: true, effects: { speed: [3, 3, 5, 5] } })
    .build(),
  DISEASE: aSpellDefinition()
    .withName('Disease')
    .withLevel(2)
    .withSpecial(true)
    .withLasting({
      target: 'enemy',
      castMessage: 'The %s suddenly become very ill!',
      castMessageOne: 'The %s suddenly becomes very ill!',
      effects: { attack: [-2, -2, -2, -2], defense: [-2, -2, -2, -2] }
    })
    .build()
}

const ACROSS_THE_FIELD = 20

const aCreature = ({ name, plural = `${name}s`, health = 100, speed, damage = 1 }) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(plural)
    .withHealth(health)
    .withSpeed(speed)
    .withAttack(0)
    .withDefense(0)
    .withDamage({ min: damage, max: damage })

const CREATURES = {
  SWORDSMAN: aCreature({ name: 'Swordsman', plural: 'Swordsmen', speed: 5 })
    .withAiValue(100)
    .build(),
  ARCHER: aCreature({ name: 'Archer', speed: 5 }).withShots(99).withAbilities(['ranged']).build(),
  PIKEMAN: aCreature({ name: 'Pikeman', plural: 'Pikemen', speed: 4, health: 10 })
    .withAiValue(80)
    .build(),
  STATUE: aCreature({ name: 'Statue', speed: 1, health: 10000, damage: 500 }).build(),
  GENIE: aCreature({ name: 'Genie', speed: ACROSS_THE_FIELD, damage: 100 })
    .withAiValue(100)
    .withCasts({ times: 3, skillLevel: 2, power: 6, spells: ['HASTE'] })
    .build(),
  SQUIRE: aCreature({ name: 'Squire', speed: ACROSS_THE_FIELD, health: 4 }).build(),
  LORD: aCreature({ name: 'Lord', speed: 7 })
    .withSummonsDemons({ creature: 'DEMON', healthPerCreature: 50, times: 1 })
    .build(),
  DEMON: aCreature({ name: 'Demon', speed: 5, health: 35 }).build(),
  ZOMBIE: aCreature({ name: 'Zombie', speed: ACROSS_THE_FIELD })
    .withSpellAfterAttack({ spell: 'DISEASE', chance: 20, rounds: 3, skill: 0 })
    .build()
}

const FOOTPRINT = [
  { x: -1, y: 0 },
  { x: 1, y: 0 }
]

const definitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  monsters: CREATURES,
  spells: SPELLS,
  garrisons: {
    PLAIN: { name: 'Garrison', footprint: FOOTPRINT },
    ANTI_MAGIC: { name: 'Anti-magic Garrison', footprint: FOOTPRINT, blocksMagic: true }
  }
}

const stack = (creature, count) => ({ creature, count })

const aGarrisonFight = ({
  garrison = 'ANTI_MAGIC',
  creatures = [stack('STATUE', 1)],
  army = [stack('SWORDSMAN', 10)],
  spellBook = true
} = {}) =>
  aScenario()
    .withSize(3, 3)
    .withEntities(
      aHero()
        .withName('Lord Haart')
        .withPrimarySkills({ attack: 0, defense: 0, power: 1, knowledge: 1 })
        .withSpellBook(spellBook)
        .withSpells(spellBook ? ['MAGIC_ARROW'] : [])
        .withArmy(army)
        .at(1, 2),
      aGarrison().withType(garrison).withCreatures(creatures).at(1, 1)
    )
    .withDefinitions(definitions)

const fight = (scenario, options) => startBattle(scenario, { battleStepDelayMs: 0, ...options })

const hexOf = (name) => {
  const { row, column } = readBattleStacks().find(({ stack: shown }) => shown.startsWith(name))
  return { row, column }
}

async function readCursorOver(user, name) {
  const { row, column } = hexOf(name)
  await hoverBattleHex(user, row, column)
  return getCursorOver(getBattleHex(row, column))
}

async function attack(user, name) {
  const { row, column } = hexOf(name)
  await attackBattleHexFrom(user, row, column, 'left')
  await waitMs(1000)
}

function readCastSpellMessage() {
  const message = screen.queryByRole('dialog', { name: 'Cast spell' })
  return message && readBattleQuestion(message)
}

describe('Anti-Magic Garrison behavior', () => {
  describe('the hero', () => {
    test('clicking Cast spell says the garrison suppresses all other magic, and the spell book stays closed', async () => {
      const { user } = await fight(aGarrisonFight())

      await clickBattleButton(user, 'Cast spell')

      expect(querySpellBook()).toBeNull()
      expect(readCastSpellMessage()).toBe(SUPPRESSES_MAGIC)
    })

    test('Cast spell is disabled for a hero without a spell book', async () => {
      await fight(aGarrisonFight({ spellBook: false }))

      expect(getBattleButton('Cast spell').disabled).toBe(true)
    })

    test("a hero who knows Magic Arrow doesn't cast it under Auto combat", async () => {
      const { user } = await fight(
        aGarrisonFight({ army: [stack('ARCHER', 10)], creatures: [stack('PIKEMAN', 10)] }),
        { battleStepDelayMs: 30 }
      )

      await clickBattleButton(user, 'Auto combat')

      expect(readCombatMessages()[0]).toMatch(/^The Archers do \d+ damage\./)
    })

    test("a hero can still open the spell book in a plain garrison's battle", async () => {
      const { user } = await fight(aGarrisonFight({ garrison: 'PLAIN' }))

      await clickBattleButton(user, 'Cast spell')

      expect(querySpellBook()).not.toBeNull()
    })
  })

  describe('creatures', () => {
    test("the player's Master Genies can't cast on another of the hero's stacks", async () => {
      const army = [stack('GENIE', 2), stack('SWORDSMAN', 10)]
      const { user } = await fight(aGarrisonFight({ army }), { withStyles: true })

      const cursor = await readCursorOver(user, 'Swordsmen')

      expect(readActiveStack().stack).toBe('Genies 2')
      expect(cursor).toBe('battle-query')
    })

    test("the player's Pit Lords can't summon Demons from a dead stack", async () => {
      const army = [stack('SQUIRE', 28), stack('LORD', 2)]
      const { user } = await fight(aGarrisonFight({ army }), { withStyles: true })
      await attack(user, 'Statue')

      const cursor = await readCursorOver(user, 'Dead Squires')

      expect(readActiveStack().stack).toBe('Lords 2')
      expect(cursor).toBe('battle-blocked')
    })

    test("the garrison's own Master Genies attack instead of casting", async () => {
      await fight(aGarrisonFight({ creatures: [stack('GENIE', 2), stack('STATUE', 1)] }))
      await waitMs(1000)

      expect(readCombatMessages()[0]).toMatch(/^The Genies do \d+ damage\./)
    })

    test('Zombies still spread disease with a hit', async () => {
      const { user } = await fight(aGarrisonFight({ army: [stack('ZOMBIE', 5)] }), {
        appConfig: { abilityRandom: () => 0, resistanceRandom: () => 0.99 }
      })

      await attack(user, 'Statue')

      expect(readCombatMessages()).toContain('The Statue suddenly becomes very ill!')
    })
  })

  describe('after a reload', () => {
    test("the hero still can't cast in the battle under way", async () => {
      const eventLog = createMemoryEventLog()
      await fight(aGarrisonFight(), { eventLog })

      const { user } = await reloadBattle(aGarrisonFight(), { eventLog })
      await clickBattleButton(user, 'Cast spell')

      expect(readCastSpellMessage()).toBe(SUPPRESSES_MAGIC)
    })
  })
})
