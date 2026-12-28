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
import {
  readCreatureWindowMoraleAndLuck,
  readCreatureWindowStats,
  releaseRightButton
} from './creature-window.utils.js'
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

const aBrawnyCreature = (tier) =>
  aCreatureDefinition()
    .withName(`Brawny ${tier}`)
    .withNamePlural(`Brawnies ${tier}`)
    .withTier(tier)
    .withHealth(10)
    .withAttack(10)
    .withDefense(10)
    .withSpeed(20)
    .withDamage({ min: 10, max: 10 })
    .build()

const monsters = {
  TINY: aCreature('Tiny', 'Tinies', 1),
  MIDDLING: aCreature('Middling', 'Middlings', 2),
  MIGHTY: aCreature('Mighty', 'Mighties', 5),
  BIG: aCreature('Big', 'Bigs', 1, 500),
  HUGE: aCreature('Huge', 'Huges', 5, 500),
  ...Object.fromEntries([1, 2, 3, 5, 7].map((tier) => [`BRAWNY_${tier}`, aBrawnyCreature(tier)])),
  ARCHER: aCreatureDefinition()
    .withName('Archer')
    .withNamePlural('Archers')
    .withTier(1)
    .withAttack(0)
    .withDefense(0)
    .withDamage({ min: 10, max: 10 })
    .withSpeed(5)
    .withShots(12)
    .withAbilities(['ranged'])
    .build(),
  KING: aCreatureDefinition()
    .withName('King')
    .withNamePlural('Kings')
    .withTier(1)
    .withHealth(1)
    .withAttack(0)
    .withDefense(0)
    .withKing(1)
    .build()
}

const aSpecialtySpell = ({ name, schools, level = 1, costs = [5, 5, 5, 5] }) =>
  aSpellDefinition()
    .withName(name)
    .withLevel(level)
    .withSchools(schools)
    .withCosts(costs)
    .withSpecialty('scaling')
    .describedAs(`${name} description.`)

const aPointsSpell = ({ name, target = 'own', effects, specialty = 'points', ...lasting }) =>
  aSpellDefinition()
    .withName(name)
    .withLevel(1)
    .withSchools(['EARTH'])
    .withCosts([5, 5, 5, 5])
    .withSpecialty(specialty)
    .withLasting({ target, allAtExpert: true, effects, ...lasting })
    .describedAs(`${name} description.`)
    .build()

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
  MAGIC_ARROW: aSpellDefinition()
    .withName('Magic Arrow')
    .withLevel(1)
    .withSchools(['AIR', 'EARTH', 'FIRE', 'WATER'])
    .withCosts([5, 5, 5, 5])
    .withSpecialty({ damagePercent: 50 })
    .withDamage({ base: [10, 10, 20, 30], perPower: 10 })
    .describedAs('Magic Arrow description.')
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
    .build(),
  STONE_SKIN: aPointsSpell({ name: 'Stone Skin', effects: { defense: [3, 3, 6, 6] } }),
  HASTE: aPointsSpell({ name: 'Haste', effects: { speed: [3, 3, 5, 5] } }),
  PRAYER: aPointsSpell({
    name: 'Prayer',
    effects: { attack: [2, 2, 4, 4], defense: [2, 2, 4, 4], speed: [2, 2, 4, 4] }
  }),
  WEAKNESS: aPointsSpell({
    name: 'Weakness',
    target: 'enemy',
    effects: { attack: [-3, -3, -6, -6] }
  }),
  BLOODLUST: aPointsSpell({ name: 'Bloodlust', effects: { meleeAttack: [3, 3, 6, 6] } }),
  PRECISION: aPointsSpell({
    name: 'Precision',
    shootersOnly: true,
    effects: { rangedAttack: [3, 3, 6, 6] }
  }),
  SLAYER: aPointsSpell({
    name: 'Slayer',
    allAtExpert: false,
    specialty: { points: [4, 3, 2, 1, 0, 0, 0], effects: ['attackAgainstKings'] },
    effects: { attackAgainstKings: [8, 8, 8, 8], kingsReached: [1, 1, 2, 3] }
  }),
  BLESS: aPointsSpell({
    name: 'Bless',
    specialty: 'damagePercent',
    effects: { maximumDamage: [0, 0, 1, 1] }
  }),
  FORTUNE: aPointsSpell({
    name: 'Fortune',
    specialty: { fixed: { luck: 3 } },
    effects: { luck: [1, 1, 2, 2] }
  }),
  DISRUPTING_RAY: aPointsSpell({
    name: 'Disrupting Ray',
    target: 'enemy',
    allAtExpert: false,
    untilBattleEnds: true,
    addsUp: true,
    specialty: { points: [2, 2, 2, 2, 2, 2, 2], effects: ['defense'] },
    effects: { defense: [-3, -3, -4, -5] }
  })
}

const FROST_MAGE = 'Frost Mage'
const FIRE_MAGE = 'Fire Mage'
const STORM_MAGE = 'Storm Mage'
const ARROW_MAGE = 'Arrow Mage'
const HEALER = 'Healer'
const MESMER = 'Mesmer'
const NO_SPECIALIST = 'Lord Haart'

const POINTS_SPELLS = [
  'STONE_SKIN',
  'HASTE',
  'PRAYER',
  'WEAKNESS',
  'BLOODLUST',
  'PRECISION',
  'SLAYER',
  'BLESS',
  'FORTUNE',
  'DISRUPTING_RAY'
]

const specialistOf = (spell) => `${spell} Specialist`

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
    ARROW_MAGE: aSpellSpecialist(ARROW_MAGE, 'MAGIC_ARROW'),
    HEALER: aSpellSpecialist(HEALER, 'CURE'),
    MESMER: aSpellSpecialist(MESMER, 'HYPNOTIZE'),
    ...Object.fromEntries(
      POINTS_SPELLS.map((spell) => [
        `${spell}_SPECIALIST`,
        aSpellSpecialist(specialistOf(spell), spell)
      ])
    )
  }
}

const EXPERIENCE_OF_LEVEL = { 1: 0, 5: 4600, 10: 14700 }

const stack = (creature, count) => ({ creature, count })

const aCaster = ({
  name = FROST_MAGE,
  level = 10,
  power = 5,
  knowledge = 4,
  secondarySkills = [],
  army = [stack('TINY', 1000)],
  spellIds = Object.keys(spells).filter((spell) => !POINTS_SPELLS.includes(spell))
} = {}) =>
  aHero()
    .withName(name)
    .withExperience(EXPERIENCE_OF_LEVEL[level])
    .withPrimarySkills({ attack: 0, defense: 0, power, knowledge })
    .withSecondarySkills(secondarySkills)
    .withSpellBook(true)
    .withSpells(spellIds)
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

    async function openCombatSpellsOf(hero) {
      const scenario = aScenario()
        .withSize(4)
        .withEntities(hero.at(0, 0))
        .withDefinitions(definitions)
      const { user } = await setupMovementBehaviorApp({
        loadGameOptions: scenario.build(),
        appConfig: { interactionModalTransitionMs: 0 }
      })
      await openSpellBookFromMap(user)
      await clickSpellBookControl(user, 'Combat spells')
      return user
    }

    test('given an Ice Bolt specialist when the player holds the right button on Ice Bolt in the spell book then the popup shows the damage without the bonus', async () => {
      const user = await openCombatSpellsOf(aCaster())

      await holdRightButtonOnSpell(user, 'Ice Bolt')

      expect(readSpellPopup()[1]).toBe('Ice Bolt description. Does 110 points of damage.')
    })

    test.each([
      { level: 1, monster: 'TINY', left: 'Tinies 910' },
      { level: 10, monster: 'TINY', left: 'Tinies 910' },
      { level: 1, monster: 'MIGHTY', left: 'Mighties 910' },
      { level: 10, monster: 'MIGHTY', left: 'Mighties 910' }
    ])('given a level $level Magic Arrow specialist when they cast it on a $monster stack then it does 50% more damage', async ({
      level,
      monster,
      left
    }) => {
      const hero = aCaster({ name: ARROW_MAGE, level })
      const { user } = await startBattle(aFight({ hero, monster }))

      await castSpellAt(user, 'Magic Arrow', ENEMY_HEX)

      expect(readEnemy()).toBe(left)
    })

    test("given another spell's specialist when they cast Magic Arrow then it does its normal damage", async () => {
      const { user } = await startBattle(aFight({ hero: aCaster({ name: FIRE_MAGE }) }))

      await castSpellAt(user, 'Magic Arrow', ENEMY_HEX)

      expect(readEnemy()).toBe('Tinies 940')
    })

    test('given a Magic Arrow specialist when the player holds the right button on it in the spell book then the popup shows the damage with the bonus', async () => {
      const user = await openCombatSpellsOf(aCaster({ name: ARROW_MAGE }))

      await holdRightButtonOnSpell(user, 'Magic Arrow')

      expect(readSpellPopup()[1]).toBe('Magic Arrow description. Does 90 points of damage.')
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

  describe('spells with extra points', () => {
    const aBuffedFight = ({ spell, army, skill, monster = 'TINY', name = specialistOf(spell) }) =>
      aFight({
        monster,
        hero: aCaster({
          name,
          secondarySkills: skill ? [{ skill: 'EARTH_MAGIC', level: skill }] : [],
          army,
          spellIds: [spell]
        })
      })

    async function statsAt(user, hex) {
      await holdRightButtonOnBattleHex(user, hex.row, hex.column)
      const stats = readCreatureWindowStats()
      await releaseRightButton(user)
      return stats
    }

    const statOf = (stats, name) => stats.find((stat) => stat.startsWith(name))

    test.each([
      [1, 'Defense 10 (16)'],
      [3, 'Defense 10 (15)'],
      [5, 'Defense 10 (14)'],
      [7, 'Defense 10 (13)']
    ])('given a Stone Skin specialist when they cast it on a level %i stack then its Defense shows %s', async (tier, defense) => {
      const { user } = await startBattle(
        aBuffedFight({ spell: 'STONE_SKIN', army: [stack(`BRAWNY_${tier === 7 ? 7 : tier}`, 10)] })
      )

      await castSpellAt(user, 'Stone Skin', OWN_HEX)

      expect(statOf(await statsAt(user, OWN_HEX), 'Defense')).toBe(defense)
    })

    test("given another spell's specialist when they cast Stone Skin then it gives its plain 3 Defense", async () => {
      const { user } = await startBattle(
        aBuffedFight({
          spell: 'STONE_SKIN',
          name: specialistOf('HASTE'),
          army: [stack('BRAWNY_1', 10)]
        })
      )

      await castSpellAt(user, 'Stone Skin', OWN_HEX)

      expect(statOf(await statsAt(user, OWN_HEX), 'Defense')).toBe('Defense 10 (13)')
    })

    test('given a Weakness specialist when they cast it on an enemy level 1 stack then its Attack drops by 6', async () => {
      const { user } = await startBattle(
        aBuffedFight({ spell: 'WEAKNESS', monster: 'BRAWNY_1', army: [stack('TINY', 10)] })
      )

      await castSpellAt(user, 'Weakness', ENEMY_HEX)

      expect(statOf(await statsAt(user, ENEMY_HEX), 'Attack')).toBe('Attack 10 (4)')
    })

    test.each([
      'BRAWNY_1',
      'BRAWNY_7'
    ])('given a Disrupting Ray specialist when they cast it on an enemy %s stack then its Defense drops by 5', async (monster) => {
      const { user } = await startBattle(
        aBuffedFight({ spell: 'DISRUPTING_RAY', monster, army: [stack('TINY', 10)] })
      )

      await castSpellAt(user, 'Disrupting Ray', ENEMY_HEX)

      expect(statOf(await statsAt(user, ENEMY_HEX), 'Defense')).toBe('Defense 10 (5)')
    })

    test('given a Disrupting Ray specialist when they cast it on the same stack in two rounds then its Defense drops by 10', async () => {
      const { user } = await startBattle(
        aBuffedFight({
          spell: 'DISRUPTING_RAY',
          monster: 'BRAWNY_1',
          army: [stack('HUGE', 1000)]
        })
      )
      await castSpellAt(user, 'Disrupting Ray', ENEMY_HEX)
      await playOnToNextRound(user)
      const { row, column } = enemyStacks()[0]

      await castSpellAt(user, 'Disrupting Ray', hexAt(row, column))

      expect(statOf(await statsAt(user, hexAt(row, column)), 'Defense')).toBe('Defense 10 (0)')
    })

    test("given another spell's specialist when they cast Disrupting Ray then the Defense drops by 3", async () => {
      const { user } = await startBattle(
        aBuffedFight({
          spell: 'DISRUPTING_RAY',
          name: specialistOf('HASTE'),
          monster: 'BRAWNY_1',
          army: [stack('TINY', 10)]
        })
      )

      await castSpellAt(user, 'Disrupting Ray', ENEMY_HEX)

      expect(statOf(await statsAt(user, ENEMY_HEX), 'Defense')).toBe('Defense 10 (7)')
    })

    test('given a Haste specialist when they cast it on a level 1 stack then its Speed is 6 more', async () => {
      const { user } = await startBattle(
        aBuffedFight({ spell: 'HASTE', army: [stack('BRAWNY_1', 10)] })
      )

      await castSpellAt(user, 'Haste', OWN_HEX)

      expect(statOf(await statsAt(user, OWN_HEX), 'Speed')).toBe('Speed 20 (26)')
    })

    test('given a Prayer specialist when they cast it on a level 2 stack then Attack, Defense and Speed are each 5 more', async () => {
      const { user } = await startBattle(
        aBuffedFight({ spell: 'PRAYER', army: [stack('BRAWNY_2', 10)] })
      )

      await castSpellAt(user, 'Prayer', OWN_HEX)

      const stats = await statsAt(user, OWN_HEX)
      expect(statOf(stats, 'Attack')).toBe('Attack 10 (15)')
      expect(statOf(stats, 'Defense')).toBe('Defense 10 (15)')
      expect(statOf(stats, 'Speed')).toBe('Speed 20 (25)')
    })

    test('given an Expert Prayer specialist when they cast it on a level 1 and a level 5 stack then each gets its own amount', async () => {
      const { user } = await startBattle(
        aBuffedFight({
          spell: 'PRAYER',
          skill: 'EXPERT',
          army: SEVEN_STACKS_WITH(stack('TINY', 1), stack('BRAWNY_1', 10), stack('BRAWNY_5', 10))
        })
      )

      await castSpellAt(user, 'Prayer', OWN_HEX)

      expect(statOf(await statsAt(user, hexAt(6, 1)), 'Attack')).toBe('Attack 10 (17)')
      expect(statOf(await statsAt(user, hexAt(7, 1)), 'Attack')).toBe('Attack 10 (15)')
    })

    test('given a Bloodlust specialist cast it on a level 1 stack when the player points at an enemy then the damage uses 6 more Attack', async () => {
      const { user } = await startBattle(
        aBuffedFight({ spell: 'BLOODLUST', army: [stack('BRAWNY_1', 10)] })
      )
      await castSpellAt(user, 'Bloodlust', OWN_HEX)

      await hoverBattleHex(user, ENEMY_HEX.row, ENEMY_HEX.column)

      expect(getBattleStatusBarText()).toContain('damage 180')
    })

    test('given a Precision specialist cast it on level 1 shooters when the player points at an enemy then the shot uses 6 more Attack', async () => {
      const { user } = await startBattle(
        aBuffedFight({ spell: 'PRECISION', army: [stack('ARCHER', 10)] })
      )
      await castSpellAt(user, 'Precision', OWN_HEX)

      await hoverBattleHex(user, ENEMY_HEX.row, ENEMY_HEX.column)

      expect(getBattleStatusBarText()).toContain('damage 65')
    })

    test.each([
      ['BRAWNY_1', 'damage 210'],
      ['BRAWNY_5', 'damage 190']
    ])('given a Slayer specialist cast it on a %s stack when the player points at a king then the damage shows %s', async (creature, damage) => {
      const { user } = await startBattle(
        aBuffedFight({ spell: 'SLAYER', monster: 'KING', army: [stack(creature, 10)] })
      )
      await castSpellAt(user, 'Slayer', OWN_HEX)

      await hoverBattleHex(user, ENEMY_HEX.row, ENEMY_HEX.column)

      expect(getBattleStatusBarText()).toContain(damage)
    })

    test.each([
      ['BLESS_SPECIALIST', 'BRAWNY_1', 'damage 180'],
      ['BLESS_SPECIALIST', 'BRAWNY_3', 'damage 159'],
      ['HASTE_SPECIALIST', 'BRAWNY_1', 'damage 150']
    ])('given %s Blessed a %s stack when the player points at an enemy then the status bar shows %s', async (hero, creature, damage) => {
      const name = specialistOf(hero.replace('_SPECIALIST', ''))
      const { user } = await startBattle(
        aBuffedFight({ spell: 'BLESS', name, army: [stack(creature, 10)] })
      )
      await castSpellAt(user, 'Bless', OWN_HEX)

      await hoverBattleHex(user, ENEMY_HEX.row, ENEMY_HEX.column)

      expect(getBattleStatusBarText()).toContain(damage)
    })

    test.each([
      ['FORTUNE', 'Luck +3'],
      ['HASTE', 'Luck +1']
    ])('given the %s specialist cast Fortune with no Air Magic then the stack shows %s', async (specialty, luck) => {
      const { user } = await startBattle(
        aBuffedFight({
          spell: 'FORTUNE',
          name: specialistOf(specialty),
          army: [stack('BRAWNY_1', 10)]
        })
      )

      await castSpellAt(user, 'Fortune', OWN_HEX)

      await holdRightButtonOnBattleHex(user, OWN_HEX.row, OWN_HEX.column)
      expect(readCreatureWindowMoraleAndLuck()[1]).toBe(luck)
      await releaseRightButton(user)
    })

    test('given a Stone Skin specialist cast it on a level 1 stack when the battle is reloaded then its Defense still shows 6 more', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aBuffedFight({ spell: 'STONE_SKIN', army: [stack('BRAWNY_1', 10)] })
      const { user } = await startBattle(scenario, { eventLog })
      await castSpellAt(user, 'Stone Skin', OWN_HEX)

      const reloaded = await reloadBattle(scenario, { eventLog })

      expect(statOf(await statsAt(reloaded.user, OWN_HEX), 'Defense')).toBe('Defense 10 (16)')
    })
  })
})
