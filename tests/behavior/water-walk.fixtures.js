import { aSpellDefinition } from './builders.js'

export const WATER_WALK = aSpellDefinition()
  .withName('Water Walk')
  .withLevel(4)
  .withSchools(['WATER'])
  .withKind('adventure')
  .withCosts([12, 8, 8, 8])
  .withWaterWalk({ penalty: [40, 40, 20, 0] })
  .describedAs('Water Walk description.')
  .build()
