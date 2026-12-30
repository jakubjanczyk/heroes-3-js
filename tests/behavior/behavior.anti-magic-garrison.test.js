// @vitest-environment jsdom
import { screen } from '@testing-library/dom'
import { describe, expect, test } from 'vitest'

import { expectHeroAt } from './adventure-map.utils.js'
import {
  clickEndTurn,
  getHeroInfoBox,
  readMessage,
  readSpellPoints
} from './adventure-panels.utils.js'
import { castSpellFromMap } from './adventure-spells.utils.js'
import {
  createMemoryEventLog,
  getCursorOver,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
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
import {
  aCreatureDefinition,
  aGarrison,
  aHero,
  aMonster,
  aScenario,
  aSpellDefinition,
  aTown
} from './builders.js'
import { querySpellBook } from './spell-book.utils.js'

const SUPPRESSES_MAGIC = 'This garrison has a powerful enchantment that suppresses all other magic.'
const AURA_PREVENTS_SPELLS = 'An aura of anti-magic prevents spellcasting in this garrison.'

const anAdventureSpell = (name) =>
  aSpellDefinition()
    .withName(name)
    .withSchools(['EARTH'])
    .withKind('adventure')
    .withCosts([10, 10, 10, 10])
    .describedAs(`${name} description.`)

const SPELLS = {
  TOWN_PORTAL: anAdventureSpell('Town Portal')
    .withTownPortal({
      choosesTown: [false, false, true, true],
      movementPoints: [300, 300, 300, 200]
    })
    .build(),
  DIMENSION_DOOR: anAdventureSpell('Dimension Door')
    .withDimensionDoor({
      castsPerDay: [1, 2, 3, 4],
      movementPoints: [300, 300, 300, 200],
      range: { x: 9, y: 8 }
    })
    .build(),
  FLY: anAdventureSpell('Fly')
    .withFly({ penalty: [40, 40, 20, 0] })
    .build(),
  VISIONS: anAdventureSpell('Visions')
    .withVisions({
      rangePerPower: [1, 1, 2, 3],
      minimumRange: 3,
      detailsFrom: { MONSTER: 0, HERO: 2, TOWN: 3 }
    })
    .build(),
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
const COMPUTER_TURN_MS = 2000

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
  resources: readGameData('resources.json'),
  buildings: readGameData('buildings.json'),
  towns: { CASTLE: readGameData('towns.json').CASTLE },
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

const TOWN_ENTRANCE = { x: 8, y: 2 }

const aCasterOnTheMap = ({ garrison = 'ANTI_MAGIC', at = { x: 2, y: 4 } } = {}) =>
  aScenario()
    .withSize(14, 6)
    .withEntities(
      aHero()
        .withPrimarySkills({ knowledge: 5 })
        .withSpellBook(true)
        .withSpells(['TOWN_PORTAL', 'DIMENSION_DOOR', 'FLY', 'VISIONS'])
        .at(at.x, at.y),
      aGarrison().withType(garrison).ownedBy('red').at(2, 4),
      aTown().named('Whitemoon').ownedByPlayer().at(TOWN_ENTRANCE.x, TOWN_ENTRANCE.y)
    )
    .withDefinitions(definitions)

async function castOnTheMap(spellName, scenario = aCasterOnTheMap()) {
  const { user } = await setupMovementBehaviorApp({ loadGameOptions: scenario.build() })
  await castSpellFromMap(user, spellName)
}

const aSpellcaster = (id, name, army) =>
  aHero()
    .withId(id)
    .withName(name)
    .withPrimarySkills({ attack: 0, defense: 0, power: 1, knowledge: 1 })
    .withSpellBook(true)
    .withSpells(['MAGIC_ARROW'])
    .withArmy(army)

const aRedHero = (army) => aSpellcaster('hero-1', 'Lord Haart', army)
const aBlueHero = (army) => aSpellcaster('hero-2', 'Valeska', army).ownedBy('blue')

const aFightOnTheTile = ({
  garrison = 'ANTI_MAGIC',
  red = aRedHero([stack('SWORDSMAN', 10)]).at(1, 2),
  enemy = aBlueHero([stack('STATUE', 1)]).at(1, 1)
} = {}) =>
  aScenario()
    .withSize(3, 3)
    .withEntities(red, enemy, aGarrison().withType(garrison).ownedBy('blue').at(1, 1))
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
      await waitMs(100)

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

  describe("a hero standing on the garrison's tile", () => {
    test.each([
      'Town Portal',
      'Dimension Door',
      'Fly',
      'Visions'
    ])('casting %s only says that an aura of anti-magic prevents it', async (spellName) => {
      await castOnTheMap(spellName)

      expect(readMessage()).toBe(AURA_PREVENTS_SPELLS)
      expect(readSpellPoints(getHeroInfoBox())).toBe('50')
    })

    test('a hero beside the garrison can cast Town Portal', async () => {
      await castOnTheMap('Town Portal', aCasterOnTheMap({ at: { x: 2, y: 5 } }))

      expectHeroAt(TOWN_ENTRANCE.x, TOWN_ENTRANCE.y)
    })

    test('a hero standing on a plain garrison can cast Town Portal', async () => {
      await castOnTheMap('Town Portal', aCasterOnTheMap({ garrison: 'PLAIN' }))

      expectHeroAt(TOWN_ENTRANCE.x, TOWN_ENTRANCE.y)
    })
  })

  describe("a hero attacked on the garrison's tile", () => {
    test("the player attacking a blue hero there can't cast", async () => {
      const { user } = await fight(aFightOnTheTile())

      await clickBattleButton(user, 'Cast spell')

      expect(querySpellBook()).toBeNull()
      expect(readCastSpellMessage()).toBe(SUPPRESSES_MAGIC)
    })

    test("the blue hero there doesn't cast Magic Arrow", async () => {
      await fight(
        aFightOnTheTile({
          red: aRedHero([stack('PIKEMAN', 10)]).at(1, 2),
          enemy: aBlueHero([stack('ARCHER', 10)]).at(1, 1)
        })
      )
      await waitMs(1000)

      expect(readCombatMessages()[0]).toMatch(/^The Archers do \d+ damage\./)
    })

    test("the player's hero attacked there by a blue hero can't cast", async () => {
      const scenario = aFightOnTheTile({
        red: aRedHero([stack('SWORDSMAN', 1)]).at(1, 1),
        enemy: aBlueHero([stack('PIKEMAN', 50)]).at(1, 2)
      })
      const { user } = await setupMovementBehaviorApp({ loadGameOptions: scenario.build() })
      await clickEndTurn(user)
      await waitMs(COMPUTER_TURN_MS)

      await clickBattleButton(user, 'Cast spell')

      expect(readCastSpellMessage()).toBe(SUPPRESSES_MAGIC)
    })

    test('a hero attacking a blue hero on a plain garrison can open the spell book', async () => {
      const { user } = await fight(aFightOnTheTile({ garrison: 'PLAIN' }))

      await clickBattleButton(user, 'Cast spell')

      expect(querySpellBook()).not.toBeNull()
    })

    test("a hero on the garrison's tile who attacks a monster beside it can open the spell book", async () => {
      const { user } = await fight(
        aFightOnTheTile({
          red: aRedHero([stack('SWORDSMAN', 10)]).at(1, 1),
          enemy: aMonster().withType('STATUE').at(1, 2)
        })
      )

      await clickBattleButton(user, 'Cast spell')

      expect(querySpellBook()).not.toBeNull()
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

    test("the hero still can't cast in the battle against a blue hero on the garrison's tile", async () => {
      const eventLog = createMemoryEventLog()
      await fight(aFightOnTheTile(), { eventLog })

      const { user } = await reloadBattle(aFightOnTheTile(), { eventLog })
      await clickBattleButton(user, 'Cast spell')

      expect(readCastSpellMessage()).toBe(SUPPRESSES_MAGIC)
    })
  })
})
