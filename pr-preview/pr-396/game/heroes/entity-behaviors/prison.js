import { heroIdsOf, heroOwner } from '../../state/queries.js'
import {
  INTERACTION_OUTCOME_KIND_PRISON_VISITED,
  MOVEMENT_INTERACTION_KIND_PRISON_VISIT
} from '../interaction-kinds.js'
import { freedHero } from '../prison.js'
import { MAX_HEROES_PER_PLAYER } from '../tavern.js'

export const prisonBehavior = Object.freeze({
  kind: 'PRISON',
  footprintOffsets: (entity, definitions) => definitions?.prisons?.[entity.type]?.footprint ?? [],
  arrivalInteraction: Object.freeze({
    movementInteractionKind: MOVEMENT_INTERACTION_KIND_PRISON_VISIT,
    outcomeKind: INTERACTION_OUTCOME_KIND_PRISON_VISITED,
    requiresSteppingIntoTarget: false,
    resolveArrivalOutcome({ entity, state, heroId, definitions, random }) {
      const player = heroOwner(state, heroId)
      const hasRoom = heroIdsOf(state, player).length < MAX_HEROES_PER_PLAYER
      return {
        kind: INTERACTION_OUTCOME_KIND_PRISON_VISITED,
        entityId: entity.id,
        entityType: entity.type,
        tile: entity.tile,
        freed: hasRoom ? { player, ...freedHero(entity.prisoner, definitions, random) } : null
      }
    }
  })
})
