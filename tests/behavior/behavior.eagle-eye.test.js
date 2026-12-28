// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  clickEndTurn,
  getInteractionModalOkButton,
  readMessage,
  readMessagePictures
} from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import {
  castSpellAt,
  clickBattleButton,
  LOWEST_ROLLS,
  readBattleStacks,
  reloadBattle,
  startBattle,
  waitForBattleToEnd,
  winBattle
} from './battle.utils.js'
import {
  aCreatureDefinition,
  aHero,
  anArtifactDefinition,
  aScenario,
  aSpellDefinition
} from './builders.js'
import {
  clickSpellBookControl,
  openSpellBookFromMap,
  readSpellBookSpellNames
} from './spell-book.utils.js'

const HERO = 'Lord Haart'
const ENEMY_HERO = 'Valeska'

const aDamageSpell = ({ name, level = 1, cost = 4 }) =>
  aSpellDefinition()
    .withName(name)
    .withLevel(level)
    .withSchools(['AIR'])
    .withCosts([cost, cost, cost, cost])
    .withDamage({ base: [10, 10, 10, 10], perPower: 0 })
    .describedAs(`${name} description.`)

const spells = {
  BOLT: aDamageSpell({ name: 'Bolt' }).build(),
  BIG_BOLT: aDamageSpell({ name: 'Big Bolt', cost: 6 })
    .withDamage({ base: [30, 30, 30, 30], perPower: 0 })
    .build(),
  THIRD_BOLT: aDamageSpell({ name: 'Third Bolt', level: 3 }).build(),
  STORM: aDamageSpell({ name: 'Storm' }).withSpecial(true).build(),
  SPARK: aDamageSpell({ name: 'Spark' }).build()
}

// Slow, so blue's Swordsmen and their hero act first; one blow kills them all.
const GIANT = aCreatureDefinition()
  .withName('Giant')
  .withNamePlural('Giants')
  .withAttack(0)
  .withDefense(0)
  .withDamage({ min: 1000, max: 1000 })
  .withHealth(1000)
  .withSpeed(1)
  .withAiValue(1)
  .build()

// Two blows to kill the Swordsmen, so blue's hero casts in two rounds.
const SLOW_GIANT = aCreatureDefinition()
  .withName('Slow Giant')
  .withNamePlural('Slow Giants')
  .withAttack(0)
  .withDefense(0)
  .withDamage({ min: 200, max: 200 })
  .withHealth(1000)
  .withSpeed(1)
  .withAiValue(1)
  .build()

// A Swordsman lost is worth more than a Giant's health, so blue never gives up a cast.
const STRIKER = aCreatureDefinition()
  .withName('Striker')
  .withNamePlural('Strikers')
  .withAttack(50)
  .withDefense(50)
  .withDamage({ min: 1000, max: 1000 })
  .withHealth(1000)
  .withSpeed(20)
  .withAiValue(1)
  .build()

const aSkillSpecialist = (name, skill) => ({
  name,
  heroClass: 'KNIGHT',
  specialty: { name: skill, description: 'Receives a 5% per level bonus.', secondarySkill: skill }
})

const WATCHER = 'Watcher'
const LEVEL_10_EXPERIENCE = 14700

const definitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: { ...readGameData('heroes.json'), WATCHER: aSkillSpecialist(WATCHER, 'EAGLE_EYE') },
  secondarySkills: readGameData('secondary-skills.json'),
  monsters: { ...readGameData('monsters.json'), GIANT, SLOW_GIANT, STRIKER },
  artifacts: {
    STORM_HELM: anArtifactDefinition()
      .withName('Storm Helm')
      .withSlot('HEAD')
      .withSpells(['STORM'])
      .build(),
    SPARK_RING: anArtifactDefinition()
      .withName('Spark Ring')
      .withSlot('RING')
      .withSpells(['SPARK'])
      .build()
  },
  spells
}

const eagleEye = (level) => ({ skill: 'EAGLE_EYE', level })
const BASIC_EAGLE_EYE = eagleEye('BASIC')
const ADVANCED_EAGLE_EYE = eagleEye('ADVANCED')
const ADVANCED_WISDOM = { skill: 'WISDOM', level: 'ADVANCED' }

const UNDER_BASIC_CHANCE = () => 0.39
const AT_BASIC_CHANCE = () => 0.4
const UNDER_ADVANCED_CHANCE = () => 0.45
const LOWEST_ROLL = () => 0

const aPlayersHero = ({
  skills = [BASIC_EAGLE_EYE],
  known = [],
  spellBook = true,
  army = [{ creature: 'GIANT', count: 1 }]
} = {}) =>
  aHero()
    .withName(HERO)
    .withPrimarySkills({ attack: 0, defense: 0, power: 1, knowledge: 1 })
    .withSecondarySkills(skills)
    .withSpellBook(spellBook)
    .withSpells(known)
    .withArmy(army)

// Knowledge 1: 10 spell points, enough for one Bolt each round.
const aBlueCaster = ({ known = ['BOLT'], knowledge = 1, artifacts = [], army } = {}) =>
  aHero()
    .withId('hero-2')
    .withName(ENEMY_HERO)
    .ownedBy('blue')
    .withPrimarySkills({ attack: 0, defense: 0, power: 1, knowledge })
    .withSpellBook(true)
    .withSpells(known)
    .withArtifacts(artifacts)
    .withArmy(army ?? [{ creature: 'SWORDSMAN', count: 10 }])

const aFight = ({ hero = aPlayersHero(), enemy = aBlueCaster() } = {}) =>
  aScenario().withSize(3).withEntities(hero.at(0, 0), enemy.at(1, 0)).withDefinitions(definitions)

async function fight(scenario, eagleEyeRandom, options = {}) {
  const app = await startBattle(scenario, { appConfig: { eagleEyeRandom }, ...options })
  await waitMs(1000)
  await winBattle(app.user)
  await waitMs()
  return app
}

async function readBookAfterClosingMessage(user) {
  if (readMessage() !== null) {
    await clickOk(user)
  }
  await openSpellBookFromMap(user)
  await clickSpellBookControl(user, 'Combat spells')
  return readSpellBookSpellNames()
}

async function readAllMessages(user) {
  const messages = []
  while (readMessage() !== null) {
    messages.push(readMessage())
    await clickOk(user)
  }
  return messages
}

async function clickOk(user) {
  await user.click(getInteractionModalOkButton())
  await waitMs()
}

describe('Eagle Eye behavior', () => {
  describe('learning a spell the enemy hero cast', () => {
    test('given Basic Eagle Eye and a roll under 40% when the hero beats Valeska, who cast Bolt, then a message says he learns it', async () => {
      await fight(aFight(), UNDER_BASIC_CHANCE)

      expect(readMessage()).toBe(`Through eagle-eyed observation, ${HERO} is able to learn Bolt.`)
    })

    test('the message shows the picture of the spell learned', async () => {
      await fight(aFight(), UNDER_BASIC_CHANCE)

      expect(readMessagePictures()).toEqual(['Bolt'])
    })

    test('the spell learned is in the spell book', async () => {
      const { user } = await fight(aFight(), UNDER_BASIC_CHANCE)

      expect(await readBookAfterClosingMessage(user)).toContain('Bolt')
    })

    test('given a roll of 40% then no message and the spell is not learned', async () => {
      const { user } = await fight(aFight(), AT_BASIC_CHANCE)
      const message = readMessage()

      expect(message).toBeNull()
      expect(await readBookAfterClosingMessage(user)).not.toContain('Bolt')
    })

    test('given Advanced Eagle Eye then a roll of 45% learns the spell', async () => {
      const hero = aPlayersHero({ skills: [ADVANCED_EAGLE_EYE] })
      await fight(aFight({ hero }), UNDER_ADVANCED_CHANCE)

      expect(readMessage()).toBe(`Through eagle-eyed observation, ${HERO} is able to learn Bolt.`)
    })

    test('given Valeska cast Big Bolt and then Bolt when both rolls succeed then one message names them both', async () => {
      const hero = aPlayersHero({
        army: [
          { creature: 'SLOW_GIANT', count: 1 },
          { creature: 'PIKEMAN', count: 10 }
        ]
      })
      const enemy = aBlueCaster({ known: ['BOLT', 'BIG_BOLT'] })
      await fight(aFight({ hero, enemy }), UNDER_BASIC_CHANCE)

      const pictures = readMessagePictures()

      expect(readMessage()).toBe(
        `Through eagle-eyed observation, ${HERO} is able to learn Big Bolt and Bolt.`
      )
      expect(pictures).toEqual(['Big Bolt', 'Bolt'])
    })
  })

  describe('spells not learned', () => {
    test('given Basic Eagle Eye when Valeska cast a level 3 spell then it is not learned, even on the lowest roll', async () => {
      const hero = aPlayersHero({ skills: [BASIC_EAGLE_EYE, ADVANCED_WISDOM] })
      const enemy = aBlueCaster({ known: ['THIRD_BOLT'] })
      await fight(aFight({ hero, enemy }), LOWEST_ROLL)

      expect(readMessage()).toBeNull()
    })

    test('given Advanced Eagle Eye but no Wisdom when Valeska cast a level 3 spell then it is not learned', async () => {
      const hero = aPlayersHero({ skills: [ADVANCED_EAGLE_EYE] })
      const enemy = aBlueCaster({ known: ['THIRD_BOLT'] })
      await fight(aFight({ hero, enemy }), LOWEST_ROLL)

      expect(readMessage()).toBeNull()
    })

    test('given Advanced Eagle Eye and Advanced Wisdom when Valeska cast a level 3 spell then it is learned', async () => {
      const hero = aPlayersHero({ skills: [ADVANCED_EAGLE_EYE, ADVANCED_WISDOM] })
      const enemy = aBlueCaster({ known: ['THIRD_BOLT'] })
      await fight(aFight({ hero, enemy }), LOWEST_ROLL)

      expect(readMessage()).toBe(
        `Through eagle-eyed observation, ${HERO} is able to learn Third Bolt.`
      )
    })

    test('given the hero already knows Bolt then no message', async () => {
      const hero = aPlayersHero({ known: ['BOLT'] })
      await fight(aFight({ hero }), LOWEST_ROLL)

      expect(readMessage()).toBeNull()
    })

    test('given Valeska cast a special spell her helm gives then it is not learned', async () => {
      const enemy = aBlueCaster({ known: [], artifacts: ['STORM_HELM'] })
      const { user } = await fight(aFight({ enemy }), LOWEST_ROLL)

      expect(await readAllMessages(user)).toEqual(['You have captured an enemy artifact!'])
    })

    test('given the hero has no Eagle Eye then nothing is learned', async () => {
      const hero = aPlayersHero({ skills: [] })
      await fight(aFight({ hero }), LOWEST_ROLL)

      expect(readMessage()).toBeNull()
    })

    test('given the hero has no spell book then nothing is learned', async () => {
      const hero = aPlayersHero({ spellBook: false })
      await fight(aFight({ hero }), LOWEST_ROLL)

      expect(readMessage()).toBeNull()
    })

    test('given the hero casts Spark from his ring when he wins then he does not learn Spark', async () => {
      const hero = aPlayersHero({ known: ['BOLT'] }).withArtifacts(['SPARK_RING'])
      const enemy = aBlueCaster({ known: [] })
      const { user } = await startBattle(aFight({ hero, enemy }), {
        appConfig: { eagleEyeRandom: LOWEST_ROLL }
      })
      await waitMs(1000)
      const swordsmen = readBattleStacks().find(({ stack }) => stack.startsWith('Swordsmen'))
      await castSpellAt(user, 'Spark', swordsmen)
      await winBattle(user)
      await waitMs()

      expect(readMessage()).toBeNull()
    })
  })

  describe('losing', () => {
    test('given the hero loses then nothing is learned', async () => {
      const enemy = aBlueCaster({ army: [{ creature: 'STRIKER', count: 1 }] })
      const hero = aPlayersHero({ army: [{ creature: 'PIKEMAN', count: 1 }] })
      const { user } = await startBattle(aFight({ hero, enemy }), {
        appConfig: { eagleEyeRandom: LOWEST_ROLL }
      })
      await clickBattleButton(user, 'Auto combat')
      await waitForBattleToEnd()
      await waitMs()

      expect(readMessage()).toBeNull()
    })
  })

  describe('defending against a computer attack', () => {
    // Blue's hero walks two tiles east and attacks the red hero.
    const aBlueAttack = () =>
      aScenario()
        .withSize(10, 3)
        .withEntities(aPlayersHero().at(5, 1), aBlueCaster().at(2, 1))
        .withDefinitions(definitions)

    test('given blue attacks and loses after casting Bolt then the red hero learns it', async () => {
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: aBlueAttack().build(),
        appConfig: { random: LOWEST_ROLLS, eagleEyeRandom: LOWEST_ROLL }
      })
      await clickEndTurn(user)
      await waitMs(2000)
      await winBattle(user)
      await waitMs()

      expect(readMessage()).toBe(`Through eagle-eyed observation, ${HERO} is able to learn Bolt.`)
    })
  })

  describe('after a reload', () => {
    test('the spell learned is still in the spell book', async () => {
      const eventLog = createMemoryEventLog()
      const { user } = await fight(aFight(), LOWEST_ROLL, { eventLog })
      await clickOk(user)

      const reloaded = await reloadBattle(aFight(), { eventLog })

      expect(await readBookAfterClosingMessage(reloaded.user)).toContain('Bolt')
    })
  })

  describe('a hero who specialises in Eagle Eye', () => {
    test('given an Eagle Eye specialist at level 10 with Basic Eagle Eye when the roll is 55% then they learn the spell', async () => {
      const hero = aPlayersHero().withName(WATCHER).withExperience(LEVEL_10_EXPERIENCE)

      await fight(aFight({ hero }), () => 0.55)

      expect(readMessage()).toBe(
        `Through eagle-eyed observation, ${WATCHER} is able to learn Bolt.`
      )
    })
  })
})
