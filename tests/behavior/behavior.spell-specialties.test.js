// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import {
  createMemoryEventLog,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import {
  castSpellAt,
  clickBattleButton,
  getBattleStatusBarText,
  holdRightButtonOnBattleHex,
  hoverBattleHex,
  pickSpell,
  playOnToNextRound,
  readBattleStacks,
  reloadBattle,
  startBattle
} from './battle.utils.js'
import { aCreatureDefinition, aHero, aMonster, aScenario, aSpellDefinition } from './builders.js'
import { readCreatureWindowStats, releaseRightButton } from './creature-window.utils.js'
import {
  clickSpellBookControl,
  holdRightButtonOnSpell,
  openSpellBookFromMap,
  readSpellPopup
} from './spell-book.utils.js'

const aCreature = (name, namePlural, tier, health = 1) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(namePlural)
    .withTier(tier)
    .withHealth(health)
    .withAttack(0)
    .withDefense(0)
    .build()

const monsters = {
  TINY: aCreature('Tiny', 'Tinies', 1),
  MIDDLING: aCreature('Middling', 'Middlings', 2),
  MIGHTY: aCreature('Mighty', 'Mighties', 5),
  BIG: aCreature('Big', 'Bigs', 1, 500),
  HUGE: aCreature('Huge', 'Huges', 5, 500)
}

const aSpecialtySpell = ({ name, schools, level = 1, costs = [5, 5, 5, 5] }) =>
  aSpellDefinition()
    .withName(name)
    .withLevel(level)
    .withSchools(schools)
    .withCosts(costs)
    .withSpecialty('scaling')
    .describedAs(`${name} description.`)

const spells = {
  ICE_BOLT: aSpecialtySpell({ name: 'Ice Bolt', schools: ['WATER'] })
    .withDamage({ base: [10, 10, 20, 50], perPower: 20 })
    .build(),
  FIREBALL: aSpecialtySpell({ name: 'Fireball', schools: ['FIRE'] })
    .withDamage({ base: [15, 15, 30, 60], perPower: 10 })
    .withArea({ from: 0, to: 1 })
    .build(),
  CHAIN_LIGHTNING: aSpecialtySpell({
    name: 'Chain Lightning',
    schools: ['AIR'],
    level: 4,
    costs: [24, 20, 20, 20]
  })
    .withDamage({ base: [25, 25, 50, 100], perPower: 40 })
    .withChain({ strikes: [4, 4, 5, 5], factor: 0.5 })
    .build(),
  CURE: aSpecialtySpell({ name: 'Cure', schools: ['WATER'] })
    .withHeals({ target: 'own', allAtExpert: true, base: [10, 10, 20, 30], perPower: 5 })
    .build(),
  HYPNOTIZE: aSpecialtySpell({ name: 'Hypnotize', schools: ['AIR'], level: 3 })
    .withMind(true)
    .withLasting({
      target: 'enemy',
      healthLimit: { base: [10, 10, 20, 50], perPower: 25 },
      effects: { hypnotized: [1, 1, 1, 1] }
    })
    .build(),
  PROTECTION_FROM_WATER: aSpellDefinition()
    .withName('Protection from Water')
    .withSchools(['WATER'])
    .withLasting({
      target: 'any',
      allAtExpert: true,
      effects: { waterSpellDamageTakenPercent: [-30, -30, -50, -50] }
    })
    .describedAs('Protection from Water description.')
    .build()
}

const FROST_MAGE = 'Frost Mage'
const FIRE_MAGE = 'Fire Mage'
const STORM_MAGE = 'Storm Mage'
const HEALER = 'Healer'
const MESMER = 'Mesmer'
const NO_SPECIALIST = 'Lord Haart'

const aSpellSpecialist = (name, spell) => ({
  name,
  heroClass: 'WIZARD',
  specialty: { name, description: `${name} casts better.`, spell }
})

const definitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  monsters,
  spells,
  heroes: {
    FROST_MAGE: aSpellSpecialist(FROST_MAGE, 'ICE_BOLT'),
    FIRE_MAGE: aSpellSpecialist(FIRE_MAGE, 'FIREBALL'),
    STORM_MAGE: aSpellSpecialist(STORM_MAGE, 'CHAIN_LIGHTNING'),
    HEALER: aSpellSpecialist(HEALER, 'CURE'),
    MESMER: aSpellSpecialist(MESMER, 'HYPNOTIZE')
  }
}

const EXPERIENCE_OF_LEVEL = { 5: 4600, 10: 14700 }

const stack = (creature, count) => ({ creature, count })

const aCaster = ({
  name = FROST_MAGE,
  level = 10,
  power = 5,
  knowledge = 4,
  secondarySkills = [],
  army = [stack('TINY', 1000)]
} = {}) =>
  aHero()
    .withName(name)
    .withExperience(EXPERIENCE_OF_LEVEL[level])
    .withPrimarySkills({ attack: 0, defense: 0, power, knowledge })
    .withSecondarySkills(secondarySkills)
    .withSpellBook(true)
    .withSpells(Object.keys(spells))
    .withArmy(army)

const aFight = ({ hero = aCaster(), monster = 'TINY', count = 1000, stacks = 1 } = {}) =>
  aScenario()
    .withSize(3, 2)
    .withEntities(hero, aMonster().withType(monster).withCount(count).withStacks(stacks).at(1, 1))
    .withDefinitions(definitions)

const hexAt = (row, column) => ({ row, column })

const OWN_HEX = hexAt(6, 1)
const ENEMY_HEX = hexAt(6, 15)

const enemyStacks = () => readBattleStacks().filter(({ column }) => column > 1)
const readEnemy = () => enemyStacks()[0].stack
const ownStackAt = (row) =>
  readBattleStacks().find((found) => found.column === 1 && found.row === row).stack

async function readHealthLeftAt(user, { row, column }) {
  await holdRightButtonOnBattleHex(user, row, column)
  const healthLeft = readCreatureWindowStats().find((stat) => stat.startsWith('Health Left'))
  await releaseRightButton(user)
  return healthLeft
}

async function endRound(user, ownStacks) {
  for (let turn = 0; turn < ownStacks; turn += 1) {
    await clickBattleButton(user, 'Defend')
    await waitMs(1000)
  }
}

// Seven stacks stand on rows 1, 3, 5, 6, 7, 9 and 11: a Fireball on row 6 hits rows 5, 6 and 7.
const SEVEN_STACKS_WITH = (row5, row6, row7) => [
  stack('TINY', 1),
  stack('TINY', 1),
  row5,
  row6,
  row7,
  stack('TINY', 1),
  stack('TINY', 1)
]

describe('spell specialties behavior', () => {
  describe('damage spells', () => {
    // Power 5: Ice Bolt does 10 + 5 × 20 = 110; level 10 on level 1 is 3 × 10 = 30% more, 143.
    test('given a level 10 Ice Bolt specialist when they cast it on a level 1 stack then it does 30% more damage', async () => {
      const { user } = await startBattle(aFight())

      await castSpellAt(user, 'Ice Bolt', ENEMY_HEX)

      expect(readEnemy()).toBe('Tinies 857')
    })

    // 3 × 10 / 5 = 6% more than 110: 116.6, rounded down.
    test('given a level 10 Ice Bolt specialist when they cast it on a level 5 stack then it does 6% more damage', async () => {
      const { user } = await startBattle(aFight({ monster: 'MIGHTY' }))

      await castSpellAt(user, 'Ice Bolt', ENEMY_HEX)

      expect(readEnemy()).toBe('Mighties 884')
    })

    test('given a Fireball specialist when they cast Ice Bolt then it does its normal damage', async () => {
      const { user } = await startBattle(aFight({ hero: aCaster({ name: FIRE_MAGE }) }))

      await castSpellAt(user, 'Ice Bolt', ENEMY_HEX)

      expect(readEnemy()).toBe('Tinies 890')
    })

    // Fireball does 15 + 5 × 10 = 65: 84 to the level 1 Tinies (+30%), 68 to the level 5
    // Mighties (+6%).
    test('given a Fireball specialist when Fireball hits a level 1 and a level 5 stack then each takes the bonus of its own level', async () => {
      const army = SEVEN_STACKS_WITH(stack('TINY', 1000), stack('MIGHTY', 1000), stack('TINY', 1))
      const { user } = await startBattle(aFight({ hero: aCaster({ name: FIRE_MAGE, army }) }))

      await castSpellAt(user, 'Fireball', OWN_HEX)

      expect(ownStackAt(5)).toBe('Tinies 916')
      expect(ownStackAt(6)).toBe('Mighties 932')
    })

    // Power 10: 25 + 10 × 40 = 425. The bolt goes down the enemy's column, then to the hero's
    // stack on row 9. Third hit: 425 + 30% = 552, a quarter of it 138. Fourth, on the level 5
    // Mighties: 425 + 6% = 450, an eighth of it 56 (53 without the specialty).
    test('given a Chain Lightning specialist when it jumps then each stack takes the bonus of its own level, halved for each jump', async () => {
      const hero = aCaster({
        name: STORM_MAGE,
        power: 10,
        army: [stack('TINY', 1000), stack('MIGHTY', 1000)]
      })
      const { user } = await startBattle(aFight({ hero, count: 3000, stacks: 3 }))

      await castSpellAt(user, 'Chain Lightning', hexAt(3, 15))
      await waitMs(1200)

      expect(enemyStacks().at(-1).stack).toBe('Tinies 862')
      expect(ownStackAt(9)).toBe('Mighties 944')
    })

    // Power 2: 50, level 5 on level 1 is 15% more, 57; Protection from Water takes 30% of
    // that: 39. The other way round would give 35, then 40.
    test('given the target has Protection from Water when the specialist hits it then the bonus comes before the protection', async () => {
      const { user } = await startBattle(aFight({ hero: aCaster({ level: 5, power: 2 }) }))
      await castSpellAt(user, 'Protection from Water', ENEMY_HEX)
      await playOnToNextRound(user)
      const { row, column } = enemyStacks()[0]

      await castSpellAt(user, 'Ice Bolt', hexAt(row, column))

      expect(readEnemy()).toBe('Tinies 961')
    })

    // Level 5 on level 2: 3 × 2 = 6%, not 7.5%. 110 + 6% = 116.6, rounded down.
    test('given a level 5 specialist when they cast on a level 2 stack then the level ratio is rounded down', async () => {
      const { user } = await startBattle(
        aFight({ hero: aCaster({ level: 5 }), monster: 'MIDDLING' })
      )

      await castSpellAt(user, 'Ice Bolt', ENEMY_HEX)

      expect(readEnemy()).toBe('Middlings 884')
    })

    test('given an Ice Bolt specialist when the player holds the right button on Ice Bolt in the spell book then the popup shows the damage without the bonus', async () => {
      const scenario = aScenario()
        .withSize(4)
        .withEntities(aCaster().at(0, 0))
        .withDefinitions(definitions)
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: scenario.build(),
        appConfig: { interactionModalTransitionMs: 0 }
      })
      await openSpellBookFromMap(user)
      await clickSpellBookControl(user, 'Combat spells')

      await holdRightButtonOnSpell(user, 'Ice Bolt')

      expect(readSpellPopup()[1]).toBe('Ice Bolt description. Does 110 points of damage.')
    })
  })

  describe('Cure', () => {
    // Fireball takes 65 of the Big's 500. Cure heals 10 + 5 × 5 = 35, +30% for level 1: 45.
    test('given a level 10 Cure specialist when they cure a hurt level 1 stack then it heals 30% more', async () => {
      const hero = aCaster({ name: HEALER, army: [stack('BIG', 2)] })
      const { user } = await startBattle(aFight({ hero }))
      await castSpellAt(user, 'Fireball', OWN_HEX)
      await playOnToNextRound(user)

      await castSpellAt(user, 'Cure', OWN_HEX)

      expect(await readHealthLeftAt(user, OWN_HEX)).toBe('Health Left 480')
    })

    // Expert Fire Magic: Fireball does 60 + 50 = 110 to each. Expert Cure heals 30 + 25 = 55:
    // 71 on the level 1 Bigs (+30%), 58 on the level 5 Huges (+6%).
    const aHurtArmy = () =>
      aFight({
        hero: aCaster({
          name: HEALER,
          secondarySkills: [
            { skill: 'FIRE_MAGIC', level: 'EXPERT' },
            { skill: 'WATER_MAGIC', level: 'EXPERT' }
          ],
          army: SEVEN_STACKS_WITH(stack('TINY', 1), stack('BIG', 2), stack('HUGE', 2))
        })
      })

    async function hurtAndCure(user) {
      await castSpellAt(user, 'Fireball', OWN_HEX)
      await endRound(user, 6)
      await castSpellAt(user, 'Cure', OWN_HEX)
    }

    test('given an Expert Cure specialist when they cure stacks of different levels then each is healed by its own level', async () => {
      const { user } = await startBattle(aHurtArmy())

      await hurtAndCure(user)

      expect(await readHealthLeftAt(user, hexAt(6, 1))).toBe('Health Left 461')
      expect(await readHealthLeftAt(user, hexAt(7, 1))).toBe('Health Left 448')
    })

    test('given an Expert Cure specialist cured stacks of different levels when the page reloads then each keeps its hit points', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aHurtArmy()
      const { user } = await startBattle(scenario, { eventLog })
      await hurtAndCure(user)

      const reloaded = await reloadBattle(scenario, { eventLog })

      expect(await readHealthLeftAt(reloaded.user, hexAt(6, 1))).toBe('Health Left 461')
      expect(await readHealthLeftAt(reloaded.user, hexAt(7, 1))).toBe('Health Left 448')
    })
  })

  describe('Hypnotize', () => {
    // Power 4: stacks under 10 + 4 × 25 = 110 health; +30% for a level 10 specialist on level 1
    // stacks: 143.
    test.each([
      { hero: MESMER, tinies: 120, text: 'Cast Hypnotize on Tinies' },
      { hero: MESMER, tinies: 150, text: 'Select Spell Target' },
      { hero: NO_SPECIALIST, tinies: 120, text: 'Select Spell Target' }
    ])('given $hero aims Hypnotize at $tinies level 1 Tinies then the status bar says "$text"', async ({
      hero,
      tinies,
      text
    }) => {
      const caster = aCaster({ name: hero, power: 4 })
      const { user } = await startBattle(aFight({ hero: caster, count: tinies }))
      await pickSpell(user, 'Hypnotize')

      await hoverBattleHex(user, ENEMY_HEX.row, ENEMY_HEX.column)

      expect(getBattleStatusBarText()).toBe(text)
    })
  })
})
