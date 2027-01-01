import { aSpellDefinition } from './builders.js'

export const SUMMON_BOAT = aSpellDefinition()
  .withName('Summon Boat')
  .withSchools(['WATER'])
  .withKind('adventure')
  .withCosts([8, 7, 7, 7])
  .withSummonBoat({
    chance: [50, 50, 75, 100],
    createsBoat: [false, false, true, true]
  })
  .describedAs('Summon Boat description.')
  .build()
