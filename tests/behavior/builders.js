import { builder } from '@jjanczyk/object-builder'

import { GRASS, ROCK, WATER } from './terrain-codes.js'

const TERRAIN_BY_LETTER = { g: GRASS, w: WATER, x: ROCK }

const placeable = (entity) => ({
  at(x, y) {
    entity.tile = { x, y }
  }
})

// Speed 3, so a hero leading only them has the 1500 movement points most tests count on.
export const WALKER = 'WALKER'
export const WALKER_DEFINITION = Object.freeze({
  name: 'Walker',
  namePlural: 'Walkers',
  attack: 4,
  defense: 5,
  damage: { min: 1, max: 3 },
  health: 10,
  speed: 3,
  abilities: []
})

export const aHero = () =>
  builder(
    {
      id: 'hero-1',
      kind: 'HERO',
      type: 'HERO',
      tile: { x: 0, y: 0 },
      army: [{ creature: WALKER, count: 10 }]
    },
    (hero) => ({
      ...placeable(hero),
      withPrimarySkills(primarySkills) {
        hero.primarySkills = primarySkills
      },
      withExperience(experience) {
        hero.experience = experience
      },
      // red, blue, tan, green, orange, purple, teal or pink; the player plays red.
      ownedBy(player) {
        hero.owner = player
      },
      // Up to seven slots in order; null leaves a slot empty.
      withArmy(army) {
        hero.army = army
      }
    })
  )

// With the game's creature data, ten Angels beat the monsters tests fight, often in one strike.
export const aSkillSpecialist = (name, skill, extra = {}) => ({
  name,
  heroClass: 'KNIGHT',
  specialty: {
    name: skill,
    description: 'Receives a 5% per level bonus.',
    secondarySkill: skill,
    ...extra
  }
})

export const ARMY_THAT_WINS = [{ creature: 'ANGEL', count: 10 }]

export const aMonster = () =>
  builder(
    {
      id: 'monster-1',
      kind: 'MONSTER',
      type: 'SKELETON',
      count: 10,
      tile: { x: 1, y: 0 },
      neverFlees: true
    },
    (monster) => ({
      ...placeable(monster),
      // The number of stacks it splits into in battle, as a map may set it.
      withStacks(stacks) {
        monster.stacks = stacks
      },
      withGrows(grows) {
        monster.grows = grows
      },
      // COMPLIANT, FRIENDLY, AGGRESSIVE, HOSTILE or SAVAGE.
      withDisposition(disposition) {
        monster.disposition = disposition
      },
      withNeverFlees(neverFlees) {
        monster.neverFlees = neverFlees
      }
    })
  )

export const aResource = () =>
  builder(
    { id: 'resource-1', kind: 'RESOURCE', type: 'GOLD_PILE', tile: { x: 1, y: 0 } },
    placeable
  )

export const aTown = () =>
  builder({ id: 'town-1', kind: 'TOWN', type: 'CASTLE', tile: { x: 1, y: 0 } }, (town) => ({
    ...placeable(town),
    named(name) {
      town.name = name
    },
    ownedByPlayer() {
      town.owner = 'red'
    },
    ownedBy(player) {
      town.owner = player
    },
    // Building ids, as in the town's `buildings` in game/data; the Village Hall always stands.
    withBuildings(buildings) {
      town.buildings = buildings
    },
    // Seven slots at most, as a hero's army; null leaves a slot empty.
    withGarrison(garrison) {
      town.garrison = garrison
    }
  }))

// A town type's entry in the scenario's `towns` definitions; it has the buildings every town has.
export const aTownDefinition = () =>
  builder({ name: 'Town', buildings: {} }, (town) => ({
    withMoat(moat) {
      town.moat = moat
    },
    withArrowTowers(towers) {
      town.arrowTowers = towers
    }
  }))

// One of a town type's arrow towers, the Keep unless told otherwise; the list's order is the
// order they shoot in. from: the lowest fort that has it. perStructure: the damage each of the
// town's structures adds; halfTheStructures: only half of them, rounded down, count. hex: where it is drawn, in the
// battle's own rows and columns; stands: 'above' or 'below' that hex, off the battlefield.
export const anArrowTower = () =>
  builder(
    {
      tower: 'KEEP',
      name: 'Keep',
      from: 'CITADEL',
      damage: { min: 10, max: 20 },
      perStructure: { min: 2, max: 4 },
      hitPoints: 2,
      hex: { row: 5, column: 15 }
    },
    (tower) => ({
      upper() {
        Object.assign(tower, {
          tower: 'UPPER_TOWER',
          name: 'Upper Tower',
          from: 'CASTLE',
          damage: { min: 6, max: 12 },
          halfTheStructures: true,
          hex: { row: 0, column: 11 },
          stands: 'above'
        })
      },
      lower() {
        Object.assign(tower, {
          tower: 'LOWER_TOWER',
          name: 'Lower Tower',
          from: 'CASTLE',
          damage: { min: 6, max: 12 },
          halfTheStructures: true,
          hex: { row: 10, column: 11 },
          stands: 'below'
        })
      }
    })
  )

// from: the lowest fort that has it (FORT, CITADEL or CASTLE). hexes: in the battle's own rows
// and columns, which count from 0 where the battlefield's labels count from 1.
export const aMoat = () =>
  builder({
    name: 'Moat',
    from: 'CITADEL',
    damage: 70,
    defensePenalty: 3,
    stopsWalkers: true,
    hitsOnEntering: true,
    hitsAsTurnStarts: true,
    affects: ['attacker', 'defender'],
    hexes: [
      { row: 0, column: 10 },
      { row: 1, column: 10 },
      { row: 2, column: 9 },
      { row: 3, column: 9 },
      { row: 4, column: 8 },
      { row: 6, column: 8 },
      { row: 7, column: 9 },
      { row: 8, column: 9 },
      { row: 9, column: 10 },
      { row: 10, column: 10 }
    ]
  })

export const aMine = () =>
  builder({ id: 'mine-1', kind: 'MINE', type: 'GOLD_MINE', tile: { x: 1, y: 0 } }, (mine) => ({
    ...placeable(mine),
    withCreatures(stacks) {
      mine.garrison = stacks
    },
    ownedByPlayer() {
      mine.owner = 'red'
    },
    ownedBy(player) {
      mine.owner = player
    }
  }))

export const aDwelling = () =>
  builder(
    { id: 'dwelling-1', kind: 'DWELLING', type: 'GUARDHOUSE', tile: { x: 1, y: 0 } },
    (dwelling) => ({
      ...placeable(dwelling),
      ownedByPlayer() {
        dwelling.owner = 'red'
      },
      ownedBy(player) {
        dwelling.owner = player
      }
    })
  )

// WINDMILL, WATER_WHEEL or MYSTICAL_GARDEN; the tile is its entrance, the right of its two tiles.
export const aResourceGenerator = () =>
  builder(
    { id: 'generator-1', kind: 'RESOURCE_GENERATOR', type: 'WINDMILL', tile: { x: 1, y: 0 } },
    placeable
  )

// LEARNING_STONE, MERCENARY_CAMP, MARLETTO_TOWER, STAR_AXIS, GARDEN_OF_REVELATION, ARENA,
// SCHOOL_OF_WAR or SCHOOL_OF_MAGIC; the tile is its entrance.
export const aBonusObject = () =>
  builder(
    { id: 'bonus-1', kind: 'BONUS_OBJECT', type: 'MERCENARY_CAMP', tile: { x: 1, y: 0 } },
    placeable
  )

// An invisible event tile: it happens once, for every player, unless told otherwise.
export const anEvent = () =>
  builder({ id: 'event-1', kind: 'EVENT', type: 'EVENT', tile: { x: 1, y: 0 } }, (event) => ({
    ...placeable(event),
    forPlayers(...players) {
      event.players = players
    },
    onEveryVisit() {
      event.everyVisit = true
    }
  }))

// Its type is a key of the scenario's own `borderGuards` definitions.
export const aBorderGuard = () =>
  builder(
    { id: 'guard-1', kind: 'BORDER_GUARD', type: 'BORDER_GUARD_RED', tile: { x: 1, y: 0 } },
    placeable
  )

// Its type is a key of the scenario's own `garrisons` definitions; the tile is its entrance.
export const aGarrison = () =>
  builder(
    { id: 'garrison-1', kind: 'GARRISON', type: 'GARRISON', tile: { x: 1, y: 0 } },
    (garrison) => ({
      ...placeable(garrison),
      withCreatures(stacks) {
        garrison.garrison = stacks
      },
      ownedBy(player) {
        garrison.owner = player
      },
      whoseCreaturesStay() {
        garrison.creaturesStay = true
      }
    })
  )

// The tile is its entrance, the right of its two tiles. The prisoner is a built hero.
export const aPrison = () =>
  builder({ id: 'prison-1', kind: 'PRISON', type: 'PRISON', tile: { x: 1, y: 0 } }, (prison) => ({
    ...placeable(prison),
    holding({ tile: _tile, kind: _kind, type: _type, ...prisoner }) {
      prison.prisoner = prisoner
    }
  }))

// The tile is its entrance, the right of its two tiles.
export const aDenOfThieves = () =>
  builder(
    { id: 'den-1', kind: 'DEN_OF_THIEVES', type: 'DEN_OF_THIEVES', tile: { x: 1, y: 0 } },
    placeable
  )

// The tile is its entrance, the middle of its three tiles.
export const aShipyard = () =>
  builder(
    { id: 'shipyard-1', kind: 'SHIPYARD', type: 'SHIPYARD', tile: { x: 1, y: 0 } },
    (shipyard) => ({
      ...placeable(shipyard),
      ownedBy(player) {
        shipyard.owner = player
      }
    })
  )

export const aLighthouse = () =>
  builder(
    { id: 'lighthouse-1', kind: 'LIGHTHOUSE', type: 'LIGHTHOUSE', tile: { x: 1, y: 0 } },
    (lighthouse) => ({
      ...placeable(lighthouse),
      ownedBy(player) {
        lighthouse.owner = player
      }
    })
  )

export const aBoat = () =>
  builder({ id: 'boat-1', kind: 'BOAT', type: 'BOAT', tile: { x: 1, y: 0 } }, placeable)

// Its type is a key of the scenario's own `monoliths` definitions; the tile is its entrance.
export const aMonolith = () =>
  builder(
    { id: 'monolith-1', kind: 'MONOLITH', type: 'MONOLITH_TWO_WAY_1', tile: { x: 1, y: 0 } },
    placeable
  )

// The tile is the bottom right of its three by two tiles, all of them entrances.
export const aWhirlpool = () =>
  builder(
    { id: 'whirlpool-1', kind: 'WHIRLPOOL', type: 'WHIRLPOOL', tile: { x: 2, y: 1 } },
    placeable
  )

// TRADING_POST; the tile is its entrance, the right of its two tiles.
export const aMarket = () =>
  builder({ id: 'market-1', kind: 'MARKET', type: 'TRADING_POST', tile: { x: 1, y: 0 } }, placeable)

// The tile is its entrance, the right of its two tiles. With no artifacts set, it rolls its seven on
// the first visit.
export const aBlackMarket = () =>
  builder(
    { id: 'black-market-1', kind: 'MARKET', type: 'BLACK_MARKET', tile: { x: 1, y: 0 } },
    (entity) => ({
      ...placeable(entity),
      offering(...artifacts) {
        entity.artifacts = artifacts
      }
    })
  )

// HILL_FORT; the tile is its entrance, the right of its two tiles.
export const aHillFort = () =>
  builder(
    { id: 'hill-fort-1', kind: 'HILL_FORT', type: 'HILL_FORT', tile: { x: 1, y: 0 } },
    placeable
  )

// UNIVERSITY; the tile is its entrance, third from the left on the bottom row of its 4 x 3 block.
// With no skills set, it rolls its four on the first visit.
export const aUniversity = () =>
  builder(
    { id: 'university-1', kind: 'UNIVERSITY', type: 'UNIVERSITY', tile: { x: 2, y: 2 } },
    (entity) => ({
      ...placeable(entity),
      offering(...skills) {
        entity.skills = skills
      }
    })
  )

export const aWarMachineFactory = () =>
  builder(
    {
      id: 'war-machine-factory-1',
      kind: 'WAR_MACHINE_FACTORY',
      type: 'WAR_MACHINE_FACTORY',
      tile: { x: 2, y: 2 }
    },
    placeable
  )

// The tile is its entrance, the right of its two tiles.
export const aRefugeeCamp = () =>
  builder(
    { id: 'refugee-camp-1', kind: 'REFUGEE_CAMP', type: 'REFUGEE_CAMP', tile: { x: 1, y: 0 } },
    placeable
  )

// The tile is the bottom-right corner of the obstacle's picture; its type is a key of the
// scenario's own `obstacles` definitions.
export const anObstacle = () =>
  builder({ id: 'obstacle-1', kind: 'OBSTACLE', type: 'MOUNTAIN', tile: { x: 1, y: 0 } }, placeable)

// Tier 1, 2 or 3: 1000, 1500 or 2000 gold, or 500, 1000 or 1500 experience; or 'artifact'.
export const aTreasureChest = () =>
  builder(
    {
      id: 'chest-1',
      kind: 'TREASURE_CHEST',
      type: 'TREASURE_CHEST',
      tier: 2,
      tile: { x: 1, y: 0 }
    },
    (chest) => ({
      ...placeable(chest),
      // The game rolls what the chest holds.
      withRandomContents() {
        delete chest.tier
      }
    })
  )

// The artifact's `type` names its entry in the scenario's `artifacts` definitions.
export const anArtifact = () =>
  builder({ id: 'artifact-1', kind: 'ARTIFACT', type: 'ARTIFACT', tile: { x: 1, y: 0 } }, placeable)

// slot: HELMET, CAPE, NECKLACE, WEAPON, SHIELD, TORSO, RING, FEET or MISC.
// class: TREASURE, MINOR, MAJOR or RELIC.
export const anArtifactDefinition = () =>
  builder(
    { name: 'Artifact', slot: 'WEAPON', class: 'TREASURE', primarySkills: {} },
    (artifact) => ({
      // Two worn copies both count, as with Quiet Eye of the Dragon.
      stacking() {
        artifact.stacks = true
      }
    })
  )

export const aGrailDefinition = () =>
  builder({ name: 'The Grail', description: 'Carry the Grail to a city.' })

// slot: BALLISTA, AMMO_CART, FIRST_AID_TENT or CATAPULT, each war machine's own.
export const aWarMachineDefinition = () =>
  builder({ name: 'War Machine', slot: 'BALLISTA', warMachine: true }, (warMachine) => ({
    givenToEveryHero() {
      warMachine.everyHero = true
    },
    neverMoved() {
      warMachine.mustBeEquipped = true
    }
  }))

// A creature with a Pikeman's stats, for a test that needs one the game data doesn't have.
export const aCreatureDefinition = () =>
  builder({
    name: 'Creature',
    namePlural: 'Creatures',
    attack: 4,
    defense: 5,
    damage: { min: 1, max: 3 },
    health: 10,
    speed: 4,
    abilities: []
  })

// kind: combat or adventure. schools: AIR, EARTH, FIRE or WATER, all four for Magic Arrow.
// costs and descriptions: at no skill, then Basic, Advanced and Expert in the spell's school.
export const aSpellDefinition = () =>
  builder(
    {
      name: 'Spell',
      level: 1,
      schools: ['AIR'],
      kind: 'combat',
      costs: [5, 4, 4, 4],
      descriptions: ['', 'Basic ', 'Advanced ', 'Expert '].map((level) => ({
        title: `${level}Spell`,
        text: `${level}spell description.`
      }))
    },
    (spell) => ({
      // The same text at every level, with the game's titles: "Magic Arrow", "Basic Magic Arrow", …
      describedAs(text) {
        spell.descriptions = ['', 'Basic ', 'Advanced ', 'Expert '].map((level) => ({
          title: `${level}${spell.name}`,
          text
        }))
      },
      // A spell with no chance in a town type never comes up in its Mage Guild.
      inMageGuildOf(townType, chance) {
        spell.mageGuildChances = { ...spell.mageGuildChances, [townType]: chance }
      }
    })
  )

// On day 2, once, for every player, unless told otherwise; an event of the scenario or of a town.
export const aTimedEvent = (event = {}) => ({
  day: 2,
  message: 'A stranger was seen on the road.',
  ...event
})

export const aScenario = () =>
  builder(
    {
      width: 6,
      height: 1,
      tiles: new Array(6).fill(0),
      entities: [aHero().build()],
      definitions: {},
      startingResources: {},
      // On in the game; off here so a test sees the whole map unless it is about fog of war.
      fogOfWar: false,
      // On in the game; off here so beating the only enemy, or losing the only hero, doesn't end
      // the game unless the test is about that.
      standardVictoryAndLoss: false
    },
    (scenario) => ({
      withSize(width, height = 1) {
        scenario.width = width
        scenario.height = height
        scenario.tiles = new Array(width * height).fill(0)
      },
      // One string per row, one letter per tile: g for grass, w for water, x for rock.
      withTerrain(...rows) {
        scenario.width = rows[0].length
        scenario.height = rows.length
        scenario.tiles = rows.flatMap((row) => [...row].map((letter) => TERRAIN_BY_LETTER[letter]))
      },
      withRoads(roads) {
        scenario.roads = roads
      },
      // Rock on every tile around (x, y) but `except` (one a town already covers, say): a hero
      // standing there can't move, and none can get to it.
      withRockAround(x, y, except = []) {
        for (let dy = -1; dy <= 1; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            const inBounds =
              x + dx >= 0 && x + dx < scenario.width && y + dy >= 0 && y + dy < scenario.height
            const isKept = except.some((tile) => tile.x === x + dx && tile.y === y + dy)
            if ((dx !== 0 || dy !== 0) && inBounds && !isKept) {
              scenario.tiles[(y + dy) * scenario.width + x + dx] = ROCK
            }
          }
        }
      },
      withStandardVictoryAndLoss() {
        scenario.standardVictoryAndLoss = true
      },
      withoutStartingResources() {
        delete scenario.startingResources
      },
      withEntities(...entities) {
        scenario.entities = entities.map((entity) => entity.build())
      }
    })
  )
