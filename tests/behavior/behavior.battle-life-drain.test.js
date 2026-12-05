// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { createMemoryEventLog, waitMs } from './app.utils.js'
import {
  attackBattleHexFrom,
  castSpellAt,
  defendUntilAttacked,
  holdRightButtonOnBattleHex,
  readBattleEffects,
  readBattleStacks,
  readCombatMessages,
  reloadBattle,
  startBattle
} from './battle.utils.js'
import { aCaster, aFight, ENEMY_HEX, stack } from './battle-lasting-spells.fixtures.js'
import { aCreatureDefinition } from './builders.js'
import {
  readCreatureWindowCount,
  readCreatureWindowStats,
  releaseRightButton
} from './creature-window.utils.js'

const HERO_BONUS = 2
const WOUND = 30
const VICTIMS = 10
const MAGIC_ARROW_AT_POWER_2 = 30
const RAIDER_HIT = 1

const aLeech = ({ health, damage, speed = 10 }) =>
  aCreatureDefinition()
    .withName('Leech')
    .withNamePlural('Leeches')
    .withAttack(HERO_BONUS)
    .withDefense(HERO_BONUS)
    .withDamage({ min: damage, max: damage })
    .withHealth(health)
    .withSpeed(speed)
    .withAbilities(['flying', 'noRetaliation'])
    .withLifeDrain(100)
    .build()

const aVictim = ({
  name = 'Victim',
  health = 100,
  wounds = WOUND / VICTIMS,
  abilities = [],
  fireShieldPercent = 0
} = {}) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withAttack(0)
    .withDefense(0)
    .withDamage({ min: wounds, max: wounds })
    .withHealth(health)
    .withSpeed(20)
    .withAbilities(['noRetaliation', 'neutralMorale', ...abilities])
    .withFireShieldPercent(fireShieldPercent)
    .build()

const CREATURES = {
  LEECH: aLeech({ health: 50, damage: 10 }),
  SMALL_LEECH: aLeech({ health: 10, damage: 10 }),
  WEAK_LEECH: aLeech({ health: 10, damage: 5 }),
  STRONG_LEECH: aLeech({ health: 10, damage: 40 }),
  SLOW_LEECH: aLeech({ health: 50, damage: 20, speed: 3 }),
  VICTIM: aVictim(),
  TINY: aVictim({ name: 'Tiny', health: 5, wounds: WOUND }),
  GHOUL: aVictim({ name: 'Ghoul', abilities: ['undead'] }),
  STATUE: aVictim({ name: 'Statue', abilities: ['nonLiving'] }),
  EMBER: aVictim({ name: 'Ember', fireShieldPercent: 50 }),
  RAIDER: aCreatureDefinition()
    .withName('Raider')
    .withNamePlural('Raiders')
    .withDamage({ min: RAIDER_HIT, max: RAIDER_HIT })
    .withHealth(100)
    .withSpeed(20)
    .build()
}

const aDrainFight = ({ leech = 'LEECH', leeches = 3, victim = 'VICTIM', victims = VICTIMS } = {}) =>
  aFight({
    hero: aCaster({ spells: ['MAGIC_ARROW'], army: [stack(victim, victims)] }),
    monster: leech,
    count: leeches,
    creatures: CREATURES
  })

const hexOf = (name) => readBattleStacks().find(({ stack: shown }) => shown.startsWith(name))

async function readFromCreatureWindow(user, name, read) {
  const { row, column } = hexOf(name)
  await holdRightButtonOnBattleHex(user, row, column)
  const value = read()
  await releaseRightButton(user)
  return value
}

const readHealthLeftOf = (user, name) =>
  readFromCreatureWindow(user, name, () =>
    readCreatureWindowStats().find((stat) => stat.startsWith('Health Left'))
  )

const readCountOf = (user, name) => readFromCreatureWindow(user, name, readCreatureWindowCount)

const drainLines = () => readCombatMessages().filter((message) => message.includes(' life from '))

async function woundTheLeeches(user) {
  await attackBattleHexFrom(user, ENEMY_HEX.row, ENEMY_HEX.column, 'left')
  await waitMs(3000)
}

async function effectsSeenWhile(action) {
  const seen = new Set()
  const done = action()
  for (let step = 0; step < 40; step += 1) {
    await waitMs(100)
    for (const { effect } of readBattleEffects()) {
      seen.add(effect)
    }
  }
  await done
  return [...seen]
}

describe('battle life drain behavior', () => {
  test('given a wounded draining stack when it strikes a living stack then its top creature is healed by the damage dealt', async () => {
    const { user } = await startBattle(aDrainFight())

    await woundTheLeeches(user)

    expect(await readHealthLeftOf(user, 'Leech')).toBe('Health Left 50')
  })

  test('given a draining stack that lost creatures when it strikes then the drain brings dead ones back', async () => {
    const { user } = await startBattle(aDrainFight({ leech: 'SMALL_LEECH', leeches: 5 }))

    await woundTheLeeches(user)

    expect(await readCountOf(user, 'Leech')).toBe('4')
  })

  test('given a draining stack drains more than it lost when it strikes then it rises only up to the count it started the battle with', async () => {
    const { user } = await startBattle(aDrainFight({ leech: 'STRONG_LEECH', leeches: 5 }))

    await woundTheLeeches(user)

    expect(await readCountOf(user, 'Leech')).toBe('5')
    expect(await readHealthLeftOf(user, 'Leech')).toBe('Health Left 10')
  })

  test('given the struck stack has less health left than the damage when the drainers kill it then they drain only the health it had', async () => {
    const { user } = await startBattle(aDrainFight({ victim: 'TINY', victims: 1 }))

    await woundTheLeeches(user)

    expect(drainLines()).toEqual(['The Leeches drain 5 life from the Tiny.'])
  })

  test('given the struck stack is undead when the drainers strike it then nothing is drained', async () => {
    const { user } = await startBattle(aDrainFight({ victim: 'GHOUL' }))

    await woundTheLeeches(user)

    expect(drainLines()).toEqual([])
    expect(await readHealthLeftOf(user, 'Leech')).toBe(`Health Left ${50 - WOUND}`)
  })

  test('given the struck stack is not living when the drainers strike it then nothing is drained', async () => {
    const { user } = await startBattle(aDrainFight({ victim: 'STATUE' }))

    await woundTheLeeches(user)

    expect(drainLines()).toEqual([])
    expect(await readHealthLeftOf(user, 'Leech')).toBe(`Health Left ${50 - WOUND}`)
  })

  test('given a draining stack at full health when it strikes then nothing is drained and no animation shows', async () => {
    const { user } = await startBattle(aDrainFight())

    const effects = await effectsSeenWhile(() => defendUntilAttacked(user, 'Leech'))

    expect(drainLines()).toEqual([])
    expect(effects).not.toContain('Life drain')
  })

  test('given one drainer when it drains then the log says it drains the life from the struck stack', async () => {
    const { user } = await startBattle(aDrainFight({ leeches: 1 }))

    await woundTheLeeches(user)

    expect(drainLines()).toEqual(['The Leech drains 10 life from the Victims.'])
  })

  test('given several drainers when one rises from the drain then the log says so on the same line', async () => {
    const { user } = await startBattle(aDrainFight({ leech: 'WEAK_LEECH', leeches: 5 }))

    await woundTheLeeches(user)

    expect(drainLines()).toEqual([
      'The Leeches drain 10 life from the Victims and one rises from the dead.'
    ])
  })

  test('given several drainers rise from the drain then the log counts them', async () => {
    const { user } = await startBattle(aDrainFight({ leech: 'SMALL_LEECH', leeches: 5 }))

    await woundTheLeeches(user)

    expect(drainLines()).toEqual([
      'The Leeches drain 20 life from the Victims and 2 rise from the dead.'
    ])
  })

  test('given a wounded draining stack when it drains then the drain animation plays on it', async () => {
    const { user } = await startBattle(aDrainFight())

    const effects = await effectsSeenWhile(() => woundTheLeeches(user))

    expect(effects).toContain('Life drain')
  })

  test('given a wounded draining stack when it strikes back at an attacker then it drains too', async () => {
    const hero = aCaster({ spells: ['MAGIC_ARROW'], army: [stack('RAIDER', 1)] })
    const { user } = await startBattle(
      aFight({ hero, monster: 'SLOW_LEECH', count: 3, creatures: CREATURES })
    )
    await castSpellAt(user, 'Magic Arrow', ENEMY_HEX)

    await woundTheLeeches(user)

    expect(drainLines()).toEqual([
      `The Leeches drain ${MAGIC_ARROW_AT_POWER_2 + RAIDER_HIT} life from the Raider.`
    ])
  })

  test('given the struck stack has a Fire Shield when the drainers strike it then the shield burns them after the drain', async () => {
    const { user } = await startBattle(
      aDrainFight({ leech: 'SMALL_LEECH', leeches: 5, victim: 'EMBER' })
    )

    await woundTheLeeches(user)

    expect(readCombatMessages().slice(-3)).toEqual([
      'The Leeches do 20 damage.',
      'The Leeches drain 20 life from the Embers and 2 rise from the dead.',
      'The Fire Shield does 10 damage. One Leech perishes.'
    ])
    expect(await readCountOf(user, 'Leech')).toBe('3')
  })

  test('given a stack healed by its drain when the page reloads then it is still healed', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = aDrainFight({ leech: 'SMALL_LEECH', leeches: 5 })
    const { user } = await startBattle(scenario, { eventLog })
    await woundTheLeeches(user)

    await reloadBattle(scenario, { eventLog })

    expect(await readCountOf(user, 'Leech')).toBe('4')
  })
})
