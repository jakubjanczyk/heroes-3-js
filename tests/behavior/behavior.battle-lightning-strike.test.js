// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { createMemoryEventLog, waitMs } from './app.utils.js'
import {
  attackBattleHexFrom,
  moveActiveStackTo,
  readBattleStacks,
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
import { aCreatureDefinition, aSpellDefinition } from './builders.js'

const SPELLS = {
  THUNDERBOLT: aSpellDefinition()
    .withName('Thunderbolt')
    .withLevel(2)
    .withSchools([])
    .withSpecial(true)
    .build()
}

const LIGHTNING_OF_10_PER_STRIKER = { spell: 'THUNDERBOLT', chance: 20, damagePerCreature: 10 }

const aStriker = ({ name = 'Striker', speed = 20 } = {}) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withSpeed(speed)
    .withHealth(100)
    .withSpellAfterAttack(LIGHTNING_OF_10_PER_STRIKER)
    .build()

const aTarget = (name) => aCreatureDefinition().withName(name).withNamePlural(`${name}s`)

const CREATURES = {
  STRIKER: aStriker(),
  SLOW_STRIKER: aStriker({ name: 'Slow Striker', speed: 4 }),
  ARMORED: aTarget('Armored').withDefense(60).build(),
  GOLEM: aTarget('Golem').withSpellDamageReduction(50).build(),
  GILDED: aTarget('Gilded').withSpellLevelImmunity(2).build(),
  RESISTER: aTarget('Resister').withMagicResistance(100).build()
}

const aStrikingFight = ({
  army = [stack('STRIKER', 5)],
  monster = 'PIKEMAN',
  count = 50,
  stacks = 1
} = {}) =>
  aFight({
    hero: aCaster({ army, spells: [] }),
    monster,
    count,
    stacks,
    creatures: CREATURES,
    spells: SPELLS
  })

const aFightAgainstStrikers = () =>
  aFight({
    hero: aCaster({ spells: [] }),
    monster: 'SLOW_STRIKER',
    count: 5,
    creatures: CREATURES,
    spells: SPELLS
  })

const STRIKES = () => 0.199
const MISSES = () => 0.2
const NEVER = () => 0.99
const WEAKEST_HITS = () => 0

function strikesOnce() {
  let rolled = false
  return () => {
    const roll = rolled ? 0.99 : 0.199
    rolled = true
    return roll
  }
}

const startStriking = (
  scenario,
  abilityRandom,
  { eventLog, random = WEAKEST_HITS, resistanceRandom = NEVER } = {}
) => startBattle(scenario, { eventLog, random, appConfig: { abilityRandom, resistanceRandom } })

async function attackThePikemen(user) {
  await attackBattleHexFrom(user, ENEMY_HEX.row, ENEMY_HEX.column, 'left')
  await waitMs(1000)
}

const PIKEMEN_STRUCK = 'A bolt of lightning strikes the Pikemen!'
const LIGHTNING_OF_5_STRIKERS = 'The lightning does 50 damage.'
const PIKEMAN_HEALTH = 10

const lightningLines = () =>
  readCombatMessages().filter((message) => message.startsWith('A bolt of lightning'))

const lightningDamageLine = () =>
  readCombatMessages().find((message) => message.startsWith('The lightning does'))

const hitsBy = (name) =>
  readCombatMessages().filter((message) => message.startsWith(`The ${name} do`))

const countOf = (name) => {
  const found = readBattleStacks().find(({ stack }) => stack.startsWith(`${name} `))
  return found ? Number(found.stack.match(/(\d+)/)[1]) : 0
}

describe('battle lightning strike behavior', () => {
  test('given 5 Strikers hit the Pikemen when the roll is under 20% then after the damage line the log says lightning strikes them and does 50 damage', async () => {
    const { user } = await startStriking(aStrikingFight(), STRIKES)

    await attackThePikemen(user)

    const messages = readCombatMessages()
    const damageLine = messages.findIndex((message) => message.startsWith('The Strikers do'))
    expect(messages.indexOf(PIKEMEN_STRUCK)).toBe(damageLine + 1)
    expect(messages[damageLine + 2].startsWith(LIGHTNING_OF_5_STRIKERS)).toBe(true)
  })

  test('given the bolt kills Pikemen then the log says how many perish and the count drops by them', async () => {
    const { user: missedUser } = await startStriking(aStrikingFight(), MISSES)
    await attackThePikemen(missedUser)
    const countWithoutLightning = countOf('Pikemen')
    const { user } = await startStriking(aStrikingFight(), strikesOnce())

    await attackThePikemen(user)

    const killed = 50 / PIKEMAN_HEALTH
    expect(lightningDamageLine()).toBe(`${LIGHTNING_OF_5_STRIKERS} ${killed} Pikemen perish.`)
    expect(countOf('Pikemen')).toBe(countWithoutLightning - killed)
  })

  test('given the roll is 20% then the log has no lightning line', async () => {
    const { user } = await startStriking(aStrikingFight(), MISSES)

    await attackThePikemen(user)

    expect(lightningLines()).toEqual([])
  })

  test('given the bolt kills the rest of the stack then there is no strike back', async () => {
    const { user } = await startStriking(aStrikingFight({ count: 6 }), STRIKES)

    await attackThePikemen(user)

    expect(lightningLines()).toEqual([PIKEMEN_STRUCK])
    expect(countOf('Pikemen')).toBe(0)
    expect(hitsBy('Pikemen')).toEqual([])
  })

  test('given the bolt leaves the Pikemen alive then they strike back after it', async () => {
    const { user } = await startStriking(aStrikingFight(), STRIKES)

    await attackThePikemen(user)

    const messages = readCombatMessages()
    const strikeBack = messages.findIndex((message) => message.startsWith('The Pikemen do'))
    expect(strikeBack).toBeGreaterThan(messages.indexOf(PIKEMEN_STRUCK))
  })

  test("given the Strikers' hit kills the whole stack then the log has no lightning line", async () => {
    const { user } = await startStriking(
      aStrikingFight({ army: [stack('STRIKER', 20)], count: 2, stacks: 2 }),
      STRIKES
    )

    await attackBattleHexFrom(user, 3, 15, 'left')
    await waitMs(1000)

    expect(lightningLines()).toEqual([])
  })

  test('given the Swordsmen attack the Strikers and are struck back when the roll is under 20% then lightning strikes the Swordsmen', async () => {
    const { user } = await startStriking(aFightAgainstStrikers(), strikesOnce())

    await moveActiveStackTo(user, 6, 5)
    await waitMs(1000)
    await attackBattleHexFrom(user, PIKEMEN_CLOSE_BY.row, PIKEMEN_CLOSE_BY.column, 'left')
    await waitMs(1000)

    expect(lightningLines()).toEqual(['A bolt of lightning strikes the Swordsmen!'])
  })

  test('given the target has a high Defense then the lightning still does 10 per Striker', async () => {
    const { user } = await startStriking(aStrikingFight({ monster: 'ARMORED' }), STRIKES)

    await attackThePikemen(user)

    expect(lightningDamageLine().startsWith(LIGHTNING_OF_5_STRIKERS)).toBe(true)
  })

  test('given the target takes 50% less damage from spells then the lightning does half', async () => {
    const { user } = await startStriking(aStrikingFight({ monster: 'GOLEM' }), STRIKES)

    await attackThePikemen(user)

    expect(lightningDamageLine().startsWith('The lightning does 25 damage.')).toBe(true)
  })

  test('given the target is immune to level 2 spells then no lightning strikes it', async () => {
    const { user } = await startStriking(aStrikingFight({ monster: 'GILDED' }), STRIKES)

    await attackThePikemen(user)

    expect(hitsBy('Strikers')).not.toEqual([])
    expect(lightningLines()).toEqual([])
  })

  test('given the target resists it then no lightning strikes it', async () => {
    const { user } = await startStriking(aStrikingFight({ monster: 'RESISTER' }), STRIKES, {
      resistanceRandom: () => 0
    })

    await attackThePikemen(user)

    expect(lightningLines()).toEqual([])
  })

  test('given the bolt struck when the page reloads then the Pikemen count is the same as before', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = aStrikingFight()
    const { user } = await startStriking(scenario, strikesOnce(), { eventLog })
    await attackThePikemen(user)
    const pikemen = countOf('Pikemen')

    await reloadBattle(scenario, { eventLog })

    expect(countOf('Pikemen')).toBe(pikemen)
  })
})
