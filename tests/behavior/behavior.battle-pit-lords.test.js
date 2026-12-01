// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { hoverTile } from './adventure-map.utils.js'
import { expectStatusBarText, getHeroInfoBox, readArmySlots } from './adventure-panels.utils.js'
import { createMemoryEventLog, getCursorOver, waitMs } from './app.utils.js'
import {
  castSpellAt,
  clickBattleButton,
  clickBattleHex,
  closeBattleResults,
  getBattleHex,
  getBattleStatusBarText,
  hoverBattleHex,
  readActiveStack,
  readBattleCasualties,
  readBattleStacks,
  readCombatMessages,
  reloadBattle,
  retreat,
  startBattle,
  waitForBattleResults
} from './battle.utils.js'
import { aCaster, aFight, aFightWithAHero, stack } from './battle-lasting-spells.fixtures.js'
import { aCreatureDefinition, aHero } from './builders.js'

const SUMMONS_50_HEALTH_OF_DEMONS = { creature: 'DEMON', healthPerCreature: 50, times: 1 }

const aCreature = ({ name, plural, health, speed, abilities = [] }) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(plural)
    .withHealth(health)
    .withSpeed(speed)
    .withAttack(0)
    .withDefense(0)
    .withDamage({ min: 1, max: 1 })
    .withAbilities(abilities)

const CREATURES = {
  LORD: aCreature({ name: 'Lord', plural: 'Lords', health: 45, speed: 7 })
    .withTier(5)
    .withSummonsDemons(SUMMONS_50_HEALTH_OF_DEMONS)
    .build(),
  FIEND: aCreature({ name: 'Fiend', plural: 'Fiends', health: 45, speed: 7 }).withTier(5).build(),
  DEMON: aCreature({ name: 'Demon', plural: 'Demons', health: 35, speed: 5 }).build(),
  SQUIRE: aCreature({ name: 'Squire', plural: 'Squires', health: 4, speed: 9 }).build(),
  OGRE: aCreature({ name: 'Ogre', plural: 'Ogres', health: 100, speed: 8 }).build(),
  BRUTE: aCreature({ name: 'Brute', plural: 'Brutes', health: 10, speed: 9 }).build(),
  KNIGHT: aCreature({ name: 'Knight', plural: 'Knights', health: 10, speed: 8 }).build(),
  GOLEM: aCreature({
    name: 'Golem',
    plural: 'Golems',
    health: 20,
    speed: 9,
    abilities: ['nonLiving']
  }).build(),
  WOLF: aCreature({
    name: 'Wolf',
    plural: 'Wolves',
    health: 20,
    speed: 9,
    abilities: ['doubleWide']
  }).build(),
  STATUE: aCreature({ name: 'Statue', plural: 'Statues', health: 50, speed: 1 }).build(),
  MARKSMAN: aCreature({ name: 'Marksman', plural: 'Marksmen', health: 1000, speed: 10 })
    .withDamage({ min: 300, max: 300 })
    .withShots(99)
    .withAbilities(['ranged'])
    .build()
}

// Power 10: Fireball does 15 + 10 × 10 = 115 damage. Knowledge 6: 60 spell points, enough for two
// Fireballs (15 each) and a Clone (24).
const SPELLS = ['FIREBALL', 'CLONE', 'MAGIC_ARROW']

const aSummoner = (army) => aCaster({ power: 10, knowledge: 6, army, spells: SPELLS })

const aSummonFight = (army, { statues = 1 } = {}) =>
  aFight({
    hero: aSummoner(army),
    monster: 'STATUE',
    count: statues,
    stacks: statues,
    creatures: CREATURES
  })

const fight = (scenario, options) => startBattle(scenario, { battleStepDelayMs: 0, ...options })

const fightWithStyles = (scenario, options) => fight(scenario, { withStyles: true, ...options })

const findShown = (name) => readBattleStacks().find(({ stack }) => stack.startsWith(name))

const hexOf = (name) => {
  const { row, column } = findShown(name)
  return { row, column }
}

const stackOn = ({ row, column }) =>
  readBattleStacks().find((shown) => shown.row === row && shown.column === column)?.stack

const cursorOver = ({ row, column }) => getCursorOver(getBattleHex(row, column))

async function fireballOn(user, name) {
  await castSpellAt(user, 'Fireball', hexOf(name))
  await waitMs(1000)
}

async function defend(user) {
  await clickBattleButton(user, 'Defend')
  await waitMs(1000)
}

async function hover(user, { row, column }) {
  await hoverBattleHex(user, row, column)
}

async function clickOn(user, { row, column }) {
  await clickBattleHex(user, row, column)
  await waitMs(1000)
}

// The Squires go first: the hero's Fireball kills them on their turn, and it is the Lords' turn.
async function killTheSquires(user) {
  await fireballOn(user, 'Squires')
}

// Each 28 Squires of 4 health: 112 health, all of it under the Fireball's 115.
const SQUIRES_112_HEALTH = stack('SQUIRE', 28)

const riseLines = () => readCombatMessages().filter((line) => /rises? from the dead!$/.test(line))

describe('battle Pit Lords behavior', () => {
  describe('aiming', () => {
    test("given the Squires died when the mouse is over their corpse on the Lords' turn then the cursor is the spell cursor", async () => {
      const { user } = await fightWithStyles(aSummonFight([SQUIRES_112_HEALTH, stack('LORD', 2)]))
      await killTheSquires(user)

      await hover(user, hexOf('Dead Squires'))

      expect(cursorOver(hexOf('Dead Squires'))).toBe('battle-spell')
    })

    test('given the Squires died when the mouse is over their corpse on the Lords\' turn then the status bar says "Summon demons from the Squires"', async () => {
      const { user } = await fight(aSummonFight([SQUIRES_112_HEALTH, stack('LORD', 2)]))
      await killTheSquires(user)

      await hover(user, hexOf('Dead Squires'))

      expect(getBattleStatusBarText()).toBe('Summon demons from the Squires')
    })

    test('given a single Brute of 10 health died then its corpse gives no Demon and the Lords walk there', async () => {
      const { user } = await fightWithStyles(aSummonFight([stack('BRUTE', 1), stack('LORD', 4)]))
      await fireballOn(user, 'Brute')

      await hover(user, hexOf('Dead Brute'))

      expect(cursorOver(hexOf('Dead Brute'))).toBe('battle-walk')
    })

    test('given the non-living Golems died then the Lords walk onto their corpse', async () => {
      const { user } = await fightWithStyles(aSummonFight([stack('GOLEM', 5), stack('LORD', 4)]))
      await fireballOn(user, 'Golems')

      await hover(user, hexOf('Dead Golems'))

      expect(cursorOver(hexOf('Dead Golems'))).toBe('battle-walk')
    })

    test('given the Knights stand on the dead Squires then the Lords cannot summon from them', async () => {
      const { user } = await fightWithStyles(
        aSummonFight([SQUIRES_112_HEALTH, stack('KNIGHT', 1), stack('LORD', 2)])
      )
      const corpse = hexOf('Squires')
      await killTheSquires(user)
      await clickOn(user, corpse)

      await hover(user, corpse)

      expect(cursorOver(corpse)).toBe('battle-query')
    })

    test('given an enemy stack died then the Lords cannot summon from its corpse', async () => {
      const { user } = await fightWithStyles(
        aSummonFight([SQUIRES_112_HEALTH, stack('LORD', 2)], { statues: 2 })
      )
      await fireballOn(user, 'Statue')
      await defend(user)

      await hover(user, hexOf('Dead Statue'))

      expect(cursorOver(hexOf('Dead Statue'))).toBe('battle-blocked')
    })

    test('given Fiends, who cannot summon, when the mouse is over the dead Squires then they walk there', async () => {
      const { user } = await fightWithStyles(aSummonFight([SQUIRES_112_HEALTH, stack('FIEND', 2)]))
      await killTheSquires(user)

      await hover(user, hexOf('Dead Squires'))

      expect(cursorOver(hexOf('Dead Squires'))).toBe('battle-walk')
    })
  })

  describe('summoning', () => {
    test('given 2 Lords summon from 112 health of Squires then 2 Demons rise: 100 health of Demons', async () => {
      const { user } = await fight(aSummonFight([SQUIRES_112_HEALTH, stack('LORD', 2)]))
      const corpse = hexOf('Squires')
      await killTheSquires(user)

      await clickOn(user, corpse)

      expect(stackOn(corpse)).toBe('Demons 2')
    })

    test('given 4 Lords summon from 112 health of Squires then 3 Demons rise: no more than the Squires had', async () => {
      const { user } = await fight(aSummonFight([SQUIRES_112_HEALTH, stack('LORD', 4)]))
      const corpse = hexOf('Squires')
      await killTheSquires(user)

      await clickOn(user, corpse)

      expect(stackOn(corpse)).toBe('Demons 3')
    })

    test('given 4 Lords summon from a single Ogre of 100 health then only 1 Demon rises', async () => {
      const { user } = await fight(aSummonFight([stack('OGRE', 1), stack('LORD', 4)]))
      const corpse = hexOf('Ogre')
      await fireballOn(user, 'Ogre')

      await clickOn(user, corpse)

      expect(stackOn(corpse)).toBe('Demon 1')
    })

    test('given the Lords summon then the corpse is gone', async () => {
      const { user } = await fight(aSummonFight([SQUIRES_112_HEALTH, stack('LORD', 2)]))
      await killTheSquires(user)

      await clickOn(user, hexOf('Dead Squires'))

      expect(findShown('Dead Squires')).toBeUndefined()
    })

    test('given the Wolves died in the middle of the battlefield then the Demons rise on the hex of their back half', async () => {
      const { user } = await fight(aSummonFight([stack('WOLF', 5), stack('LORD', 2)]))
      const start = hexOf('Wolves')
      const front = { row: start.row, column: start.column + 5 }
      await clickOn(user, front)
      await defend(user)
      await waitMs(1000)
      await fireballOn(user, 'Wolves')

      await clickOn(user, front)

      expect(stackOn({ row: front.row, column: front.column - 1 })).toBe('Demons 2')
    })

    test('given 2 Demons rise then the combat log says "2 Demons rise from the dead!"', async () => {
      const { user } = await fight(aSummonFight([SQUIRES_112_HEALTH, stack('LORD', 2)]))
      await killTheSquires(user)

      await clickOn(user, hexOf('Dead Squires'))

      expect(readCombatMessages().at(-1)).toBe('2 Demons rise from the dead!')
    })

    test('given 1 Demon rises then the combat log says "1 Demon rises from the dead!"', async () => {
      const { user } = await fight(aSummonFight([stack('OGRE', 1), stack('LORD', 4)]))
      await fireballOn(user, 'Ogre')

      await clickOn(user, hexOf('Dead Ogre'))

      expect(readCombatMessages().at(-1)).toBe('1 Demon rises from the dead!')
    })

    test('given the Lords summon then their turn is over and the slower Demons act this round', async () => {
      const { user } = await fight(aSummonFight([SQUIRES_112_HEALTH, stack('LORD', 2)]))
      await killTheSquires(user)

      await clickOn(user, hexOf('Dead Squires'))

      expect(readActiveStack().stack).toBe('Demons 2')
    })

    test('given the Lords summoned in the first round when the dead Ogre lies there in the second then they walk onto it', async () => {
      const { user } = await fightWithStyles(
        aSummonFight([SQUIRES_112_HEALTH, stack('OGRE', 1), stack('LORD', 2)])
      )
      await killTheSquires(user)
      await defend(user)
      await clickOn(user, hexOf('Dead Squires'))
      await defend(user)
      await waitMs(1000)
      await fireballOn(user, 'Ogre')

      await hover(user, hexOf('Dead Ogre'))

      expect(cursorOver(hexOf('Dead Ogre'))).toBe('battle-walk')
    })

    test('given the Demons the Lords summoned die then other Lords summon Demons from them', async () => {
      const { user } = await fight(
        aSummonFight([SQUIRES_112_HEALTH, stack('LORD', 2), stack('LORD', 4)])
      )
      const corpse = hexOf('Squires')
      await killTheSquires(user)
      await clickOn(user, corpse)
      await defend(user)
      await defend(user)
      await waitMs(1000)
      await fireballOn(user, 'Demons')
      await defend(user)

      await clickOn(user, corpse)

      expect(riseLines()).toEqual(['2 Demons rise from the dead!', '2 Demons rise from the dead!'])
    })

    test('given the Lords have summoned when the hero clones them then the clone summons from the dead Ogre', async () => {
      const { user } = await fightWithStyles(
        aSummonFight([SQUIRES_112_HEALTH, stack('OGRE', 1), stack('LORD', 2)])
      )
      await killTheSquires(user)
      await defend(user)
      await clickOn(user, hexOf('Dead Squires'))
      await defend(user)
      await waitMs(1000)
      await fireballOn(user, 'Ogre')
      await defend(user)
      await defend(user)
      await waitMs(1000)
      await castSpellAt(user, 'Clone', hexOf('Lords'))
      await waitMs(1000)
      await defend(user)

      await hover(user, hexOf('Dead Ogre'))

      expect(cursorOver(hexOf('Dead Ogre'))).toBe('battle-spell')
    })
  })

  describe('after the battle', () => {
    async function summonThenWin(user) {
      await killTheSquires(user)
      await clickOn(user, hexOf('Dead Squires'))
      await defend(user)
      await waitMs(1000)
      await fireballOn(user, 'Statue')
      await waitForBattleResults()
    }

    test("given the hero won after the Lords summoned then the Demons stand in the Squires' army slot", async () => {
      const { user } = await fight(aSummonFight([SQUIRES_112_HEALTH, stack('LORD', 2)]))
      await summonThenWin(user)

      await closeBattleResults(user)

      expect(readArmySlots(getHeroInfoBox()).slice(0, 2)).toEqual(['Demons 2', 'Lords 2'])
    })

    test('given the hero won after the Lords summoned then the results window still lists the Squires as lost', async () => {
      const { user } = await fight(aSummonFight([SQUIRES_112_HEALTH, stack('LORD', 2)]))

      await summonThenWin(user)

      expect(readBattleCasualties('Attacker')).toEqual(['Squires 28'])
    })

    // Lords of 44 health: Magic Arrow's 10 + 10 × 21 = 220 kills a stack of 5. The other 5 Lords
    // summon 5 Demons from them.
    test("given a monster's Lords summoned Demons when the hero retreats then the monster keeps only its Lords", async () => {
      const lord = { ...CREATURES.LORD, health: 44 }
      const scenario = aFight({
        hero: aCaster({ power: 21, knowledge: 5, army: [stack('MARKSMAN', 1)], spells: SPELLS }),
        monster: 'LORD',
        count: 10,
        stacks: 2,
        creatures: { ...CREATURES, LORD: lord }
      })
      const { user } = await fight(scenario)
      await castSpellAt(user, 'Magic Arrow', hexOf('Lords'))
      await waitMs(1000)
      await defend(user)
      await waitMs(1000)
      await retreat(user)
      await closeBattleResults(user)

      await hoverTile(user, 1, 0)

      expectStatusBarText('Several Lords')
    })
  })

  describe('reload', () => {
    test('given the Lords summoned when the page reloads then the Demons are still there and the Lords cannot summon again', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aSummonFight([SQUIRES_112_HEALTH, stack('OGRE', 1), stack('LORD', 2)])
      const { user } = await fightWithStyles(scenario, { eventLog })
      const corpse = hexOf('Squires')
      await killTheSquires(user)
      await defend(user)
      await clickOn(user, corpse)
      await defend(user)
      await waitMs(1000)
      await fireballOn(user, 'Ogre')

      const reloaded = await reloadBattle(scenario, { eventLog })
      await reloaded.user.hover(getBattleHex(hexOf('Dead Ogre').row, hexOf('Dead Ogre').column))

      expect(stackOn(corpse)).toBe('Demons 2')
      expect(cursorOver(hexOf('Dead Ogre'))).toBe('battle-walk')
    })
  })

  describe("the computer's Lords", () => {
    const anEnemy = (army) =>
      aHero()
        .withId('hero-2')
        .withName('Valeska')
        .ownedBy('blue')
        .withPrimarySkills({ attack: 0, defense: 0, power: 1, knowledge: 1 })
        .withArmy(army)

    const aFightAgainst = (army) =>
      aFightWithAHero({
        hero: aSummoner([stack('MARKSMAN', 1)]),
        enemy: anEnemy(army),
        creatures: CREATURES
      })

    test('given the dead Squires give 3 Demons and the dead Ogre 1 then the enemy Lords summon from the Squires', async () => {
      const { user } = await fight(
        aFightAgainst([SQUIRES_112_HEALTH, stack('OGRE', 1), stack('LORD', 4)])
      )
      await fireballOn(user, 'Squires')
      await clickOn(user, hexOf('Ogre'))
      await waitMs(1000)

      expect(riseLines()).toEqual(['3 Demons rise from the dead!'])
    })

    test('given the only corpse gives no Demon then the enemy Lords do not summon', async () => {
      const { user } = await fight(aFightAgainst([stack('BRUTE', 1), stack('LORD', 2)]))
      await fireballOn(user, 'Brute')
      await defend(user)
      await waitMs(1000)

      expect(riseLines()).toEqual([])
      expect(findShown('Dead Brute')).toBeDefined()
    })
  })
})
