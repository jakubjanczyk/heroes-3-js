import { flaggedObjectIdsOf } from '../../../game/heroes/state/map-objects.js'
import { townIdsOf } from '../../../game/heroes/state/towns.js'
import { boatIdOf, heroIdsOf, playerColors } from '../../../game/state/queries.js'
import {
  APP_FACT_ENTITIES_ADDED,
  APP_FACT_HERO_FREED,
  APP_FACT_HERO_HIRED,
  APP_FACT_HERO_MOVED,
  APP_FACT_PLAYER_VANQUISHED,
  APP_FACT_WORLD_READY
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_FACT_DWELLING_FLAGGED,
  APP_FACT_GARRISON_CAPTURED,
  APP_FACT_LIGHTHOUSE_FLAGGED,
  APP_FACT_MINE_CAPTURED,
  APP_FACT_SHIPYARD_FLAGGED,
  APP_FACT_TOWN_CAPTURED
} from '../events.js'
import { createPlayerFlag, paintPlayerFlag } from '../presentation/player-flag.js'

export const registerOwnerFlagViewModule = defineModule(
  ({ env, state }) => {
    const entityLayer = env.document?.querySelector('.entity-layer')

    function showFlagOn(entityId, player) {
      const entityEl = entityLayer?.querySelector(`[data-entity-id="${entityId}"]`)
      if (!entityEl) {
        return
      }

      const flag = entityEl.querySelector('.owner-flag')
      if (flag) {
        paintPlayerFlag(flag, player)
      } else {
        entityEl.appendChild(createPlayerFlag(env.document, player))
      }
    }

    // A flag left on what no longer has an owner, a player out of the game's mine, comes down.
    function removeFlagsOfUnowned(ownedIds) {
      for (const flag of entityLayer?.querySelectorAll('.owner-flag') ?? []) {
        const entityId = flag.closest('[data-entity-id]')?.dataset.entityId
        if (entityId && !ownedIds.has(entityId)) {
          flag.remove()
        }
      }
    }

    // The map draws its objects again when a hero or a monster comes onto it, so every flag is put back each time.
    function showAllFlags() {
      const current = state.get()
      const allOwnedIds = new Set()
      for (const player of playerColors(current)) {
        const heroIds = heroIdsOf(current, player)
        const ownedIds = [
          ...heroIds,
          ...heroIds.map((heroId) => boatIdOf(current, heroId)).filter(Boolean),
          ...townIdsOf(current, player),
          ...flaggedObjectIdsOf(current, player)
        ]
        for (const entityId of ownedIds) {
          showFlagOn(entityId, player)
          allOwnedIds.add(entityId)
        }
      }
      removeFlagsOfUnowned(allOwnedIds)
    }

    return {
      subscriptions: [
        { type: APP_FACT_WORLD_READY, handler: showAllFlags },
        { type: APP_FACT_HERO_HIRED, handler: showAllFlags },
        { type: APP_FACT_HERO_FREED, handler: showAllFlags },
        { type: APP_FACT_ENTITIES_ADDED, handler: showAllFlags },
        { type: APP_FACT_HERO_MOVED, handler: showAllFlags },
        { type: APP_FACT_DWELLING_FLAGGED, handler: showAllFlags },
        { type: APP_FACT_GARRISON_CAPTURED, handler: showAllFlags },
        { type: APP_FACT_LIGHTHOUSE_FLAGGED, handler: showAllFlags },
        { type: APP_FACT_SHIPYARD_FLAGGED, handler: showAllFlags },
        { type: APP_FACT_MINE_CAPTURED, handler: showAllFlags },
        { type: APP_FACT_TOWN_CAPTURED, handler: showAllFlags },
        { type: APP_FACT_PLAYER_VANQUISHED, handler: showAllFlags }
      ]
    }
  },
  {
    id: 'owner-flag-view',
    phase: 'view',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_FACT_HERO_HIRED,
      APP_FACT_HERO_FREED,
      APP_FACT_ENTITIES_ADDED,
      APP_FACT_HERO_MOVED,
      APP_FACT_MINE_CAPTURED,
      APP_FACT_DWELLING_FLAGGED,
      APP_FACT_GARRISON_CAPTURED,
      APP_FACT_LIGHTHOUSE_FLAGGED,
      APP_FACT_SHIPYARD_FLAGGED,
      APP_FACT_TOWN_CAPTURED,
      APP_FACT_PLAYER_VANQUISHED
    ],
    produces: []
  }
)
