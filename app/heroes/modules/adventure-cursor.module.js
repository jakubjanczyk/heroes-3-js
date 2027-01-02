import { sameTile } from '../../../engine/tile-utils.js'
import { createEntityBehaviors } from '../../../game/domain/entity-behaviors.js'
import { resolveMovementRules } from '../../../game/domain/movement/movement-rules.js'
import {
  ADVENTURE_CURSOR,
  getAdventureCursor,
  getScrollCursor
} from '../../../game/heroes/adventure-cursor.js'
import { aimedSpellAt } from '../../../game/heroes/adventure-spells.js'
import { isGarrison, isShipyard, isTown } from '../../../game/heroes/entity-kinds.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import { isGarrisonDefendedAgainst, shipyardOwner } from '../../../game/heroes/state/map-objects.js'
import { isDefendedAgainst, isViewingPlayersTown } from '../../../game/heroes/state/towns.js'
import { heroOwner, isAboard, isTileExplored, viewingPlayer } from '../../../game/state/queries.js'
import { createHeroRoutes } from '../../../game/systems/hero-routes.js'
import {
  APP_FACT_ENTITY_REMOVED,
  APP_FACT_HERO_MOVED,
  APP_FACT_MOVE_FINISHED,
  APP_FACT_MOVEMENT_POINTS_CHANGED,
  APP_FACT_WORLD_READY,
  APP_UI_HERO_SELECTED,
  APP_UI_MAP_AIMING_ENDED,
  APP_UI_MAP_AIMING_STARTED,
  APP_UI_MAP_EDGE_SCROLLED,
  APP_UI_TILE_HOVERED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_FACT_GARRISON_CAPTURED,
  APP_FACT_SHIPYARD_FLAGGED,
  APP_FACT_TOWN_CAPTURED,
  APP_UI_TOWN_SELECTED
} from '../events.js'
import { createMapObjects } from '../map-objects.js'

// The cursor over the adventure map: what clicking the tile under the mouse would do,
// and on which day the hero would get there. While the map scrolls from its edge, an arrow
// pointing the way it scrolls takes its place. The map shows it through `data-cursor`.
// It plans the route to the tile itself rather than asking the movement module, so moving the
// mouse over the map puts nothing on the bus but `ui.tile.hovered`.
export const registerAdventureCursorModule = defineModule(
  ({ env, config, state, screen }) => {
    const viewport = env.document.querySelector('.viewport')
    const mapObjects = createMapObjects(state)
    const heroRoutes = createHeroRoutes({
      entityBehaviors: createEntityBehaviors(config?.content?.entityBehaviors),
      movementRules: resolveMovementRules(config?.content?.movementRules),
      getState: state.get
    })

    let map = null
    let routePlanner = null
    let hoveredTile = null
    let tileCursor = ADVENTURE_CURSOR.ARROW
    let scrollDirection = null
    let isTownSelected = false
    let definitions = {}
    let aim = null
    let cursorCache = new Map()
    let cursorCacheState = null
    let cursorCacheTownSelected = false
    let cursorCacheAim = null

    function ensureCursorCache(current) {
      if (
        cursorCacheState !== current ||
        cursorCacheTownSelected !== isTownSelected ||
        cursorCacheAim !== aim
      ) {
        cursorCache = new Map()
        cursorCacheState = current
        cursorCacheTownSelected = isTownSelected
        cursorCacheAim = aim
      }
      return cursorCache
    }

    function aimCursor() {
      const hero = heroById(state.get(), aim.heroId)
      const outcome = aimedSpellAt({
        state: state.get(),
        hero,
        spell: definitions.spells?.[aim.spellId],
        definitions,
        map,
        isTaken: heroRoutes.isTaken,
        tile: hoveredTile
      })
      return outcome?.cursor ?? ADVENTURE_CURSOR.ARROW
    }

    function showCursor(cursor) {
      tileCursor = cursor
      render()
    }

    function render() {
      const next = scrollDirection ? getScrollCursor(scrollDirection) : tileCursor
      if (viewport.dataset.cursor !== next) {
        viewport.dataset.cursor = next
      }
    }

    function isOwnHero(entity) {
      return (
        entity?.kind === 'HERO' && heroOwner(state.get(), entity.id) === viewingPlayer(state.get())
      )
    }

    function opensTown(entity) {
      return (
        isTown(entity) &&
        isViewingPlayersTown(state.get(), entity.id) &&
        (isTownSelected || !sameTile(hoveredTile, entity.tile))
      )
    }

    function computeHoveredCursor(current) {
      if (aim) {
        return aimCursor()
      }
      if (!isTileExplored(current, viewingPlayer(current), hoveredTile)) {
        return ADVENTURE_CURSOR.ARROW
      }

      const entity = mapObjects.getEntityAt(hoveredTile)
      if (isOwnHero(entity) && (isTownSelected || entity.id === heroRoutes.getHero()?.id)) {
        return getAdventureCursor({ entity, isSelectedHero: true })
      }
      if (opensTown(entity)) {
        return ADVENTURE_CURSOR.CASTLE
      }
      if (isTownSelected) {
        return ADVENTURE_CURSOR.ARROW
      }

      return cursorForRoute(entity)
    }

    function updateCursor() {
      if (!hoveredTile || !map) {
        showCursor(ADVENTURE_CURSOR.ARROW)
        return
      }
      if (screen?.isHeroWalking?.()) {
        return
      }

      const current = state.get()
      const cache = ensureCursorCache(current)
      const tileIdx = hoveredTile.y * map.width + hoveredTile.x
      const cached = cache.get(tileIdx)
      if (cached !== undefined) {
        showCursor(cached)
        return
      }

      const next = computeHoveredCursor(current)
      cache.set(tileIdx, next)
      showCursor(next)
    }

    function hasGarrisonToFight(entity) {
      const current = state.get()
      if (isGarrison(entity)) {
        return isGarrisonDefendedAgainst(current, entity.id, viewingPlayer(current))
      }
      return isTown(entity) && isDefendedAgainst(current, entity.id, viewingPlayer(current))
    }

    function isOwnShipyard(entity) {
      const current = state.get()
      return isShipyard(entity) && shipyardOwner(current, entity.id) === viewingPlayer(current)
    }

    function boatActionOn(tile) {
      const { boards, lands } = heroRoutes.boardingOrLanding(tile)
      if (lands) {
        return ADVENTURE_CURSOR.LAND
      }
      return boards || isAboard(state.get(), heroRoutes.getHero()?.id)
        ? ADVENTURE_CURSOR.SAIL
        : null
    }

    function cursorForRoute(entity) {
      const path = routePlanner.planRoute(hoveredTile)
      const pathToBattle = path ? routePlanner.getPathToBattle(path) : null
      const travelDays = path
        ? heroRoutes.travelDays(pathToBattle ?? path, config.maxMovementPoints)
        : null
      return getAdventureCursor({
        entity,
        travelDays,
        attacks: Boolean(pathToBattle) || hasGarrisonToFight(entity),
        isOwnHero: isOwnHero(entity),
        isOwnShipyard: isOwnShipyard(entity),
        boatAction: boatActionOn(hoveredTile)
      })
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            mapObjects.onWorldReady(event.detail)
            heroRoutes.onWorldReady(event.detail)
            routePlanner = heroRoutes.createMovementSystem()
            definitions = event.detail.definitions ?? {}
            aim = null
            isTownSelected = false
            cursorCache = new Map()
            cursorCacheState = null
            map = event.detail.map
            hoveredTile = null
            scrollDirection = null
            showCursor(ADVENTURE_CURSOR.ARROW)
          }
        },
        {
          type: APP_FACT_HERO_MOVED,
          handler: () => updateCursor()
        },
        {
          type: APP_FACT_MOVE_FINISHED,
          handler: () => updateCursor()
        },
        {
          type: APP_FACT_ENTITY_REMOVED,
          handler: () => updateCursor()
        },
        {
          type: APP_FACT_MOVEMENT_POINTS_CHANGED,
          handler: () => updateCursor()
        },
        {
          type: APP_UI_TILE_HOVERED,
          handler: (event) => {
            hoveredTile = event.detail.tile
            updateCursor()
          }
        },
        {
          type: APP_UI_MAP_AIMING_STARTED,
          handler: (event) => {
            aim = event.detail
            updateCursor()
          }
        },
        {
          type: APP_UI_MAP_AIMING_ENDED,
          handler: () => {
            aim = null
            updateCursor()
          }
        },
        {
          type: APP_UI_MAP_EDGE_SCROLLED,
          handler: (event) => {
            scrollDirection = event.detail.direction
            render()
          }
        },
        {
          type: APP_FACT_GARRISON_CAPTURED,
          handler: () => updateCursor()
        },
        {
          type: APP_FACT_SHIPYARD_FLAGGED,
          handler: () => updateCursor()
        },
        {
          type: APP_FACT_TOWN_CAPTURED,
          handler: () => updateCursor()
        },
        {
          type: APP_UI_TOWN_SELECTED,
          handler: () => {
            isTownSelected = true
            updateCursor()
          }
        },
        {
          type: APP_UI_HERO_SELECTED,
          handler: () => {
            isTownSelected = false
            updateCursor()
          }
        }
      ]
    }
  },
  {
    id: 'adventure-cursor',
    phase: 'view',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_FACT_HERO_MOVED,
      APP_FACT_MOVE_FINISHED,
      APP_FACT_ENTITY_REMOVED,
      APP_FACT_GARRISON_CAPTURED,
      APP_FACT_SHIPYARD_FLAGGED,
      APP_FACT_MOVEMENT_POINTS_CHANGED,
      APP_UI_TILE_HOVERED,
      APP_UI_MAP_AIMING_STARTED,
      APP_UI_MAP_AIMING_ENDED,
      APP_UI_MAP_EDGE_SCROLLED,
      APP_FACT_TOWN_CAPTURED,
      APP_UI_TOWN_SELECTED,
      APP_UI_HERO_SELECTED
    ],
    produces: []
  }
)
