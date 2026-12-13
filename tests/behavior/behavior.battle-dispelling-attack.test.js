// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { createMemoryEventLog, waitMs } from './app.utils.js'
import {
  attackBattleHexFrom,
  castSpellAt,
  clickBattleButton,
  defendUntilAttacked,
  holdRightButtonOnBattleHex,
  readBattleEffects,
  readBattleStacks,
  readCombatMessages,
  reloadBattle,
  startBattle
} from './battle.utils.js'
import { aCaster, aFight, ENEMY_HEX, OWN_HEX, stack } from './battle-lasting-spells.fixtures.js'
import { aCreatureDefinition } from './builders.js'
import {
  readCreatureWindowSpells,
  readCreatureWindowStats,
  releaseRightButton
} from './creature-window.utils.js'

const WEAKNESS_AT_ADVANCED = { spell: 'WEAKNESS', chance: 100, rounds: 3, skill: 2 }
const WEAKNESS_AT_ADVANCED_ATTACK = -6
const WEAKNESS_AFTER_THE_FIRST_ROUND = 'Weakness 2'

const aDispeller = ({ name, weakens = false, speed = 4 }) =>
  aCreatureDefinition()
    .withName(name.slice(0, -1))
    .withNamePlural(name)
    .withSpeed(speed)
    .withHealth(20)
    .withDispelsHelpfulAfterAttack(true)
    .withSpellAfterAttack(weakens ? WEAKNESS_AT_ADVANCED : null)
    .build()

const CREATURES = {
  DISPELLER: aDispeller({ name: 'Dispellers' }),
  WEAKENER: aDispeller({ name: 'Weakeners', weakens: true }),
  FAST_DISPELLER: aDispeller({ name: 'Fast Dispellers', speed: 20 }),
  RESISTER: aCreatureDefinition()
    .withName('Resister')
    .withNamePlural('Resisters')
    .withAttack(10)
    .withHealth(20)
    .withMagicResistance(100)
    .build(),
  UNDISPELLABLE: aCreatureDefinition()
    .withName('Undispellable')
    .withNamePlural('Undispellables')
    .withHealth(20)
    .withImmuneToSpells(['DISPEL'])
    .build(),
  LEVEL_TWO_IMMUNE: aCreatureDefinition()
    .withName('Unweakened')
    .withNamePlural('Unweakened')
    .withAttack(10)
    .withHealth(20)
    .withSpellLevelImmunity(2)
    .build()
}

const CASTER = { power: 10, knowledge: 6 }
const CASTER_SPELLS = ['BLESS', 'STONE_SKIN', 'BLOODLUST', 'ANTI_MAGIC']

const aFightAgainst = (monster, { army = [stack('SWORDSMAN', 10)], count = 10 } = {}) =>
  aFight({
    hero: aCaster({ ...CASTER, army, spells: CASTER_SPELLS }),
    monster,
    count,
    creatures: CREATURES
  })

const aFightOfDispellers = ({ monster = 'PIKEMAN', count = 50, stacks = 1 } = {}) =>
  aFight({
    hero: aCaster({ ...CASTER, army: [stack('FAST_DISPELLER', 20)] }),
    monster,
    count,
    stacks,
    creatures: CREATURES
  })

const NEVER = () => 0.99
const ALWAYS = () => 0
const THE_SWORDSMEN_ACT_AGAIN_BEFORE_THE_DISPELLERS = ALWAYS

const start = (scenario, { eventLog, resistanceRandom = NEVER, moraleRandom = NEVER } = {}) =>
  startBattle(scenario, {
    eventLog,
    random: () => 0.5,
    appConfig: { abilityRandom: ALWAYS, resistanceRandom, moraleRandom }
  })

const hitsBy = (name) =>
  readCombatMessages().filter((message) => message.startsWith(`The ${name} do`))

const ROUNDS_TO_CLOSE_IN = 6

async function defendUntilHitBy(user, name, spells = []) {
  for (const spell of spells) {
    await castSpellAt(user, spell, OWN_HEX)
    await clickBattleButton(user, 'Defend')
    await waitMs(1000)
  }
  await defendUntilAttacked(user, name, { rounds: ROUNDS_TO_CLOSE_IN })
}

async function attackTheDispellersAfter(user, spell) {
  await defendUntilHitBy(user, 'Dispellers')
  const dispellers = readBattleStacks().find(({ stack }) => stack.startsWith('Dispellers'))
  await castSpellAt(user, spell, OWN_HEX)
  await attackBattleHexFrom(user, dispellers.row, dispellers.column, 'left')
}

async function readSpellsOn(user, { row, column }) {
  await holdRightButtonOnBattleHex(user, row, column)
  const spells = readCreatureWindowSpells()
  await releaseRightButton(user)
  return spells
}

async function readAttackOn(user, { row, column }) {
  await holdRightButtonOnBattleHex(user, row, column)
  const attack = readCreatureWindowStats().find((stat) => stat.startsWith('Attack'))
  await releaseRightButton(user)
  return attack
}

const spellNames = (spells) => spells.map((spell) => spell.replace(/ \d+$/, ''))

const EFFECT_CHECK_MS = 50

async function collectEffectsFor(ms) {
  const seen = []
  for (let passed = 0; passed < ms; passed += EFFECT_CHECK_MS) {
    seen.push(...readBattleEffects())
    await waitMs(EFFECT_CHECK_MS)
  }
  return seen
}

const damageOf = (line) => Number(line.match(/do (\d+) damage/)[1])

describe('battle dispelling attack behavior', () => {
  test('given the Swordsmen are Blessed and given Stone Skin when the Dispellers hit them then neither spell is on them any more', async () => {
    const { user } = await start(aFightAgainst('DISPELLER'))
    await defendUntilHitBy(user, 'Dispellers', ['Bless', 'Stone Skin'])

    expect(spellNames(await readSpellsOn(user, OWN_HEX))).toEqual([])
  })

  test('given the Swordsmen are Weakened and Blessed when the Weakeners hit them again then Weakness stays on them and Bless is gone', async () => {
    const { user } = await start(aFightAgainst('WEAKENER'))
    await defendUntilHitBy(user, 'Weakeners')

    await castSpellAt(user, 'Bless', OWN_HEX)
    await clickBattleButton(user, 'Defend')
    await waitMs(1000)

    expect(hitsBy('Weakeners')).toHaveLength(2)
    expect(spellNames(await readSpellsOn(user, OWN_HEX))).toEqual(['Weakness'])
  })

  test('given the Swordsmen have Anti-Magic when the Dispellers hit them then Anti-Magic is gone', async () => {
    const { user } = await start(aFightAgainst('DISPELLER'))
    await defendUntilHitBy(user, 'Dispellers', ['Anti-Magic'])

    expect(spellNames(await readSpellsOn(user, OWN_HEX))).toEqual([])
  })

  test("given the Swordsmen are Bloodlusted when the Dispellers attack them then the Swordsmen strike back without Bloodlust's bonus", async () => {
    const { user: bloodlustedUser } = await start(aFightAgainst('DISPELLER'))
    await defendUntilHitBy(bloodlustedUser, 'Dispellers', ['Bloodlust'])
    const strikeBackAfterBloodlust = hitsBy('Swordsmen')[0]
    const { user } = await start(aFightAgainst('DISPELLER'))
    await defendUntilHitBy(user, 'Dispellers', ['Bless'])

    expect(damageOf(strikeBackAfterBloodlust)).toBe(damageOf(hitsBy('Swordsmen')[0]))
  })

  test('given the Swordsmen are Blessed when they attack the Dispellers and are struck back then Bless is gone from the Swordsmen', async () => {
    const { user } = await start(aFightAgainst('DISPELLER', { count: 50 }), {
      moraleRandom: THE_SWORDSMEN_ACT_AGAIN_BEFORE_THE_DISPELLERS
    })

    await attackTheDispellersAfter(user, 'Bless')
    const spellsAfterTheStrikeBack = spellNames(await readSpellsOn(user, OWN_HEX))

    expect(hitsBy('Dispellers')).toHaveLength(2)
    expect(spellsAfterTheStrikeBack).toEqual([])
  })

  test("given the Dispellers' hit kills the whole stack then the log has only the damage line", async () => {
    const { user } = await start(aFightOfDispellers({ count: 1, stacks: 2 }))

    await attackBattleHexFrom(user, 3, 15, 'left')
    await waitMs(1000)

    const messages = readCombatMessages()
    expect(messages.at(-1)).toMatch(/^The Fast Dispellers do \d+ damage\. One Pikeman perishes\.$/)
  })

  test('given the Dispellers hit a stack immune to Dispel then its helpful spells are gone all the same', async () => {
    const { user } = await start(aFightAgainst('DISPELLER', { army: [stack('UNDISPELLABLE', 10)] }))
    await defendUntilHitBy(user, 'Dispellers', ['Bless'])

    expect(spellNames(await readSpellsOn(user, OWN_HEX))).toEqual([])
  })

  test('given the Dispellers hit Resisters then resistance does not stop the dispelling', async () => {
    const { user } = await start(aFightAgainst('DISPELLER', { army: [stack('RESISTER', 10)] }), {
      resistanceRandom: ALWAYS
    })
    await defendUntilHitBy(user, 'Dispellers', ['Bless'])

    expect(spellNames(await readSpellsOn(user, OWN_HEX))).toEqual([])
  })

  test('given the Dispellers took Bless off the Swordsmen when the page reloads then Bless is still gone', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = aFightAgainst('DISPELLER')
    const { user } = await start(scenario, { eventLog })
    await defendUntilHitBy(user, 'Dispellers', ['Bless'])

    const { user: reloadedUser } = await reloadBattle(scenario, { eventLog })

    expect(spellNames(await readSpellsOn(reloadedUser, OWN_HEX))).toEqual([])
  })

  test('given the Weakeners hit the Swordsmen then the Swordsmen have Weakness for three rounds and their Attack is lower by the spell amount', async () => {
    const { user } = await start(aFightAgainst('WEAKENER'))
    const attackBefore = await readAttackOn(user, OWN_HEX)

    await defendUntilHitBy(user, 'Weakeners')

    expect(await readSpellsOn(user, OWN_HEX)).toEqual([WEAKNESS_AFTER_THE_FIRST_ROUND])
    const [, base, before] = attackBefore.match(/Attack (\d+) \((\d+)\)/)
    expect(await readAttackOn(user, OWN_HEX)).toBe(
      `Attack ${base} (${Number(before) + WEAKNESS_AT_ADVANCED_ATTACK})`
    )
  })

  test('given the Weakeners hit Resisters when the resistance roll succeeds then they get no Weakness', async () => {
    const { user } = await start(aFightAgainst('WEAKENER', { army: [stack('RESISTER', 10)] }), {
      resistanceRandom: ALWAYS
    })

    await defendUntilHitBy(user, 'Weakeners')

    expect(await readSpellsOn(user, OWN_HEX)).toEqual([])
  })

  test('given the Weakeners hit a stack immune to level 2 spells then it gets no Weakness', async () => {
    const { user } = await start(
      aFightAgainst('WEAKENER', { army: [stack('LEVEL_TWO_IMMUNE', 10)] })
    )

    await defendUntilHitBy(user, 'Weakeners')

    expect(await readSpellsOn(user, OWN_HEX)).toEqual([])
  })

  test('given the Weakeners hit the Swordsmen then the log has no line for the Weakness after the damage line', async () => {
    const { user } = await start(aFightAgainst('WEAKENER'))

    await defendUntilHitBy(user, 'Weakeners')

    const messages = readCombatMessages()
    const damageLine = messages.indexOf(hitsBy('Weakeners')[0])
    expect(messages[damageLine + 1]).toMatch(/^The Swordsmen do/)
  })

  test('given the Weakeners weakened the Swordsmen when the page reloads then the Swordsmen still have Weakness', async () => {
    const eventLog = createMemoryEventLog()
    const scenario = aFightAgainst('WEAKENER')
    const { user } = await start(scenario, { eventLog })
    await defendUntilHitBy(user, 'Weakeners')

    const { user: reloadedUser } = await reloadBattle(scenario, { eventLog })

    expect(await readSpellsOn(reloadedUser, OWN_HEX)).toEqual([WEAKNESS_AFTER_THE_FIRST_ROUND])
  })

  test('given the Dispellers hit the Pikemen then a flash of Dispel shows over the Pikemen', async () => {
    const { user } = await start(aFightOfDispellers())

    await attackBattleHexFrom(user, ENEMY_HEX.row, ENEMY_HEX.column, 'left')
    const effects = await collectEffectsFor(1000)

    expect(effects).toContainEqual({ effect: 'Dispel', ...ENEMY_HEX })
  })
})
