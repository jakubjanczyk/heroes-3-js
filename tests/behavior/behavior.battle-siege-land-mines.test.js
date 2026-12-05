// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'

import { confirmTileClickByDispatch } from './adventure-map.utils.js'
import { clickEndTurn } from './adventure-panels.utils.js'
import {
  createMemoryEventLog,
  readGameData,
  setupMovementBehaviorApp,
  waitMs
} from './app.utils.js'
import {
  attackBattleHexFrom,
  castSpellAt,
  clickBattleButton,
  clickBattleHex,
  LOWEST_ROLLS,
  moveActiveStackTo,
  pickSpell,
  readBattleMoat,
  readBattleStacks,
  readCombatMessages
} from './battle.utils.js'
import {
  aCreatureDefinition,
  aHero,
  aMoat,
  anArtifactDefinition,
  aScenario,
  aTown,
  aTownDefinition
} from './builders.js'

const aCreature = (name) =>
  aCreatureDefinition()
    .withName(name)
    .withNamePlural(`${name}s`)
    .withAttack(0)
    .withDefense(0)
    .withDamage({ min: 1, max: 1 })
    .withAiValue(1)

const aWader = () => aCreature('Wader').withHealth(10).withSpeed(20)
const WADER = aWader().build()
const FLYER = aCreature('Flyer').withHealth(10).withSpeed(20).withAbilities(['flying']).build()
const SNAIL = aCreature('Snail').withHealth(1000).withSpeed(2).build()
const SLUG = aCreature('Slug').withHealth(1000).withSpeed(1).build()
const BRUTE = aCreature('Brute').withHealth(1000).withSpeed(1).withAiValue(100000).build()
const GATEKEEPER = aCreature('Gatekeeper').withHealth(1000).withSpeed(1).withAiValue(1000).build()
const RAIDER = aCreature('Raider').withHealth(10).withSpeed(20).withAiValue(1000).build()
const FOLLOWER = aCreature('Follower').withHealth(10).withSpeed(19).build()

const TOWER = 'TOWER'

const LAND_MINES = aMoat()
  .withName('Land Mine')
  .withDamage(150)
  .withDefensePenalty(0)
  .withStopsWalkers(false)
  .withHitsAsTurnStarts(false)
  .withAffects(['attacker'])
  .withHiddenFromAttacker(true)
  .withGoesOffOnce(true)
  .withHeroDamage({
    schools: ['FIRE'],
    level: 3,
    damage: { base: [25, 25, 50, 100], perPower: 10 }
  })
  .build()

const definitionsWith = (monsters) => ({
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  resources: readGameData('resources.json'),
  monsters: {
    ...readGameData('monsters.json'),
    WADER,
    FLYER,
    SNAIL,
    SLUG,
    BRUTE,
    GATEKEEPER,
    FOLLOWER,
    ...monsters
  },
  spells: readGameData('spells.json'),
  heroes: readGameData('heroes.json'),
  towns: { [TOWER]: aTownDefinition().withName('Tower').withMoat(LAND_MINES).build() },
  buildings: readGameData('buildings.json'),
  tavern: readGameData('tavern.json'),
  artifacts: {
    FIRE_ORB: anArtifactDefinition()
      .withName('Fire Orb')
      .withSlot('MISC')
      .withSpellDamagePercent({ FIRE: 50 })
      .build()
  }
})

const stack = (creature, count = 1) => ({ creature, count })

const CITADEL = ['FORT', 'CITADEL']

const NO_SKILLS = { attack: 0, defense: 0, power: 1, knowledge: 1 }

const MINES = [
  { row: 1, column: 11 },
  { row: 2, column: 11 },
  { row: 3, column: 10 },
  { row: 4, column: 10 },
  { row: 5, column: 9 },
  { row: 7, column: 9 },
  { row: 8, column: 10 },
  { row: 9, column: 10 },
  { row: 10, column: 11 },
  { row: 11, column: 11 }
]

const ON_A_MINE = { row: 5, column: 9 }
const WADERS_START = { row: 3, column: 1 }
const BEHIND_THE_WALLS = { row: 2, column: 13 }
const WHERE_THE_UPPER_WALL_WAS = { row: 2, column: 12 }

const MINE_HIT = (damage, killed, name) =>
  `The Land Mine does ${damage} damage. ${killed} ${name} perish.`

const UPPER_WALL_DESTROYED = [0, 0, 0.9]

function catapultRolls(values = []) {
  const rolls = [...values]
  return () => rolls.shift() ?? 0
}

const setupApp = (scenario, { catapult, eventLog } = {}) =>
  setupMovementBehaviorApp({
    loadGameOptions: scenario.build(),
    eventLog,
    appConfig: {
      random: LOWEST_ROLLS,
      catapultRandom: catapultRolls(catapult),
      interactionModalTransitionMs: 0
    }
  })

const TOWN_ENTRANCE = { x: 4, y: 3 }

const anAttacker = (army) =>
  aHero()
    .withPrimarySkills({ ...NO_SKILLS, knowledge: 2 })
    .withSecondarySkills([{ skill: 'WATER_MAGIC', level: 'BASIC' }])
    .withSpellBook(true)
    .withSpells(['PROTECTION_FROM_FIRE', 'TELEPORT'])
    .withArmy(army)
    .at(4, 5)

const aDefendingHero = ({ power, secondarySkills = [], artifacts = [] }) =>
  aHero()
    .withId('hero-2')
    .withName('Valeska')
    .ownedBy('blue')
    .withPrimarySkills({ ...NO_SKILLS, power })
    .withSecondarySkills(secondarySkills)
    .withArtifacts(artifacts)
    .withArmy([stack('SLUG')])
    .at(TOWN_ENTRANCE.x, TOWN_ENTRANCE.y)

const anAttackScenario = ({
  army = [stack('WADER', 20), stack('SNAIL')],
  garrison = [stack('SLUG')],
  defendingHero = null,
  monsters = {}
} = {}) =>
  aScenario()
    .withSize(9, 7)
    .withEntities(
      anAttacker(army),
      ...(defendingHero ? [defendingHero] : []),
      aTown()
        .withType(TOWER)
        .named('Cloudspire')
        .ownedBy('blue')
        .withBuildings(CITADEL)
        .withGarrison(defendingHero ? [] : garrison)
        .at(TOWN_ENTRANCE.x, TOWN_ENTRANCE.y)
    )
    .withDefinitions(definitionsWith(monsters))

async function attackTown(scenario, options) {
  const app = await setupApp(scenario, options)
  confirmTileClickByDispatch(TOWN_ENTRANCE.x, TOWN_ENTRANCE.y)
  await waitMs()
  return app
}

const COMPUTER_TURN_MS = 2000
const PLAYERS_GATE = { x: 20, y: 2 }

const aDefenceScenario = ({ garrison, blueArmy, monsters = {} }) =>
  aScenario()
    .withSize(30, 6)
    .withRockAround(2, 5)
    .withEntities(
      aHero()
        .withId('hero-5')
        .withArmy([stack('SNAIL')])
        .at(2, 5),
      aTown()
        .withId('town-1')
        .withType(TOWER)
        .named('Whitemoon')
        .ownedByPlayer()
        .withBuildings(CITADEL)
        .withGarrison(garrison)
        .at(PLAYERS_GATE.x, PLAYERS_GATE.y),
      aHero()
        .withId('hero-2')
        .withName('Valeska')
        .ownedBy('blue')
        .withPrimarySkills(NO_SKILLS)
        .withArmy(blueArmy)
        .at(20, 5)
    )
    .withDefinitions(definitionsWith(monsters))

async function defendAgainstBlue(scenario, options) {
  const app = await setupApp(scenario, options)
  await clickEndTurn(app.user)
  await waitMs(COMPUTER_TURN_MS)
  return app
}

async function moveAndWait(user, { row, column }) {
  await moveActiveStackTo(user, row, column)
  await waitMs(1000)
}

async function defendAndWait(user) {
  await clickBattleButton(user, 'Defend')
  await waitMs(1000)
}

async function defendUntilTheGatekeeperIsInTheGate(user) {
  for (let turn = 0; turn < 14 && !isInTheGate(); turn += 1) {
    await defendAndWait(user)
  }
}

const isInTheGate = () =>
  readBattleStacks().some(
    ({ stack, row, column }) => stack.startsWith('Gatekeeper') && row === 6 && column === 10
  )

const stackAt = (name) => {
  const {
    stack: found,
    row,
    column
  } = readBattleStacks().find(({ stack: each }) => each.startsWith(name))
  return { stack: found, row, column }
}

const mineLines = () => readCombatMessages().filter((line) => line.startsWith('The Land Mine'))

async function wadersOnAMine(scenarioOptions, options) {
  const app = await attackTown(anAttackScenario(scenarioOptions), options)
  await moveAndWait(app.user, ON_A_MINE)
  return app
}

const throughTheGap = (scenarioOptions) =>
  attackTown(anAttackScenario(scenarioOptions), { catapult: UPPER_WALL_DESTROYED })

describe('siege land mines behavior', () => {
  describe('which battles have them', () => {
    test('a Tower town with a Citadel has land mines, and the attacking player sees none drawn', async () => {
      await wadersOnAMine()

      expect(readBattleMoat()).toEqual([])
      expect(mineLines()).toEqual([MINE_HIT(150, 15, 'Waders')])
    })

    test('the player defending a Tower town with a Citadel sees the mines drawn on the ten hexes in front of the walls', async () => {
      await defendAgainstBlue(
        aDefenceScenario({ garrison: [stack('SLUG')], blueArmy: [stack('BRUTE')] })
      )

      expect(readBattleMoat()).toEqual(MINES)
    })
  })

  describe('walking onto them', () => {
    test("the attacker's walking stack walks on past the mines, taking 150 damage from each one it steps on, and the log says how many perish", async () => {
      const { user } = await throughTheGap({ army: [stack('WADER', 40), stack('SNAIL')] })

      await moveAndWait(user, WHERE_THE_UPPER_WALL_WAS)

      expect(stackAt('Waders')).toEqual({ stack: 'Waders 10', ...WHERE_THE_UPPER_WALL_WAS })
      expect(mineLines()).toEqual([MINE_HIT(150, 15, 'Waders'), MINE_HIT(150, 15, 'Waders')])
    })

    test('a mine goes off once: a second stack walking onto the same hex keeps its count', async () => {
      const { user } = await wadersOnAMine({ army: [stack('WADER', 15), stack('FOLLOWER', 20)] })

      await moveAndWait(user, ON_A_MINE)

      expect(stackAt('Followers')).toEqual({ stack: 'Followers 20', ...ON_A_MINE })
    })

    test('a stack killed by a mine on its way stops there and does not go on', async () => {
      const { user } = await throughTheGap({ army: [stack('WADER', 15), stack('SNAIL')] })

      await moveAndWait(user, WHERE_THE_UPPER_WALL_WAS)

      const { stack: waders, row, column } = stackAt('Dead Waders')
      expect(waders).toBe('Dead Waders')
      expect(MINES).toContainEqual({ row, column })
    })

    test('a stack walking onto a mine to attack takes the damage before it strikes, and strikes with the ones left', async () => {
      const { user } = await attackTown(anAttackScenario({ garrison: [stack('GATEKEEPER')] }))
      await defendUntilTheGatekeeperIsInTheGate(user)

      await attackBattleHexFrom(user, 6, 10, 'top-left')
      await waitMs(1000)

      const messages = readCombatMessages()
      const mineHit = messages.indexOf(MINE_HIT(150, 15, 'Waders'))
      expect(messages.slice(mineHit, mineHit + 2)).toEqual([
        MINE_HIT(150, 15, 'Waders'),
        'The Waders do 5 damage.'
      ])
    })

    test('a stack killed by a mine on its way to attack does not strike', async () => {
      const { user } = await attackTown(
        anAttackScenario({
          army: [stack('WADER', 15), stack('SNAIL')],
          garrison: [stack('GATEKEEPER')]
        })
      )
      await defendUntilTheGatekeeperIsInTheGate(user)

      await attackBattleHexFrom(user, 6, 10, 'top-left')
      await waitMs(1000)

      expect(readCombatMessages().filter((line) => line.startsWith('The Wader'))).toEqual([])
    })

    test('a flying stack that flies over the mines keeps its count', async () => {
      const { user } = await attackTown(
        anAttackScenario({ army: [stack('FLYER', 20), stack('SNAIL')] })
      )

      await moveAndWait(user, BEHIND_THE_WALLS)

      expect(stackAt('Flyers')).toEqual({ stack: 'Flyers 20', ...BEHIND_THE_WALLS })
    })

    test('a flying stack landing on a mine takes the damage', async () => {
      const { user } = await attackTown(
        anAttackScenario({ army: [stack('FLYER', 20), stack('SNAIL')] })
      )

      await moveAndWait(user, ON_A_MINE)

      expect(stackAt('Flyers')).toEqual({ stack: 'Flyers 5', ...ON_A_MINE })
    })

    test('a stack standing on a used mine is not hit as its turn starts', async () => {
      const { user } = await wadersOnAMine()

      await defendAndWait(user)

      expect(stackAt('Waders')).toEqual({ stack: 'Waders 5', ...ON_A_MINE })
    })

    test("the defender's walking stack walks onto a mine unharmed, and the mine stays", async () => {
      const { user } = await defendAgainstBlue(
        aDefenceScenario({
          garrison: [stack('WADER', 20), stack('SNAIL')],
          blueArmy: [stack('BRUTE')]
        })
      )

      await moveAndWait(user, ON_A_MINE)

      expect(stackAt('Waders')).toEqual({ stack: 'Waders 20', ...ON_A_MINE })
      expect(readBattleMoat()).toEqual(MINES)
    })

    test('a stack teleported onto a mine takes the damage', async () => {
      const { user } = await attackTown(anAttackScenario())

      await pickSpell(user, 'Teleport')
      await clickBattleHex(user, WADERS_START.row, WADERS_START.column)
      await clickBattleHex(user, ON_A_MINE.row, ON_A_MINE.column)
      await waitMs()

      expect(stackAt('Waders')).toEqual({ stack: 'Waders 5', ...ON_A_MINE })
    })
  })

  describe('their damage', () => {
    const minesOf = async (defendingHero) => {
      await wadersOnAMine({ army: [stack('WADER', 30), stack('SNAIL')], defendingHero })
      return mineLines()
    }

    test('a defending hero with Power 15 and no Fire Magic makes it 175', async () => {
      expect(await minesOf(aDefendingHero({ power: 15 }))).toEqual([MINE_HIT(175, 17, 'Waders')])
    })

    test('a defending hero with Expert Fire Magic and Power 6 makes it 160', async () => {
      const hero = aDefendingHero({
        power: 6,
        secondarySkills: [{ skill: 'FIRE_MAGIC', level: 'EXPERT' }]
      })

      expect(await minesOf(hero)).toEqual([MINE_HIT(160, 16, 'Waders')])
    })

    test('a defending hero whose figure is below 150 leaves it at 150', async () => {
      expect(await minesOf(aDefendingHero({ power: 5 }))).toEqual([MINE_HIT(150, 15, 'Waders')])
    })

    test("Sorcery raises the defending hero's figure", async () => {
      const hero = aDefendingHero({
        power: 20,
        secondarySkills: [{ skill: 'SORCERY', level: 'BASIC' }]
      })

      expect(await minesOf(hero)).toEqual([MINE_HIT(236, 23, 'Waders')])
    })

    test("a Fire Orb worn by the defending hero raises the hero's figure by half", async () => {
      const hero = aDefendingHero({ power: 15, artifacts: ['FIRE_ORB'] })

      expect(await minesOf(hero)).toEqual([MINE_HIT(262, 26, 'Waders')])
    })

    test('a creature that takes half the damage of spells takes half', async () => {
      await wadersOnAMine({ monsters: { WADER: aWader().withSpellDamageReduction(50).build() } })

      expect(mineLines()).toEqual([MINE_HIT(75, 7, 'Waders')])
    })

    test('a stack under Protection from Fire takes less', async () => {
      const { user } = await attackTown(anAttackScenario())
      await castSpellAt(user, 'Protection from Fire', WADERS_START)
      await waitMs()

      await moveAndWait(user, ON_A_MINE)

      expect(mineLines()).toEqual([MINE_HIT(105, 10, 'Waders')])
    })

    test('a creature immune to Fire takes nothing, and the mine still goes off for the next stack', async () => {
      const { user } = await throughTheGap({
        army: [stack('WADER', 20), stack('FOLLOWER', 20)],
        monsters: { WADER: aWader().withSpellSchoolImmunity(['FIRE']).build() }
      })
      await moveAndWait(user, WHERE_THE_UPPER_WALL_WAS)

      await moveAndWait(user, ON_A_MINE)

      expect(stackAt('Waders')).toEqual({ stack: 'Waders 20', ...WHERE_THE_UPPER_WALL_WAS })
      expect(mineLines()).toEqual([MINE_HIT(150, 15, 'Followers')])
    })

    test('a creature immune to level 1–3 spells takes nothing', async () => {
      await wadersOnAMine({ monsters: { WADER: aWader().withSpellLevelImmunity(3).build() } })

      expect(stackAt('Waders')).toEqual({ stack: 'Waders 20', ...ON_A_MINE })
    })
  })

  describe('reload', () => {
    test("after a reload the stack's count is as the mine left it, and a stack walking onto that hex keeps its count", async () => {
      const eventLog = createMemoryEventLog()
      const scenario = anAttackScenario({ army: [stack('WADER', 15), stack('FOLLOWER', 20)] })
      const { user } = await attackTown(scenario, { eventLog })
      await moveAndWait(user, ON_A_MINE)

      const reloaded = await setupApp(scenario, { eventLog })
      await waitMs(1000)
      await moveAndWait(reloaded.user, ON_A_MINE)

      expect(stackAt('Followers')).toEqual({ stack: 'Followers 20', ...ON_A_MINE })
    })
  })

  describe('the computer', () => {
    test("blue's stack attacking the player's Tower town walks over a mine without stopping and takes its damage", async () => {
      const { user } = await defendAgainstBlue(
        aDefenceScenario({
          garrison: [stack('SLUG')],
          blueArmy: [stack('RAIDER', 100)],
          monsters: { RAIDER }
        }),
        { catapult: UPPER_WALL_DESTROYED }
      )
      await defendAndWait(user)

      const { stack: raiders, row, column } = stackAt('Raiders')
      expect(raiders).toBe('Raiders 40')
      expect(MINES).not.toContainEqual({ row, column })
    })
  })
})
