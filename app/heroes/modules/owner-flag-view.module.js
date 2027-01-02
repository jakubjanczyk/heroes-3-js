import { flaggedObjectIdsOf } from '../../../game/heroes/state/map-objects.js'
import { townIdsOf } from '../../../game/heroes/state/towns.js'
import { boatIdOf, heroIdsOf, playerColors } from '../../../game/state/queries.js'
import {
  APP_FACT_ENTITIES_ADDED,
  APP_FACT_HERO_FREED,
  APP_FACT_HERO_HIRED,
  APP_FACT_HERO_MOVED,
  APP_FACT_PLAYER_VANQUISHED,
  APP_FACT_TURN_ENDED,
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

    function collectOwnedBoats(current) {
      const ownedBoats = new Map()
      for (const player of playerColors(current)) {
        for (const heroId of heroIdsOf(current, player)) {
          const boatId = boatIdOf(current, heroId)
          if (boatId) ownedBoats.set(boatId, player)
        }
      }
      return ownedBoats
    }

    let lastBoatFlagsKey = null

    function syncBoatFlags(current) {
      const ownedBoats = collectOwnedBoats(current)
      const nextKey = [...ownedBoats.entries()].map(([id, player]) => `${id}:${player}`).join(',')
      if (nextKey === lastBoatFlagsKey) {
        return
      }
      lastBoatFlagsKey = nextKey
      for (const [boatId, player] of ownedBoats) {
        showFlagOn(boatId, player)
      }
      for (const flag of entityLayer?.querySelectorAll('.entity--boat .owner-flag') ?? []) {
        const boatId = flag.closest('[data-entity-id]')?.dataset.entityId
        if (boatId && !ownedBoats.has(boatId)) {
          flag.remove()
        }
      }
    }

    function syncMovedHeroFlags(event) {
      const heroId = event?.detail?.heroId
      if (!heroId) {
        showAllFlags()
        return
      }
      const current = state.get()
      const owner = playerColors(current).find((player) =>
        heroIdsOf(current, player).includes(heroId)
      )
      if (owner) {
        showFlagOn(heroId, owner)
      }
      syncBoatFlags(current)
    }

    function syncCapturedFlag(event) {
      const entityId = event?.detail?.entityId ?? event?.detail?.townId
      const player = event?.detail?.player ?? event?.detail?.owner
      if (entityId && player) {
        showFlagOn(entityId, player)
        return
      }
      showAllFlags()
    }

    // The map draws its objects again when a hero or a monster comes onto it, so every flag is put back each time.
    function showAllFlags() {
      lastBoatFlagsKey = null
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
        {
          type: APP_FACT_TURN_ENDED,
          handler: ({ detail }) => {
            if (detail.entities) {
              showAllFlags()
            }
          }
        },
        { type: APP_FACT_HERO_MOVED, handler: syncMovedHeroFlags },
        { type: APP_FACT_DWELLING_FLAGGED, handler: syncCapturedFlag },
        { type: APP_FACT_GARRISON_CAPTURED, handler: syncCapturedFlag },
        { type: APP_FACT_LIGHTHOUSE_FLAGGED, handler: syncCapturedFlag },
        { type: APP_FACT_SHIPYARD_FLAGGED, handler: syncCapturedFlag },
        { type: APP_FACT_MINE_CAPTURED, handler: syncCapturedFlag },
        { type: APP_FACT_TOWN_CAPTURED, handler: syncCapturedFlag },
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
      APP_FACT_TURN_ENDED,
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
