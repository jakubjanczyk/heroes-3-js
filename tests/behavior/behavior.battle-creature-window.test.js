// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { waitMs } from './app.utils.js'
import {
  castSpellAt,
  clickBattleButton,
  getBattleStatusBarText,
  holdRightButtonOnBattleHex,
  longPressBattleHex,
  pickSpell,
  playOnToNextRound,
  readActiveStack,
  readBattleStacks,
  rightClickBattleHex,
  shootAt,
  startBattle
} from './battle.utils.js'
import { aCaster, aFight, ENEMY_HEX, OWN_HEX, stack } from './battle-lasting-spells.fixtures.js'
import { aCreatureDefinition } from './builders.js'
import {
  queryCreatureWindow,
  readCreatureWindowCount,
  readCreatureWindowSpells,
  readCreatureWindowStats,
  readCreatureWindowTitle,
  releaseRightButton
} from './creature-window.utils.js'

const MAGIC_ARROW_AT_POWER_2 = 30

const CREATURES = {
  OGRE: aCreatureDefinition()
    .withName('Ogre')
    .withNamePlural('Ogres')
    .withHealth(MAGIC_ARROW_AT_POWER_2 + 20)
    .build(),
  BINDER: aCreatureDefinition()
    .withName('Binder')
    .withNamePlural('Binders')
    .withSpeed(20)
    .withHealth(100)
    .withBinds(true)
    .build()
}

const aMagicArrowCaster = () => aCaster({ spells: ['MAGIC_ARROW'] })

const statOf = (label) => readCreatureWindowStats().find((stat) => stat.startsWith(label))

function hexOf(stackText) {
  const { row, column } = readBattleStacks().find(({ stack }) => stack === stackText)
  return { row, column }
}

describe('battle creature window behavior', () => {
  describe('opening it', () => {
    test("holding the right button on an enemy stack shows its creature's name and the stack's count", async () => {
      const { user } = await startBattle(aFight())

      await holdRightButtonOnBattleHex(user, ENEMY_HEX.row, ENEMY_HEX.column)

      expect(readCreatureWindowTitle()).toBe('Pikeman')
      expect(readCreatureWindowCount()).toBe('50')
    })

    test('a monster stack shows its own stats, with the top creature at full health and no shots', async () => {
      const { user } = await startBattle(aFight())

      await holdRightButtonOnBattleHex(user, ENEMY_HEX.row, ENEMY_HEX.column)

      expect(readCreatureWindowStats()).toEqual([
        'Attack 4',
        'Defense 5',
        'Shots',
        'Damage 1 - 3',
        'Health 10',
        'Health Left 10',
        'Speed 4'
      ])
    })

    test('releasing the right button closes the window', async () => {
      const { user } = await startBattle(aFight())
      await holdRightButtonOnBattleHex(user, ENEMY_HEX.row, ENEMY_HEX.column)

      await releaseRightButton(user)

      expect(queryCreatureWindow()).toBeNull()
    })

    test('the back half of a double-wide stack opens its window', async () => {
      const { user } = await startBattle(aFight({ hero: aCaster({ army: [stack('GRIFFIN', 2)] }) }))

      await holdRightButtonOnBattleHex(user, OWN_HEX.row, OWN_HEX.column - 1)

      expect(readCreatureWindowTitle()).toBe('Griffin')
    })

    test('a long press on a stack opens its window', async () => {
      const { user } = await startBattle(aFight())

      await longPressBattleHex(user, ENEMY_HEX.row, ENEMY_HEX.column)

      expect(readCreatureWindowTitle()).toBe('Pikeman')
    })

    test('a long press is never an order: lifting the finger leaves the stack where it is', async () => {
      const { user } = await startBattle(aFight())
      await longPressBattleHex(user, OWN_HEX.row, OWN_HEX.column + 2)

      await user.pointer({ keys: '[/TouchA]' })
      await waitMs(1000)

      expect(hexOf('Swordsmen 10')).toEqual(OWN_HEX)
    })

    test('while a spell is being aimed a right-click cancels it and opens no window', async () => {
      const { user } = await startBattle(aFight())
      await pickSpell(user, 'Haste')

      await rightClickBattleHex(user, ENEMY_HEX.row, ENEMY_HEX.column)

      expect(getBattleStatusBarText()).toBe('Spell cancelled')
      expect(queryCreatureWindow()).toBeNull()
    })
  })

  describe('what the battle changes', () => {
    test("the hero's own stack shows Attack and Defense with the hero's", async () => {
      const { user } = await startBattle(aFight())

      await holdRightButtonOnBattleHex(user, OWN_HEX.row, OWN_HEX.column)

      expect(statOf('Attack')).toBe('Attack 10 (12)')
      expect(statOf('Defense')).toBe('Defense 12 (14)')
    })

    test('a stack that lost creatures shows the number left', async () => {
      const { user } = await startBattle(aFight({ hero: aMagicArrowCaster() }))
      await castSpellAt(user, 'Magic Arrow', ENEMY_HEX)

      await holdRightButtonOnBattleHex(user, ENEMY_HEX.row, ENEMY_HEX.column)

      expect(readCreatureWindowCount()).toBe('47')
    })

    test("a wounded stack shows the top creature's health left", async () => {
      const { user } = await startBattle(
        aFight({ hero: aMagicArrowCaster(), monster: 'OGRE', count: 5, creatures: CREATURES })
      )
      await castSpellAt(user, 'Magic Arrow', ENEMY_HEX)

      await holdRightButtonOnBattleHex(user, ENEMY_HEX.row, ENEMY_HEX.column)

      expect(statOf('Health Left')).toBe('Health Left 20')
    })

    test('a shooter that has shot once shows its shots and the shots left', async () => {
      const { user } = await startBattle(aFight({ hero: aCaster({ army: [stack('ARCHER', 10)] }) }))
      await shootAt(user, ENEMY_HEX.row, ENEMY_HEX.column)
      await waitMs(1000)

      await holdRightButtonOnBattleHex(user, OWN_HEX.row, OWN_HEX.column)

      expect(statOf('Shots')).toBe('Shots 12 (11)')
    })

    test('Haste shows in the Speed', async () => {
      const { user } = await startBattle(aFight())
      await castSpellAt(user, 'Haste', OWN_HEX)

      await holdRightButtonOnBattleHex(user, OWN_HEX.row, OWN_HEX.column)

      expect(statOf('Speed')).toBe('Speed 5 (8)')
    })

    test('Bless shows the highest damage', async () => {
      const { user } = await startBattle(aFight())
      await castSpellAt(user, 'Bless', OWN_HEX)

      await holdRightButtonOnBattleHex(user, OWN_HEX.row, OWN_HEX.column)

      expect(statOf('Damage')).toBe('Damage 9')
    })

    test('a defending stack shows the Defend bonus in its Defense', async () => {
      const { user } = await startBattle(
        aFight({ hero: aCaster({ army: [stack('SWORDSMAN', 10), stack('ARCHER', 10)] }) })
      )
      const swordsmen = hexOf('Swordsmen 10')
      await clickBattleButton(user, 'Defend')
      await waitMs(1000)

      await holdRightButtonOnBattleHex(user, swordsmen.row, swordsmen.column)

      expect(readActiveStack().stack).not.toBe('Swordsmen 10')
      expect(statOf('Defense')).toBe('Defense 12 (16)')
    })
  })

  describe('the spells on the stack', () => {
    test('a stack under no spell lists none', async () => {
      const { user } = await startBattle(aFight())

      await holdRightButtonOnBattleHex(user, OWN_HEX.row, OWN_HEX.column)

      expect(readCreatureWindowSpells()).toEqual([])
    })

    test('a hasted stack lists Haste with the rounds it has left', async () => {
      const { user } = await startBattle(aFight())
      await castSpellAt(user, 'Haste', OWN_HEX)

      await holdRightButtonOnBattleHex(user, OWN_HEX.row, OWN_HEX.column)

      expect(readCreatureWindowSpells()).toEqual(['Haste 2'])
    })

    test('a round later Haste has one round left', async () => {
      const { user } = await startBattle(aFight())
      await castSpellAt(user, 'Haste', OWN_HEX)
      await playOnToNextRound(user)

      await holdRightButtonOnBattleHex(user, OWN_HEX.row, OWN_HEX.column)

      expect(readCreatureWindowSpells()).toEqual(['Haste 1'])
    })

    test('Disrupting Ray, which lasts the whole battle, shows no rounds', async () => {
      const { user } = await startBattle(aFight())
      await castSpellAt(user, 'Disrupting Ray', ENEMY_HEX)

      await holdRightButtonOnBattleHex(user, ENEMY_HEX.row, ENEMY_HEX.column)

      expect(readCreatureWindowSpells()).toEqual(['Disrupting Ray'])
    })

    test('a stack bound by roots lists no spell', async () => {
      const { user } = await startBattle(
        aFight({ monster: 'BINDER', count: 5, creatures: CREATURES })
      )
      await waitMs(1000)

      await holdRightButtonOnBattleHex(user, OWN_HEX.row, OWN_HEX.column)

      expect(readCreatureWindowSpells()).toEqual([])
    })
  })
})
