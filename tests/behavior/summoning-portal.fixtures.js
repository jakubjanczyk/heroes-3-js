import { aTownDefinition } from './builders.js'

export const PORTAL = 'Portal of Summoning'

export const TIER_CREATURES = [
  'PIKEMAN',
  'ARCHER',
  'GRIFFIN',
  'SWORDSMAN',
  'MONK',
  'CAVALIER',
  'ANGEL'
]

export const portalTownType = aTownDefinition()
  .withName('Den')
  .withBuildings({
    PORTAL: { name: PORTAL, cost: { GOLD_PILE: 2500 }, summoningPortal: true },
    ...Object.fromEntries(
      TIER_CREATURES.map((creature) => [
        `${creature}_HOME`,
        { name: `${creature} Home`, cost: {}, creature }
      ])
    )
  })
  .withHall([[['VILLAGE_HALL'], ['PORTAL']]])
  .withPicture({ VILLAGE_HALL: { x: 100, y: 100 }, PORTAL: { x: 300, y: 100 } })
  .build()
