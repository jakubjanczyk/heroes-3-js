// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { createMemoryEventLog, waitMs } from './app.utils.js'
import {
  attackBattleHexFrom,
  moveActiveStackTo,
  readBattleEffects,
  readCombatMessages,
  reloadBattle,
  startBattle
} from './battle.utils.js'
import {
  aCaster,
  aFight,
  ENEMY_HEX,
  PIKEMEN_CLOSE_BY,
  stack
} from './battle-lasting-spells.fixtures.js'
import { aCreatureDefinition } from './builders.js'

const HIT_OF_TEN = { min: 10, max: 10 }

// Attack 3, and the hero's +2, against the Pikemen's Defense 5: no bonus and no reduction.
const aKnight = ({ name = 'Knight', speed = 20, attack = 3 } = {}) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withSpeed(speed)
    .withAttack(attack)
    .withHealth(100)
    .withDamage(HIT_OF_TEN)
    .withDeathBlowChance(20)
    .build()

const CREATURES = {
  KNIGHT: aKnight(),
  // Attack 14 against the Swordsmen's 12 Defense and the hero's +2: no bonus and no reduction.
  SLOW_KNIGHT: aKnight({ name: 'Slow Knight', speed: 4, attack: 14 })
}

const aDeathBlowFight = ({ knights = 10, secondarySkills = [] } = {}) =>
  aFight({
    hero: aCaster({ army: [stack('KNIGHT', knights)], secondarySkills }),
    monster: 'PIKEMAN',
    count: 50,
    creatures: CREATURES
  })

const aFightAgainstKnights = () =>
  aFight({ monster: 'SLOW_KNIGHT', count: 5, creatures: CREATURES })

const DEATH_BLOW = () => 0.199
const NO_DEATH_BLOW = () => 0.2
const ALWAYS = () => 0

const startWith = (scenario, abilityRandom, { eventLog, luck = {} } = {}) =>
  startBattle(scenario, { eventLog, appConfig: { abilityRandom, ...luck } })

async function attackThePikemen(user) {
  await attackBattleHexFrom(user, ENEMY_HEX.row, ENEMY_HEX.column, 'left')
  await waitMs(1000)
}

const KNIGHTS_DOUBLE = 'The Knights do double damage!'
const TEN_KNIGHTS_HIT = 100
const TEN_KNIGHTS_HIT_DOUBLED = 200
const TEN_KNIGHTS_HIT_LUCKY_AND_DOUBLED = 300
const FIVE_KNIGHTS_STRIKE_BACK_DOUBLED = 100

const knightsHits = () =>
  readCombatMessages().filter((message) => message.startsWith('The Knights do '))

describe('battle death blow behavior', () => {
  test("given the player's Knights attack the Pikemen when the roll is under 20% then the log says they do double damage before the damage line", async () => {
    const { user } = await startWith(aDeathBlowFight(), DEATH_BLOW)

    await attackThePikemen(user)

    const messages = readCombatMessages()
    expect(messages[0]).toBe(KNIGHTS_DOUBLE)
    expect(messages[1]).toMatch(/^The Knights do \d+ damage\./)
  })

  test('given a death blow then the Knights do twice the damage of a strike without it', async () => {
    const { user } = await startWith(aDeathBlowFight(), DEATH_BLOW)

    await attackThePikemen(user)

    expect(knightsHits()[1]).toMatch(`The Knights do ${TEN_KNIGHTS_HIT_DOUBLED} damage.`)
  })

  test('given the roll is 20% then the log has no double damage line and the damage is normal', async () => {
    const { user } = await startWith(aDeathBlowFight(), NO_DEATH_BLOW)

    await attackThePikemen(user)

    expect(readCombatMessages()).not.toContain(KNIGHTS_DOUBLE)
    expect(knightsHits()[0]).toMatch(`The Knights do ${TEN_KNIGHTS_HIT} damage.`)
  })

  test('given a strike that is both lucky and a death blow then the Knights do three times their damage', async () => {
    const { user } = await startWith(
      aDeathBlowFight({ secondarySkills: [{ skill: 'LUCK', level: 'BASIC' }] }),
      DEATH_BLOW,
      { luck: { luckRandom: ALWAYS } }
    )

    await attackThePikemen(user)

    expect(knightsHits()[1]).toMatch(`The Knights do ${TEN_KNIGHTS_HIT_LUCKY_AND_DOUBLED} damage.`)
  })

  test('given the Swordsmen attack the Knights and the strike back rolls under 20% then the strike back does double damage and the log says so', async () => {
    const { user } = await startWith(aFightAgainstKnights(), DEATH_BLOW)
    await moveActiveStackTo(user, 6, 5)
    await waitMs(1000)

    await attackBattleHexFrom(user, PIKEMEN_CLOSE_BY.row, PIKEMEN_CLOSE_BY.column, 'left')
    await waitMs(1000)

    expect(readCombatMessages()).toContain('The Slow Knights do double damage!')
    expect(readCombatMessages()).toContainEqual(
      expect.stringMatching(`^The Slow Knights do ${FIVE_KNIGHTS_STRIKE_BACK_DOUBLED} damage\\.`)
    )
  })

  test('given a single Knight delivers the death blow then the log uses the singular', async () => {
    const { user } = await startWith(aDeathBlowFight({ knights: 1 }), DEATH_BLOW)

    await attackThePikemen(user)

    expect(readCombatMessages()).toContain('The Knight does double damage!')
  })

  test('given a death blow then the death blow picture shows over the Pikemen', async () => {
    const { user } = await startWith(aDeathBlowFight(), DEATH_BLOW)

    await attackBattleHexFrom(user, ENEMY_HEX.row, ENEMY_HEX.column, 'left')

    expect(readBattleEffects()).toContainEqual({ effect: 'Death blow', ...ENEMY_HEX })
  })

  test('given a death blow when the page reloads then the log still has the double damage line', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = aDeathBlowFight()
    const { user } = await startWith(scenario, DEATH_BLOW, { eventLog })
    await attackThePikemen(user)

    await reloadBattle(scenario, { eventLog })

    expect(readCombatMessages()).toContain(KNIGHTS_DOUBLE)
  })
})
