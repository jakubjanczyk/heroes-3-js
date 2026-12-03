// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { createMemoryEventLog, pressKey } from './app.utils.js'
import {
  castSpellAt,
  clickBattleHero,
  clickBattleHex,
  holdRightButtonOnBattleHero,
  pickSpell,
  queryBattleHeroWindow,
  readBattleHeroMoraleAndLuck,
  readBattleHeroSkills,
  readBattleHeroSpellPoints,
  reloadBattle,
  startBattle
} from './battle.utils.js'
import {
  aCaster,
  aFight,
  aFightWithAHero,
  ENEMY_HEX,
  HERO,
  OWN_HEX,
  stack
} from './battle-lasting-spells.fixtures.js'
import { aHero } from './builders.js'
import {
  clickCreatureWindowButton,
  queryCreatureWindow,
  readCreatureWindowButtons,
  readCreatureWindowStats,
  readCreatureWindowTitle,
  releaseRightButton
} from './creature-window.utils.js'
import { querySpellBook } from './spell-book.utils.js'

const ENEMY_HERO = 'Sir Christian'
const ARMY_OF_ONE_TOWN_MORALE = 'Morale +1'

const aHeroWithSkills = () =>
  aHero()
    .withName(HERO)
    .withPrimarySkills({ attack: 3, defense: 4, power: 2, knowledge: 5 })
    .withSecondarySkills([])
    .withSpellBook(true)
    .withSpells(['MAGIC_ARROW'])
    .withArmy([stack('SWORDSMAN', 10)])

const anEnemyHero = () =>
  aHero()
    .withId('hero-2')
    .withName(ENEMY_HERO)
    .ownedBy('blue')
    .withPrimarySkills({ attack: 1, defense: 2, power: 1, knowledge: 1 })
    .withArmy([stack('PIKEMAN', 5)])

describe('battle clicks behavior', () => {
  describe('clicking an own stack', () => {
    test("opens its creature's window with the battle's numbers", async () => {
      const { user } = await startBattle(aFight())

      await clickBattleHex(user, OWN_HEX.row, OWN_HEX.column)

      expect(readCreatureWindowTitle()).toBe('Swordsman')
      expect(readCreatureWindowStats()).toContain('Health Left 35')
    })

    test('the window has only OK, and stays open after the click', async () => {
      const { user } = await startBattle(aFight())

      await clickBattleHex(user, OWN_HEX.row, OWN_HEX.column)

      expect(readCreatureWindowButtons()).toEqual(['OK'])
    })

    test('OK closes the window', async () => {
      const { user } = await startBattle(aFight())
      await clickBattleHex(user, OWN_HEX.row, OWN_HEX.column)

      await clickCreatureWindowButton(user, 'OK')

      expect(queryCreatureWindow()).toBeNull()
    })

    test('Escape closes the window', async () => {
      const { user } = await startBattle(aFight())
      await clickBattleHex(user, OWN_HEX.row, OWN_HEX.column)

      await pressKey(user, '{Escape}')

      expect(queryCreatureWindow()).toBeNull()
    })

    test('clicking an enemy stack opens no window', async () => {
      const { user } = await startBattle(aFight())

      await clickBattleHex(user, ENEMY_HEX.row, ENEMY_HEX.column)

      expect(queryCreatureWindow()).toBeNull()
    })

    test('while a damage spell is aimed, clicking an own stack opens no window', async () => {
      const { user } = await startBattle(aFight({ hero: aCaster({ spells: ['MAGIC_ARROW'] }) }))
      await pickSpell(user, 'Magic Arrow')

      await clickBattleHex(user, OWN_HEX.row, OWN_HEX.column)

      expect(queryCreatureWindow()).toBeNull()
    })

    test('a reload in the battle shows no window', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aFight()
      const first = await startBattle(scenario, { eventLog })
      await clickBattleHex(first.user, OWN_HEX.row, OWN_HEX.column)

      await reloadBattle(scenario, { eventLog })

      expect(queryCreatureWindow()).toBeNull()
    })
  })

  describe('clicking the own hero', () => {
    test('opens the spell book', async () => {
      const { user } = await startBattle(aFight({ hero: aHeroWithSkills() }))

      await clickBattleHero(user, HERO)

      expect(querySpellBook()).not.toBeNull()
    })

    test('after casting this round, opens nothing', async () => {
      const { user } = await startBattle(aFight({ hero: aHeroWithSkills() }))
      await castSpellAt(user, 'Magic Arrow', ENEMY_HEX)

      await clickBattleHero(user, HERO)

      expect(querySpellBook()).toBeNull()
    })
  })

  describe('holding the right button on a hero', () => {
    test('shows its primary skills', async () => {
      const { user } = await startBattle(aFight({ hero: aHeroWithSkills() }))

      await holdRightButtonOnBattleHero(user, HERO)

      expect(readBattleHeroSkills(HERO)).toEqual(['Att: 3', 'Def: 4', 'Pwr: 2', 'Know: 5'])
    })

    test('shows its morale and luck', async () => {
      const { user } = await startBattle(aFight({ hero: aHeroWithSkills() }))

      await holdRightButtonOnBattleHero(user, HERO)

      expect(readBattleHeroMoraleAndLuck(HERO)).toEqual([ARMY_OF_ONE_TOWN_MORALE, 'Luck 0'])
    })

    test('shows its spell points out of the maximum', async () => {
      const { user } = await startBattle(aFight({ hero: aHeroWithSkills() }))

      await holdRightButtonOnBattleHero(user, HERO)

      expect(readBattleHeroSpellPoints(HERO)).toBe('Spell Points 50/50')
    })

    test('letting go closes it', async () => {
      const { user } = await startBattle(aFight({ hero: aHeroWithSkills() }))
      await holdRightButtonOnBattleHero(user, HERO)

      await releaseRightButton(user)

      expect(queryBattleHeroWindow(HERO)).toBeNull()
    })

    test("on the enemy hero shows the enemy's primary skills", async () => {
      const { user } = await startBattle(
        aFightWithAHero({ hero: aHeroWithSkills(), enemy: anEnemyHero() })
      )

      await holdRightButtonOnBattleHero(user, ENEMY_HERO)

      expect(readBattleHeroSkills(ENEMY_HERO)).toEqual(['Att: 1', 'Def: 2', 'Pwr: 1', 'Know: 1'])
    })
  })
})
