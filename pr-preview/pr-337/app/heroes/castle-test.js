const WHITEMOON = 'town-1'
const WATER = 9

function knight(name, tile, creatures) {
  return {
    id: `castle-${name.toLowerCase()}`,
    name,
    kind: 'HERO',
    type: 'HERO',
    heroClass: 'KNIGHT',
    owner: 'red',
    tile,
    army: creatures.map((creature) => ({ creature, count: 10 }))
  }
}

export const castleTestConfig = {
  unlimitedConstructionTownId: WHITEMOON,
  customizeScenario(scenario) {
    const town = scenario.entities.find(({ id }) => id === WHITEMOON)
    const { x, y } = town.tile
    const recruits = knight('Recruits', town.tile, [
      'PIKEMAN',
      'ARCHER',
      'GRIFFIN',
      'SWORDSMAN',
      'MONK',
      'CAVALIER',
      'ANGEL'
    ])
    const veterans = knight('Veterans', { x: x + 1, y: y + 1 }, [
      'HALBERDIER',
      'MARKSMAN',
      'ROYAL_GRIFFIN',
      'CRUSADER',
      'ZEALOT',
      'CHAMPION',
      'ARCHANGEL'
    ])

    // A lake along the east wall lets the player build the Shipyard and Lighthouse.
    const { terrain } = scenario
    const tiles = terrain.tiles.slice()
    for (const row of [y - 1, y, y + 1]) {
      tiles[row * terrain.width + x + 3] = WATER
    }

    return {
      ...scenario,
      terrain: { ...terrain, tiles },
      startingResources: {
        GOLD_PILE: 1000000,
        WOOD_PILE: 1000,
        ORE_PILE: 1000,
        MERCURY_PILE: 1000,
        SULFUR_PILE: 1000,
        CRYSTAL_PILE: 1000,
        GEMS_PILE: 1000
      },
      entities: [
        recruits,
        veterans,
        ...scenario.entities.map((entity) =>
          entity === town ? { ...town, buildings: [], garrison: [] } : entity
        )
      ]
    }
  }
}
