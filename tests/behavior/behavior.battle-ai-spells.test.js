// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { createMemoryEventLog, readGameData, waitMs } from './app.utils.js'
import {
  castSpellAt,
  defendUntilAttacked,
  getBattleButton,
  holdRightButtonOnBattleHero,
  playOnToNextRound,
  readBattleHeroSpellPoints,
  readBattleStacks,
  readCombatMessages,
  reloadBattle,
  startBattle
} from './battle.utils.js'
import { aHero, aScenario, aSpellDefinition } from './builders.js'

const ENEMY_HERO = 'Valeska'

const aDamageSpell = ({ name, level = 1, cost, damage }) =>
  aSpellDefinition()
    .withName(name)
    .withLevel(level)
    .withSchools(['AIR'])
    .withCosts([cost, cost, cost, cost])
    .withDamage({ base: [damage, damage, damage, damage], perPower: 0 })
    .describedAs(`${name} description.`)

const aLastingSpell = ({ name, cost, target, ...effects }) =>
  aSpellDefinition()
    .withName(name)
    .withSchools(['FIRE'])
    .withCosts([cost, cost, cost, cost])
    .withLasting({
      target,
      allAtExpert: true,
      effects: Object.fromEntries(
        Object.entries(effects).map(([effect, value]) => [effect, [value, value, value, value]])
      )
    })
    .describedAs(`${name} description.`)
    .build()

const spells = {
  BOLT: aDamageSpell({ name: 'Bolt', cost: 5, damage: 10 }).build(),
  COSTLY_BOLT: aDamageSpell({ name: 'Costly Bolt', cost: 8, damage: 10 }).build(),
  BIG_BOLT: aDamageSpell({ name: 'Big Bolt', cost: 10, damage: 30 }).build(),
  FIREBALL: aDamageSpell({ name: 'Fireball', cost: 10, damage: 15 })
    .withArea({ from: 0, to: 1 })
    .build(),
  ARMAGEDDON: aDamageSpell({ name: 'Armageddon', cost: 10, damage: 30 }).withTargets('all').build(),
  TINY_BOLT: aDamageSpell({ name: 'Tiny Bolt', cost: 5, damage: 1 }).build(),
  HUGE_BOLT: aDamageSpell({ name: 'Huge Bolt', cost: 5, damage: 500 }).build(),
  BLOODLUST: aLastingSpell({ name: 'Bloodlust', cost: 5, target: 'own', meleeAttack: 6 }),
  CHEAP_BLOODLUST: aLastingSpell({
    name: 'Cheap Bloodlust',
    cost: 3,
    target: 'own',
    meleeAttack: 6
  }),
  WEAKNESS: aLastingSpell({ name: 'Weakness', cost: 5, target: 'enemy', attack: -6 }),
  HASTE: aLastingSpell({ name: 'Haste', cost: 5, target: 'own', speed: 5 }),
  SLOW: aLastingSpell({ name: 'Slow', cost: 5, target: 'enemy', speedPercent: -50 }),
  SHIELD: aLastingSpell({ name: 'Shield', cost: 5, target: 'own', meleeDamageTakenPercent: -30 }),
  AIR_SHIELD: aLastingSpell({
    name: 'Air Shield',
    cost: 5,
    target: 'own',
    rangedDamageTakenPercent: -30
  }),
  FORTUNE: aLastingSpell({ name: 'Fortune', cost: 5, target: 'own', luck: 2 }),
  MIRTH: aLastingSpell({ name: 'Mirth', cost: 5, target: 'own', morale: 2 }),
  DISRUPTING_RAY: aSpellDefinition()
    .withName('Disrupting Ray')
    .withSchools(['AIR'])
    .withCosts([5, 5, 5, 5])
    .withLasting({
      target: 'enemy',
      untilBattleEnds: true,
      addsUp: true,
      cannotBeRemoved: true,
      effects: { defense: [-3, -3, -4, -5] }
    })
    .describedAs('Disrupting Ray description.')
    .build(),
  TELEPORT: aSpellDefinition()
    .withName('Teleport')
    .withSchools(['WATER'])
    .withCosts([5, 5, 5, 5])
    .withTeleports({ acrossWalls: [false, false, false, true] })
    .describedAs('Teleport description.')
    .build(),
  BLIND: aSpellDefinition()
    .withName('Blind')
    .withSchools(['FIRE'])
    .withCosts([5, 5, 5, 5])
    .withMind(true)
    .withLasting({
      target: 'enemy',
      castMessage: 'The %s cannot see!',
      effects: { blind: [1, 1, 1, 1], retaliationDamagePercent: [-50, -50, -75, -100] }
    })
    .describedAs('Blind description.')
    .build(),
  FORGETFULNESS: aSpellDefinition()
    .withName('Forgetfulness')
    .withSchools(['WATER'])
    .withCosts([5, 5, 5, 5])
    .withMind(true)
    .withLasting({
      target: 'enemy',
      shootersOnly: true,
      effects: { shotDamagePercent: [-50, -50, -100, -100] }
    })
    .describedAs('Forgetfulness description.')
    .build(),
  HYPNOTIZE: aSpellDefinition()
    .withName('Hypnotize')
    .withSchools(['AIR'])
    .withCosts([5, 5, 5, 5])
    .withMind(true)
    .withLasting({
      target: 'enemy',
      healthLimit: { base: [10, 10, 20, 50], perPower: 25 },
      effects: { hypnotized: [1, 1, 1, 1] }
    })
    .describedAs('Hypnotize description.')
    .build(),
  BERSERK: aSpellDefinition()
    .withName('Berserk')
    .withSchools(['FIRE'])
    .withCosts([5, 5, 5, 5])
    .withMind(true)
    .withArea([
      { from: 0, to: 0 },
      { from: 0, to: 0 },
      { from: 0, to: 1 },
      { from: 0, to: 1 }
    ])
    .withLasting({ target: 'any', untilOwnAttack: true, effects: { berserk: [1, 1, 1, 1] } })
    .describedAs('Berserk description.')
    .build(),
  DISPEL: aSpellDefinition()
    .withName('Dispel')
    .withSchools(['WATER'])
    .withCosts([5, 5, 5, 5])
    .withRemovesSpells({ targets: ['own', 'own', 'any', 'any'] })
    .describedAs('Dispel description.')
    .build(),
  CURE: aSpellDefinition()
    .withName('Cure')
    .withSchools(['WATER'])
    .withCosts([5, 5, 5, 5])
    .withHeals({ target: 'own', allAtExpert: true, base: [10, 10, 20, 30], perPower: 5 })
    .describedAs('Cure description.')
    .build(),
  CLONE: aSpellDefinition()
    .withName('Clone')
    .withLevel(4)
    .withSchools(['WATER'])
    .withCosts([5, 5, 5, 5])
    .withClones({ highestTier: [5, 5, 6, 7] })
    .describedAs('Clone description.')
    .build(),
  SACRIFICE: aSpellDefinition()
    .withName('Sacrifice')
    .withLevel(5)
    .withSchools(['FIRE'])
    .withCosts([5, 5, 5, 5])
    .withLivingOnly(true)
    .withSacrifices({ healthPerCreature: [3, 3, 6, 10] })
    .describedAs('Sacrifice description.')
    .build()
}

const pikemen = (count) => ({ creature: 'PIKEMAN', count })
const swordsmen = (count) => ({ creature: 'SWORDSMAN', count })
const archers = (count) => ({ creature: 'ARCHER', count })

// The player's hero has no spells of its own.
const aPlayersHero = (army = [pikemen(10)]) => aHero().withName('Lord Haart').withArmy(army)

// Knowledge 2: 20 spell points. The Swordsmen (speed 5) act before the Pikemen (speed 4).
const aBlueCaster = ({
  knownSpells = ['BOLT'],
  knowledge = 2,
  power = 1,
  army = [swordsmen(10)],
  secondarySkills = []
} = {}) =>
  aHero()
    .withId('hero-2')
    .withName(ENEMY_HERO)
    .ownedBy('blue')
    .withPrimarySkills({ attack: 0, defense: 0, power, knowledge })
    .withSecondarySkills(secondarySkills)
    .withSpellBook(true)
    .withSpells(knownSpells)
    .withArmy(army)

const aFight = ({ hero = aPlayersHero(), enemy = aBlueCaster() } = {}) =>
  aScenario()
    .withSize(3)
    .withEntities(hero.at(0, 0), enemy.at(1, 0))
    .withDefinitions({
      hero: readGameData('hero.json'),
      heroClasses: readGameData('hero-classes.json'),
      heroes: readGameData('heroes.json'),
      secondarySkills: readGameData('secondary-skills.json'),
      monsters: readGameData('monsters.json'),
      spells
    })

const castsBy = (name) => readCombatMessages().filter((line) => line.startsWith(`${name} casts`))

const readStackNames = () => readBattleStacks().map(({ stack }) => stack)

async function readEnemySpellPoints(user) {
  await holdRightButtonOnBattleHero(user, ENEMY_HERO)
  const points = readBattleHeroSpellPoints(ENEMY_HERO)
  await user.pointer({ keys: '[/MouseRight]' })
  return points
}

describe('a computer hero casting damage spells behavior', () => {
  describe('casting', () => {
    test("when the blue Swordsmen's turn comes then Valeska casts Bolt at the Pikemen", async () => {
      await startBattle(aFight())
      await waitMs(1000)

      expect(castsBy(ENEMY_HERO)).toEqual([`${ENEMY_HERO} casts 'Bolt' on the Pikemen.`])
    })

    test('when Valeska casts Bolt at the Pikemen then one of them perishes', async () => {
      await startBattle(aFight())
      await waitMs(1000)

      expect(readStackNames()).toContain('Pikemen 9')
    })

    test('given Valeska leads Marksmen when she has cast then the Marksmen still shoot', async () => {
      const enemy = aBlueCaster({ army: [{ creature: 'MARKSMAN', count: 5 }] })
      await startBattle(aFight({ enemy }))
      await waitMs(1000)

      expect(castsBy(ENEMY_HERO)).toHaveLength(1)
      expect(readCombatMessages().some((line) => line.startsWith('The Marksmen do'))).toBe(true)
    })
  })

  describe('choosing the spell and its target', () => {
    // A Pikeman lost is worth 160 (its 10 health at 80 and the creature at 80), an Archer 252.
    test('given the hero has Pikemen and Archers when Valeska casts Bolt then it hits the Archers', async () => {
      const hero = aPlayersHero([pikemen(10), { creature: 'ARCHER', count: 10 }])
      await startBattle(aFight({ hero }))
      await waitMs(1000)

      expect(castsBy(ENEMY_HERO)).toEqual([`${ENEMY_HERO} casts 'Bolt' on the Archers.`])
    })

    test('given Valeska knows Bolt and Big Bolt when she casts then she casts Big Bolt, which kills more', async () => {
      const enemy = aBlueCaster({ knownSpells: ['BOLT', 'BIG_BOLT'] })
      await startBattle(aFight({ enemy }))
      await waitMs(1000)

      expect(castsBy(ENEMY_HERO)).toEqual([`${ENEMY_HERO} casts 'Big Bolt' on the Pikemen.`])
    })

    test('given Valeska knows two bolts that do the same damage when she casts then she casts the cheaper', async () => {
      const enemy = aBlueCaster({ knownSpells: ['COSTLY_BOLT', 'BOLT'] })
      await startBattle(aFight({ enemy }))
      await waitMs(1000)

      expect(castsBy(ENEMY_HERO)).toEqual([`${ENEMY_HERO} casts 'Bolt' on the Pikemen.`])
    })

    // Seven stacks stand on rows 1, 3, 5, 6, 7, 9 and 11: only the middle three stand together.
    test('given the hero has seven stacks of 2 Pikemen when Valeska casts Fireball then it hits the three standing together', async () => {
      const hero = aPlayersHero(Array.from({ length: 7 }, () => pikemen(2)))
      const enemy = aBlueCaster({ knownSpells: ['FIREBALL'] })
      await startBattle(aFight({ hero, enemy }))
      await waitMs(1000)

      expect(readStackNames().filter((name) => name === 'Pikeman 1')).toHaveLength(3)
    })

    // Armageddon kills 3 Pikemen (480 lost) and takes 30 health from the Swordsmen (381 lost),
    // which counts four times against it.
    test('given Valeska knows Armageddon and Bolt when Armageddon would cost her Swordsmen more than the Pikemen then she casts Bolt', async () => {
      const enemy = aBlueCaster({ knownSpells: ['ARMAGEDDON', 'BOLT'] })
      await startBattle(aFight({ enemy }))
      await waitMs(1000)

      expect(castsBy(ENEMY_HERO)).toEqual([`${ENEMY_HERO} casts 'Bolt' on the Pikemen.`])
    })

    // The Green Dragon (speed 10) acts before the Swordsmen.
    test('given the hero has a Green Dragon and Pikemen when Valeska casts Bolt then it hits the Pikemen, as the Dragon is immune', async () => {
      const hero = aPlayersHero([{ creature: 'GREEN_DRAGON', count: 1 }, pikemen(10)])
      const { user } = await startBattle(aFight({ hero }))

      await playOnToNextRound(user)

      expect(castsBy(ENEMY_HERO)).toEqual([`${ENEMY_HERO} casts 'Bolt' on the Pikemen.`])
    })

    test('given the hero has only a Green Dragon when the Swordsmen take their turn then Valeska casts nothing', async () => {
      const hero = aPlayersHero([{ creature: 'GREEN_DRAGON', count: 1 }])
      const { user } = await startBattle(aFight({ hero }))

      await playOnToNextRound(user)

      expect(castsBy(ENEMY_HERO)).toEqual([])
    })
  })

  describe('once a round', () => {
    // The hero's Griffins (speed 6) act first each round, then both stacks of blue Pikemen.
    const aBlueCasterWithTwoStacks = () => aBlueCaster({ army: [pikemen(10), pikemen(10)] })
    const aFightAgainstTwoStacks = () =>
      aFight({
        hero: aPlayersHero([{ creature: 'GRIFFIN', count: 20 }]),
        enemy: aBlueCasterWithTwoStacks()
      })

    test('given Valeska cast on the first blue stack turn when the second takes its turn then she casts nothing more', async () => {
      const { user } = await startBattle(aFightAgainstTwoStacks())

      await playOnToNextRound(user)

      expect(castsBy(ENEMY_HERO)).toHaveLength(1)
    })

    test('given Valeska cast last round when the next round comes then she casts again', async () => {
      const { user } = await startBattle(aFightAgainstTwoStacks())

      await playOnToNextRound(user)
      await playOnToNextRound(user)

      expect(castsBy(ENEMY_HERO)).toHaveLength(2)
    })

    test('given Valeska cast last round when the page reloads and the next round comes then she has cast twice', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aFightAgainstTwoStacks()
      const started = await startBattle(scenario, { eventLog })
      await playOnToNextRound(started.user)
      const { user } = await reloadBattle(scenario, { eventLog })

      await playOnToNextRound(user)

      expect(castsBy(ENEMY_HERO)).toHaveLength(2)
    })
  })

  describe('spell points', () => {
    test('when Valeska has cast Bolt then her spell points are 5 fewer', async () => {
      const { user } = await startBattle(aFight())
      await waitMs(1000)

      expect(await readEnemySpellPoints(user)).toBe('Spell Points 15/20')
    })

    // Knowledge 1: 10 spell points, two Bolts.
    test('given Valeska has cast all her spell points when the next round starts then she casts nothing', async () => {
      const enemy = aBlueCaster({ knowledge: 1 })
      const { user } = await startBattle(aFight({ hero: aPlayersHero([pikemen(50)]), enemy }))
      await waitMs(1000)

      await playOnToNextRound(user)
      await playOnToNextRound(user)
      await playOnToNextRound(user)

      expect(castsBy(ENEMY_HERO)).toHaveLength(2)
    })
  })
})

describe('a computer hero casting lasting spells behavior', () => {
  const castFirstRound = async (fight) => {
    await startBattle(fight)
    await waitMs(1000)
    return castsBy(ENEMY_HERO)
  }

  describe('choosing the spell and its target', () => {
    test("given Valeska knows Bloodlust when the Swordsmen's turn comes then she casts it on them", async () => {
      const enemy = aBlueCaster({ knownSpells: ['BLOODLUST'] })

      expect(await castFirstRound(aFight({ enemy }))).toEqual([
        `${ENEMY_HERO} casts 'Bloodlust' on the Swordsmen.`
      ])
    })

    test("given Valeska knows Weakness when the Swordsmen's turn comes then she casts it on the hero's Pikemen", async () => {
      const enemy = aBlueCaster({ knownSpells: ['WEAKNESS'] })

      expect(await castFirstRound(aFight({ enemy }))).toEqual([
        `${ENEMY_HERO} casts 'Weakness' on the Pikemen.`
      ])
    })

    test('given the Swordsmen are far from the Pikemen when Valeska knows Haste then she hastes the Swordsmen', async () => {
      const enemy = aBlueCaster({ knownSpells: ['HASTE'] })

      expect(await castFirstRound(aFight({ enemy }))).toEqual([
        `${ENEMY_HERO} casts 'Haste' on the Swordsmen.`
      ])
    })

    test('given 100 Pikemen are far from the Swordsmen when Valeska knows Slow then she slows the Pikemen', async () => {
      const enemy = aBlueCaster({ knownSpells: ['SLOW'] })
      const hero = aPlayersHero([pikemen(100)])

      expect(await castFirstRound(aFight({ hero, enemy }))).toEqual([
        `${ENEMY_HERO} casts 'Slow' on the Pikemen.`
      ])
    })

    test("given the hero's Pikemen fight hand to hand when Valeska knows Shield then she shields the Swordsmen", async () => {
      const enemy = aBlueCaster({ knownSpells: ['SHIELD'] })

      expect(await castFirstRound(aFight({ enemy }))).toEqual([
        `${ENEMY_HERO} casts 'Shield' on the Swordsmen.`
      ])
    })

    test('given the hero has no shooters when Valeska knows only Air Shield then she casts nothing', async () => {
      const enemy = aBlueCaster({ knownSpells: ['AIR_SHIELD'] })

      expect(await castFirstRound(aFight({ enemy }))).toEqual([])
    })

    test('given Valeska knows Fortune when the Swordsmen take their turn then she casts it, as luck adds to their damage', async () => {
      const enemy = aBlueCaster({ knownSpells: ['FORTUNE'] })

      expect(await castFirstRound(aFight({ enemy }))).toEqual([
        `${ENEMY_HERO} casts 'Fortune' on the Swordsmen.`
      ])
    })

    test('given Valeska knows only Mirth when the Swordsmen take their turn then she casts nothing', async () => {
      const enemy = aBlueCaster({ knownSpells: ['MIRTH'] })

      expect(await castFirstRound(aFight({ enemy }))).toEqual([])
    })

    test('given Valeska knows Tiny Bolt and Bloodlust when she casts then she casts Bloodlust, worth more', async () => {
      const enemy = aBlueCaster({ knownSpells: ['TINY_BOLT', 'BLOODLUST'] })

      expect(await castFirstRound(aFight({ enemy }))).toEqual([
        `${ENEMY_HERO} casts 'Bloodlust' on the Swordsmen.`
      ])
    })

    test('given Valeska knows Bloodlust and Huge Bolt when she casts then she casts Huge Bolt, which kills the Pikemen', async () => {
      const enemy = aBlueCaster({ knownSpells: ['BLOODLUST', 'HUGE_BOLT'] })

      expect(await castFirstRound(aFight({ enemy }))).toEqual([
        `${ENEMY_HERO} casts 'Huge Bolt' on the Pikemen.`
      ])
    })

    test('given Valeska knows Bloodlust and Cheap Bloodlust when she casts then she casts the cheaper', async () => {
      const enemy = aBlueCaster({ knownSpells: ['BLOODLUST', 'CHEAP_BLOODLUST'] })

      expect(await castFirstRound(aFight({ enemy }))).toEqual([
        `${ENEMY_HERO} casts 'Cheap Bloodlust' on the Swordsmen.`
      ])
    })

    test('given Valeska has Expert Fire Magic when she casts Bloodlust then both her stacks have it', async () => {
      const enemy = aBlueCaster({
        knownSpells: ['BLOODLUST'],
        army: [swordsmen(10), swordsmen(5)],
        secondarySkills: [{ skill: 'FIRE_MAGIC', level: 'EXPERT' }]
      })

      expect(await castFirstRound(aFight({ enemy }))).toEqual([`${ENEMY_HERO} casts 'Bloodlust'.`])
    })
  })

  describe('a spell already on', () => {
    // Power 5: Bloodlust lasts 5 rounds.
    test('given the Swordsmen still have Bloodlust when the next round comes then Valeska casts nothing more', async () => {
      const enemy = aBlueCaster({ knownSpells: ['BLOODLUST'], power: 5 })
      const { user } = await startBattle(aFight({ enemy }))
      await waitMs(1000)

      await playOnToNextRound(user)

      expect(castsBy(ENEMY_HERO)).toHaveLength(1)
    })
  })

  describe('a spell that adds up', () => {
    test("given the hero's Pikemen are already under Disrupting Ray when the next round comes then Valeska casts it on them again", async () => {
      const enemy = aBlueCaster({ knownSpells: ['DISRUPTING_RAY'] })
      const { user } = await startBattle(aFight({ hero: aPlayersHero([pikemen(50)]), enemy }))
      await waitMs(1000)

      await playOnToNextRound(user)

      expect(castsBy(ENEMY_HERO)).toEqual([
        `${ENEMY_HERO} casts 'Disrupting Ray' on the Pikemen.`,
        `${ENEMY_HERO} casts 'Disrupting Ray' on the Pikemen.`
      ])
    })
  })

  describe('a spell the computer never casts', () => {
    test('given Valeska knows only Teleport when the Swordsmen take their turn then she casts nothing', async () => {
      const enemy = aBlueCaster({ knownSpells: ['TELEPORT'] })

      expect(await castFirstRound(aFight({ enemy }))).toEqual([])
    })
  })

  describe('spell points', () => {
    test('when Valeska has cast Bloodlust then her spell points are 5 fewer', async () => {
      const { user } = await startBattle(
        aFight({ enemy: aBlueCaster({ knownSpells: ['BLOODLUST'] }) })
      )
      await waitMs(1000)

      expect(await readEnemySpellPoints(user)).toBe('Spell Points 15/20')
    })

    test('given Valeska has cast Bloodlust when the page reloads then her spell points are still 5 fewer', async () => {
      const eventLog = createMemoryEventLog()
      const scenario = aFight({ enemy: aBlueCaster({ knownSpells: ['BLOODLUST'] }) })
      await startBattle(scenario, { eventLog })
      await waitMs(1000)
      const { user } = await reloadBattle(scenario, { eventLog })

      expect(await readEnemySpellPoints(user)).toBe('Spell Points 15/20')
    })
  })

  describe('auto combat', () => {
    test("given the hero knows Bloodlust when Auto combat plays the hero's turn then the hero casts it on the Pikemen", async () => {
      const hero = aPlayersHero()
        .withPrimarySkills({ attack: 0, defense: 0, power: 1, knowledge: 2 })
        .withSpellBook(true)
        .withSpells(['BLOODLUST'])
      const { user } = await startBattle(aFight({ hero, enemy: aBlueCaster({ knownSpells: [] }) }))

      await user.click(getBattleButton('Auto combat'))
      await waitMs(1000)

      expect(castsBy('Lord Haart')[0]).toBe("Lord Haart casts 'Bloodlust' on the Pikemen.")
    })
  })

  describe('control spells', () => {
    const castFirstRound = async (fight) => {
      await startBattle(fight)
      await waitMs(1000)
      return castsBy(ENEMY_HERO)
    }

    const aCastingPlayersHero = (army, knownSpells) =>
      aPlayersHero(army)
        .withPrimarySkills({ attack: 0, defense: 0, power: 5, knowledge: 2 })
        .withSpellBook(true)
        .withSpells(knownSpells)

    const findStack = (name) => readBattleStacks().find(({ stack }) => stack.startsWith(name))

    test('given the hero has 2 Pikemen and 20 Archers when Valeska knows Blind then she blinds the Archers, whose attack is worth the most', async () => {
      const enemy = aBlueCaster({ knownSpells: ['BLIND'] })
      const hero = aPlayersHero([pikemen(2), archers(20)])

      expect(await castFirstRound(aFight({ hero, enemy }))).toEqual([
        `${ENEMY_HERO} casts 'Blind' on the Archers.`
      ])
    })

    test('given the Pikemen are still blind when the next round comes then Valeska casts nothing more', async () => {
      const enemy = aBlueCaster({ knownSpells: ['BLIND'], power: 5 })
      const { user } = await startBattle(aFight({ enemy }))
      await waitMs(1000)

      await playOnToNextRound(user)

      expect(castsBy(ENEMY_HERO)).toHaveLength(1)
    })

    test('given the hero has Pikemen and Archers when Valeska knows Forgetfulness then she casts it on the Archers', async () => {
      const enemy = aBlueCaster({ knownSpells: ['FORGETFULNESS'] })
      const hero = aPlayersHero([pikemen(10), archers(10)])

      expect(await castFirstRound(aFight({ hero, enemy }))).toEqual([
        `${ENEMY_HERO} casts 'Forgetfulness' on the Archers.`
      ])
    })

    test("given the Archers are within Hypnotize's health limit when Valeska hypnotizes them then they shoot the hero's Pikemen", async () => {
      const enemy = aBlueCaster({ knownSpells: ['HYPNOTIZE'], power: 10 })
      const hero = aPlayersHero([archers(20), pikemen(10)])
      const { user } = await startBattle(aFight({ hero, enemy }))
      await waitMs(1000)

      await playOnToNextRound(user)

      expect(castsBy(ENEMY_HERO)[0]).toBe(`${ENEMY_HERO} casts 'Hypnotize' on the Archers.`)
      expect(findStack('Pikemen').stack).not.toBe('Pikemen 10')
    })

    test("given three of the hero's stacks stand side by side when Valeska knows Advanced Berserk then she casts it on them and they attack each other", async () => {
      const enemy = aBlueCaster({
        knownSpells: ['BERSERK'],
        secondarySkills: [{ skill: 'FIRE_MAGIC', level: 'ADVANCED' }]
      })
      const hero = aPlayersHero(Array.from({ length: 7 }, () => pikemen(20)))
      const { user } = await startBattle(aFight({ hero, enemy }))
      await waitMs(1000)

      await defendUntilAttacked(user, 'Pikemen')

      expect(castsBy(ENEMY_HERO)[0]).toBe(`${ENEMY_HERO} casts 'Berserk'.`)
      expect(readStackNames().filter((name) => name.startsWith('Pikemen'))).not.toEqual(
        Array.from({ length: 7 }, () => 'Pikemen 20')
      )
    })

    test('given the hero has only one stack when Valeska knows Berserk then she casts nothing', async () => {
      const enemy = aBlueCaster({ knownSpells: ['BERSERK'] })

      expect(await castFirstRound(aFight({ enemy }))).toEqual([])
    })

    test('given the hero has slowed the Swordsmen when Valeska knows Dispel then she dispels the Swordsmen', async () => {
      const enemy = aBlueCaster({ knownSpells: ['DISPEL'] })
      const hero = aCastingPlayersHero([pikemen(10)], ['SLOW'])
      const { user } = await startBattle(aFight({ hero, enemy }))
      await waitMs(1000)

      await castSpellAt(user, 'Slow', findStack('Swordsmen'))
      await playOnToNextRound(user)

      expect(castsBy(ENEMY_HERO)).toEqual([`${ENEMY_HERO} casts 'Dispel' on the Swordsmen.`])
    })

    test("given the hero's Pikemen have Bloodlust when Valeska knows Dispel with Advanced Water Magic then she dispels the Pikemen", async () => {
      const enemy = aBlueCaster({
        knownSpells: ['DISPEL'],
        secondarySkills: [{ skill: 'WATER_MAGIC', level: 'ADVANCED' }]
      })
      const hero = aCastingPlayersHero([pikemen(50)], ['BLOODLUST'])
      const { user } = await startBattle(aFight({ hero, enemy }))
      await waitMs(1000)

      await castSpellAt(user, 'Bloodlust', findStack('Pikemen'))
      await playOnToNextRound(user)

      expect(castsBy(ENEMY_HERO)).toEqual([`${ENEMY_HERO} casts 'Dispel' on the Pikemen.`])
    })

    test('given the hero has Archers when Valeska knows Tiny Bolt and Blind then she casts Blind, worth more', async () => {
      const enemy = aBlueCaster({ knownSpells: ['TINY_BOLT', 'BLIND'] })
      const hero = aPlayersHero([archers(20)])

      const [firstCast] = await castFirstRound(aFight({ hero, enemy }))

      expect(firstCast).toBe(`${ENEMY_HERO} casts 'Blind' on the Archers.`)
    })
  })
  describe('healing and raising', () => {
    const aHurlingPlayersHero = (army) =>
      aPlayersHero(army)
        .withPrimarySkills({ attack: 0, defense: 0, power: 1, knowledge: 2 })
        .withSpellBook(true)
        .withSpells(['HUGE_BOLT'])

    const findStack = (name) => readBattleStacks().find(({ stack }) => stack.startsWith(name))

    const killWithHugeBolt = async (user, name) => {
      await castSpellAt(user, 'Huge Bolt', findStack(name))
      await playOnToNextRound(user)
    }

    test("given the hero's Archers hurt the Swordsmen when the Swordsmen's next turn comes then Valeska casts Cure on them", async () => {
      const enemy = aBlueCaster({ knownSpells: ['CURE'] })
      const hero = aPlayersHero([archers(10)])
      const { user } = await startBattle(aFight({ hero, enemy }))
      await waitMs(1000)

      await playOnToNextRound(user)
      await playOnToNextRound(user)
      await playOnToNextRound(user)

      expect(castsBy(ENEMY_HERO)).toEqual([`${ENEMY_HERO} casts 'Cure' on the Swordsmen.`])
    })

    test('given none of her stacks is hurt when Valeska knows only Cure then she casts nothing', async () => {
      const enemy = aBlueCaster({ knownSpells: ['CURE'] })
      await startBattle(aFight({ enemy }))
      await waitMs(1000)

      expect(castsBy(ENEMY_HERO)).toEqual([])
    })

    test('given the Swordsmen are hurt when Valeska knows Cure and Big Bolt then she casts Big Bolt at the Archers', async () => {
      const enemy = aBlueCaster({ knownSpells: ['CURE', 'BIG_BOLT'], knowledge: 3 })
      const hero = aPlayersHero([archers(30)])
      const { user } = await startBattle(aFight({ hero, enemy }))
      await waitMs(1000)

      await playOnToNextRound(user)
      await playOnToNextRound(user)

      expect(castsBy(ENEMY_HERO).at(-1)).toBe(`${ENEMY_HERO} casts 'Big Bolt' on the Archers.`)
    })

    test('given Valeska has Swordsmen when she knows Clone then a second stack of Swordsmen stands beside them', async () => {
      const enemy = aBlueCaster({ knownSpells: ['CLONE'] })
      await startBattle(aFight({ enemy }))
      await waitMs(1000)

      expect(readStackNames()).toContain('Swordsmen (clone) 10')
    })

    test('given Valeska has Swordsmen and a few Pikemen when she knows Clone then she clones the Swordsmen', async () => {
      const enemy = aBlueCaster({ knownSpells: ['CLONE'], army: [pikemen(3), swordsmen(10)] })
      await startBattle(aFight({ enemy }))
      await waitMs(1000)

      expect(castsBy(ENEMY_HERO)).toEqual([`${ENEMY_HERO} casts 'Clone' on the Swordsmen.`])
    })

    test('given her Swordsmen died when Valeska knows Sacrifice then she sacrifices the Pikemen and the Swordsmen rise', async () => {
      const enemy = aBlueCaster({ knownSpells: ['SACRIFICE'], army: [swordsmen(10), pikemen(5)] })
      const hero = aHurlingPlayersHero([pikemen(10)])
      const { user } = await startBattle(aFight({ hero, enemy }))
      await waitMs(1000)

      await killWithHugeBolt(user, 'Swordsmen')

      expect(castsBy(ENEMY_HERO)).toEqual([`${ENEMY_HERO} casts 'Sacrifice' on the Swordsmen.`])
      expect(readCombatMessages().some((line) => line.endsWith('rise from the dead!'))).toBe(true)
    })

    test('given the stack to raise is worth less than the one to destroy when Valeska knows Sacrifice then she casts nothing', async () => {
      const enemy = aBlueCaster({ knownSpells: ['SACRIFICE'], army: [pikemen(10), swordsmen(10)] })
      const hero = aHurlingPlayersHero([pikemen(10)])
      const { user } = await startBattle(aFight({ hero, enemy }))
      await waitMs(1000)

      await killWithHugeBolt(user, 'Pikemen')

      expect(castsBy(ENEMY_HERO)).toEqual([])
    })

    test("given the hero's Pikemen are hurt when Auto combat plays the hero's turn then the hero casts Cure on them", async () => {
      const hero = aPlayersHero()
        .withPrimarySkills({ attack: 0, defense: 0, power: 1, knowledge: 2 })
        .withSpellBook(true)
        .withSpells(['CURE'])
      const enemy = aBlueCaster({ knownSpells: ['TINY_BOLT'] })
      const { user } = await startBattle(aFight({ hero, enemy }))
      await waitMs(1000)

      await user.click(getBattleButton('Auto combat'))
      await waitMs(1000)

      expect(castsBy('Lord Haart')[0]).toBe("Lord Haart casts 'Cure' on the Pikemen.")
    })
  })
})
