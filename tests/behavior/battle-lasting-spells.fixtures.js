import { readGameData, waitMs } from './app.utils.js'
import {
  attackBattleHexFrom,
  castSpellAt,
  clickBattleButton,
  moveActiveStackTo
} from './battle.utils.js'
import { aHero, aMonster, anArtifactDefinition, aScenario, aSpellDefinition } from './builders.js'

export const HERO = 'Lord Haart'

const aLastingSpell = ({
  name,
  schools,
  costs,
  allAtExpert = true,
  notOnUndead,
  mind,
  ...lasting
}) =>
  aSpellDefinition()
    .withName(name)
    .withNotOnUndead(notOnUndead)
    .withMind(mind)
    .withSchools(schools)
    .withCosts(costs)
    .withLasting(allAtExpert ? { ...lasting, allAtExpert } : lasting)
    .describedAs(`${name} description.`)
    .build()

const spellDefinitions = {
  HASTE: aLastingSpell({
    name: 'Haste',
    schools: ['AIR'],
    costs: [6, 5, 5, 5],
    target: 'own',
    effects: { speed: [3, 3, 5, 5] }
  }),
  SLOW: aLastingSpell({
    name: 'Slow',
    schools: ['EARTH'],
    costs: [6, 5, 5, 5],
    target: 'enemy',
    effects: { speedPercent: [-25, -25, -50, -50] }
  }),
  SHIELD: aLastingSpell({
    name: 'Shield',
    schools: ['EARTH'],
    costs: [5, 4, 4, 4],
    target: 'own',
    effects: { meleeDamageTakenPercent: [-15, -15, -30, -30] }
  }),
  STONE_SKIN: aLastingSpell({
    name: 'Stone Skin',
    schools: ['EARTH'],
    costs: [5, 4, 4, 4],
    target: 'own',
    effects: { defense: [3, 3, 6, 6] }
  }),
  BLOODLUST: aLastingSpell({
    name: 'Bloodlust',
    schools: ['FIRE'],
    costs: [5, 4, 4, 4],
    target: 'own',
    effects: { meleeAttack: [3, 3, 6, 6] }
  }),
  WEAKNESS: aLastingSpell({
    name: 'Weakness',
    schools: ['WATER'],
    costs: [8, 6, 6, 6],
    target: 'enemy',
    effects: { attack: [-3, -3, -6, -6] }
  }),
  BLESS: aLastingSpell({
    name: 'Bless',
    notOnUndead: true,
    schools: ['WATER'],
    costs: [5, 4, 4, 4],
    target: 'own',
    effects: { maximumDamage: [0, 0, 1, 1] }
  }),
  CURSE: aLastingSpell({
    name: 'Curse',
    notOnUndead: true,
    schools: ['FIRE'],
    costs: [6, 5, 5, 5],
    target: 'enemy',
    effects: { minimumDamage: [0, 0, -1, -1] }
  }),
  PRECISION: aLastingSpell({
    name: 'Precision',
    schools: ['AIR'],
    costs: [8, 6, 6, 6],
    target: 'own',
    shootersOnly: true,
    effects: { rangedAttack: [3, 3, 6, 6] }
  }),
  AIR_SHIELD: aLastingSpell({
    name: 'Air Shield',
    schools: ['AIR'],
    costs: [12, 9, 9, 9],
    target: 'own',
    effects: { rangedDamageTakenPercent: [-25, -25, -50, -50] }
  }),
  DISRUPTING_RAY: aLastingSpell({
    name: 'Disrupting Ray',
    schools: ['AIR'],
    costs: [10, 8, 8, 8],
    target: 'enemy',
    untilBattleEnds: true,
    addsUp: true,
    cannotBeRemoved: true,
    allAtExpert: false,
    effects: { defense: [-3, -3, -4, -5] }
  })
}

const moraleAndLuckSpellDefinitions = {
  FORTUNE: aLastingSpell({
    name: 'Fortune',
    schools: ['AIR'],
    costs: [7, 5, 5, 5],
    target: 'own',
    effects: { luck: [1, 1, 2, 2] }
  }),
  MIRTH: aLastingSpell({
    name: 'Mirth',
    mind: true,
    schools: ['WATER'],
    costs: [12, 9, 9, 9],
    target: 'own',
    effects: { morale: [1, 1, 2, 2] }
  }),
  SORROW: aLastingSpell({
    name: 'Sorrow',
    mind: true,
    schools: ['EARTH'],
    costs: [16, 12, 12, 12],
    target: 'enemy',
    effects: { morale: [-1, -1, -2, -2] }
  }),
  DESPAIR: aLastingSpell({
    name: 'Despair',
    schools: ['EARTH'],
    costs: [16, 12, 12, 12],
    target: 'enemy',
    effects: { morale: [-6, -6, -6, -6] }
  })
}

export const MORALE_AND_LUCK_SPELLS = Object.keys(moraleAndLuckSpellDefinitions)

const removingAndHealingSpellDefinitions = {
  DISPEL: aSpellDefinition()
    .withName('Dispel')
    .withSchools(['WATER'])
    .withCosts([5, 4, 4, 4])
    .withRemovesSpells({ targets: ['own', 'own', 'any', 'any'], allAtExpert: true })
    .withIgnoresSpellLevelImmunity(true)
    .describedAs('Dispel description.')
    .build(),
  CURE: aSpellDefinition()
    .withName('Cure')
    .withSchools(['WATER'])
    .withCosts([6, 5, 5, 5])
    .withHeals({
      target: 'own',
      allAtExpert: true,
      removesHarmfulSpells: true,
      base: [10, 10, 20, 30],
      perPower: 5
    })
    .describedAs('Cure description.')
    .build()
}

export const REMOVING_AND_HEALING_SPELLS = Object.keys(removingAndHealingSpellDefinitions)

const artifactDefinitions = {
  SPIRIT: anArtifactDefinition()
    .withName('Spirit of Oppression')
    .withSlot('MISC')
    .withCancelsInBattle(['morale'])
    .build(),
  HOURGLASS: anArtifactDefinition()
    .withName('Hourglass of the Evil Hour')
    .withSlot('MISC')
    .withCancelsInBattle(['luck'])
    .build(),
  MIND_GUARD: anArtifactDefinition()
    .withName('Mind Guard')
    .withSlot('SHIELD')
    .withBattleImmunities({ mindSpells: true })
    .build(),
  SPELL_GUARD: anArtifactDefinition()
    .withName('Spell Guard')
    .withSlot('TORSO')
    .withBattleImmunities({ spellLevel: 4 })
    .build(),
  PLAIN_SHIELD: anArtifactDefinition().withName('Plain Shield').withSlot('SHIELD').build()
}

const controlSpellDefinitions = {
  BLIND: aLastingSpell({
    name: 'Blind',
    mind: true,
    schools: ['FIRE'],
    costs: [10, 8, 8, 8],
    target: 'enemy',
    allAtExpert: false,
    castMessage: 'The %s cannot see!',
    effects: { blind: [1, 1, 1, 1], retaliationDamagePercent: [-50, -50, -75, -100] }
  }),
  FORGETFULNESS: aLastingSpell({
    name: 'Forgetfulness',
    mind: true,
    schools: ['WATER'],
    costs: [12, 9, 9, 9],
    target: 'enemy',
    shootersOnly: true,
    effects: { shotDamagePercent: [-50, -50, -100, -100] }
  }),
  FRENZY: aLastingSpell({
    name: 'Frenzy',
    mind: true,
    schools: ['FIRE'],
    costs: [16, 12, 12, 12],
    target: 'own',
    allAtExpert: false,
    untilOwnTurn: true,
    effects: { attackFromDefensePercent: [100, 100, 150, 200] }
  }),
  BERSERK: aSpellDefinition()
    .withName('Berserk')
    .withLevel(4)
    .withMind(true)
    .withSchools(['FIRE'])
    .withCosts([20, 16, 16, 16])
    .withArea([
      { from: 0, to: 0 },
      { from: 0, to: 0 },
      { from: 0, to: 1 },
      { from: 0, to: 2 }
    ])
    .withLasting({
      target: 'any',
      untilOwnAttack: true,
      endsSpells: ['HYPNOTIZE'],
      effects: { berserk: [1, 1, 1, 1] }
    })
    .describedAs('Berserk description.')
    .build(),
  HYPNOTIZE: aLastingSpell({
    name: 'Hypnotize',
    mind: true,
    schools: ['AIR'],
    costs: [18, 15, 15, 15],
    target: 'enemy',
    allAtExpert: false,
    healthLimit: { base: [10, 10, 20, 50], perPower: 25 },
    endsSpells: ['BERSERK'],
    effects: { hypnotized: [1, 1, 1, 1] }
  }),
  MAGIC_ARROW: aSpellDefinition()
    .withName('Magic Arrow')
    .withSchools(['AIR', 'EARTH', 'FIRE', 'WATER'])
    .withCosts([5, 4, 4, 4])
    .withDamage({ base: [10, 10, 20, 30], perPower: 10 })
    .describedAs('Magic Arrow description.')
    .build()
}

export const CONTROL_SPELLS = Object.keys(controlSpellDefinitions)

const protectiveSpellDefinitions = {
  SLAYER: aLastingSpell({
    name: 'Slayer',
    schools: ['FIRE'],
    costs: [16, 12, 12, 12],
    target: 'own',
    allAtExpert: false,
    effects: { attackAgainstKings: [8, 8, 8, 8], kingsReached: [1, 1, 2, 3] }
  }),
  COUNTERSTRIKE: aLastingSpell({
    name: 'Counterstrike',
    schools: ['AIR'],
    costs: [24, 20, 20, 20],
    target: 'own',
    effects: { extraRetaliations: [1, 1, 2, 2] }
  }),
  FIRE_SHIELD: aLastingSpell({
    name: 'Fire Shield',
    schools: ['FIRE'],
    costs: [16, 12, 12, 12],
    target: 'own',
    allAtExpert: false,
    raisedBySorcery: true,
    effects: { fireShieldPercent: [20, 20, 25, 30] }
  }),
  ANTI_MAGIC: aSpellDefinition()
    .withName('Anti-Magic')
    .withLevel(3)
    .withSchools(['EARTH'])
    .withCosts([15, 12, 12, 12])
    .withNotOnHypnotized(true)
    .withLasting({
      target: 'own',
      removesHarmfulSpells: true,
      effects: { spellLevelImmunity: [3, 3, 4, 5] }
    })
    .describedAs('Anti-Magic description.')
    .build()
}

export const PROTECTIVE_SPELLS = Object.keys(protectiveSpellDefinitions)

const teleportDefinitions = {
  TELEPORT: aSpellDefinition()
    .withName('Teleport')
    .withLevel(3)
    .withSchools(['WATER'])
    .withCosts([15, 12, 6, 3])
    .withTeleports({ acrossWalls: [false, false, false, true] })
    .describedAs('Teleport description.')
    .build(),
  CLONE: aSpellDefinition()
    .withName('Clone')
    .withLevel(4)
    .withSchools(['WATER'])
    .withCosts([24, 20, 20, 20])
    .withClones({ highestTier: [5, 5, 6, 7] })
    .describedAs('Clone description.')
    .build(),
  SACRIFICE: aSpellDefinition()
    .withName('Sacrifice')
    .withLevel(5)
    .withSchools(['FIRE'])
    .withCosts([25, 20, 20, 20])
    .withLivingOnly(true)
    .withSacrifices({ healthPerCreature: [3, 3, 6, 10] })
    .describedAs('Sacrifice description.')
    .build()
}

const aDamageSpell = ({ name, level, schools, costs, damage }) =>
  aSpellDefinition()
    .withName(name)
    .withLevel(level)
    .withSchools(schools)
    .withCosts(costs)
    .withDamage(damage)
    .describedAs(`${name} description.`)

const damageSpellDefinitions = {
  FIREBALL: aDamageSpell({
    name: 'Fireball',
    level: 3,
    schools: ['FIRE'],
    costs: [15, 12, 12, 12],
    damage: { base: [15, 15, 30, 60], perPower: 10 }
  })
    .withArea({ from: 0, to: 1 })
    .build(),
  ARMAGEDDON: aDamageSpell({
    name: 'Armageddon',
    level: 4,
    schools: ['FIRE'],
    costs: [24, 20, 20, 20],
    damage: { base: [30, 30, 60, 120], perPower: 50 }
  })
    .withTargets('all')
    .build(),
  CHAIN_LIGHTNING: aDamageSpell({
    name: 'Chain Lightning',
    level: 4,
    schools: ['AIR'],
    costs: [24, 20, 20, 20],
    damage: { base: [25, 25, 50, 100], perPower: 40 }
  })
    .withChain({ strikes: [4, 4, 5, 5], factor: 0.5 })
    .build()
}

export const DAMAGE_SPELLS = Object.keys(damageSpellDefinitions)

const gameDefinitions = {
  hero: readGameData('hero.json'),
  heroClasses: readGameData('hero-classes.json'),
  heroes: readGameData('heroes.json'),
  secondarySkills: readGameData('secondary-skills.json'),
  monsters: readGameData('monsters.json'),
  spells: {
    ...spellDefinitions,
    ...moraleAndLuckSpellDefinitions,
    ...removingAndHealingSpellDefinitions,
    ...controlSpellDefinitions,
    ...protectiveSpellDefinitions,
    ...teleportDefinitions,
    ...damageSpellDefinitions
  },
  artifacts: artifactDefinitions
}

const ROCK = { terrains: ['grass'], width: 1, height: 1, blocked: [0] }

// Rows and columns count from 1 on the screen and from 0 in a scenario.
const rockOn = ({ row, column }) => ({ type: 'ROCK', hex: { row: row - 1, column: column - 1 } })

export const stack = (creature, count) => ({ creature, count })

// Knowledge 2, so 20 spell points, and Power 2: a spell lasts two rounds. The hero's class gives
// its stacks +2 Attack and +2 Defense.
export const aCaster = ({
  power = 2,
  knowledge = 2,
  secondarySkills = [],
  army = [stack('SWORDSMAN', 10)],
  spells = Object.keys(spellDefinitions),
  artifacts = []
} = {}) =>
  aHero()
    .withName(HERO)
    .withPrimarySkills({ power, knowledge })
    .withSecondarySkills(secondarySkills)
    .withSpellBook(true)
    .withSpells(spells)
    .withArmy(army)
    .withArtifacts(artifacts)

// `heroes`, `creatures`, `artifacts` and `spells` add definitions to the game's; a rock stands on each hex of `rocks`.
export const aFight = ({
  hero = aCaster(),
  monster = 'PIKEMAN',
  count = 50,
  stacks = 1,
  creatures = {},
  artifacts = {},
  spells = {},
  rocks = []
} = {}) =>
  aScenario()
    .withSize(3, 2)
    .withEntities(
      hero,
      aMonster()
        .withType(monster)
        .withCount(count)
        .withStacks(stacks)
        .withBattlefieldObstacles(rocks.map(rockOn))
        .at(1, 1)
    )
    .withDefinitions({
      ...gameDefinitions,
      battleObstacles: { ROCK },
      monsters: { ...gameDefinitions.monsters, ...creatures },
      spells: { ...gameDefinitions.spells, ...spells },
      artifacts: { ...gameDefinitions.artifacts, ...artifacts }
    })

// The other side is `enemy`, a hero of another player, standing next to the hero.
export const aFightWithAHero = ({
  hero = aCaster(),
  enemy,
  heroes = {},
  creatures = {},
  artifacts = {},
  spells = {}
}) =>
  aScenario()
    .withSize(3)
    .withEntities(hero, enemy.at(1, 0))
    .withDefinitions({
      ...gameDefinitions,
      heroes: { ...gameDefinitions.heroes, ...heroes },
      monsters: { ...gameDefinitions.monsters, ...creatures },
      spells: { ...gameDefinitions.spells, ...spells },
      artifacts: { ...gameDefinitions.artifacts, ...artifacts }
    })

// With one stack each, the hero's stack starts on row 6, column 1 and the monster's on column 15.
export const OWN_HEX = { row: 6, column: 1 }
export const ENEMY_HEX = { row: 6, column: 15 }

// The Swordsmen walk to column 5 and the Pikemen (speed 4) stop on column 12, out of their reach.
// The Swordsmen defend, and the Pikemen, with nowhere out of reach nearer, come to column 8, so
// next round the Swordsmen can attack them from column 7.
export const PIKEMEN_CLOSE_BY = { row: 6, column: 8 }

export async function bringPikemenCloser(user) {
  await moveActiveStackTo(user, 6, 5)
  await waitMs(1000)
  await clickBattleButton(user, 'Defend')
  await waitMs(1000)
}

export const SWORDSMEN_CLOSE_BY = { row: 6, column: 5 }

export async function attackPikemenAfter(user, spell, at) {
  await bringPikemenCloser(user)
  await castSpellAt(user, spell, at)
  await attackBattleHexFrom(user, PIKEMEN_CLOSE_BY.row, PIKEMEN_CLOSE_BY.column, 'left')
  await waitMs(1000)
}

// The Swordsmen walk to column 6 and a monster as fast keeps out of their reach; next round the
// Swordsmen defend and it comes closer, so the round after it can attack them.
export const SWORDSMEN_WAITING = { row: 6, column: 6 }

export async function letTheEnemyCloseIn(user) {
  await moveActiveStackTo(user, SWORDSMEN_WAITING.row, SWORDSMEN_WAITING.column)
  await waitMs(1000)
  await clickBattleButton(user, 'Defend')
  await waitMs(1000)
}
