import {
  compactMap,
  forEachTileRegion,
  setStyleVar
} from '../../../engine/layers/dom-layer-utils.js'
import { clamp } from '../../../engine/math-utils.js'
import { FOOTPRINT_BLOCKER_KIND } from '../../../game/footprint-utils.js'
import { fliesFlag, isTown } from '../../../game/heroes/entity-kinds.js'
import { flaggedObjectOwner } from '../../../game/heroes/state/map-objects.js'
import { townOwner } from '../../../game/heroes/state/towns.js'
import {
  fogChangesSince,
  heroIdsOf,
  heroOwner,
  heroTile,
  isTileExplored,
  playerColors,
  viewingPlayer
} from '../../../game/state/queries.js'
import {
  APP_COMMAND_CAMERA_CENTER_ON_TILE,
  APP_FACT_ENTITY_REMOVED,
  APP_FACT_HERO_FREED,
  APP_FACT_HERO_HIRED,
  APP_FACT_HERO_MOVED,
  APP_FACT_PLAYER_TURN_ENDED,
  APP_FACT_PLAYER_VANQUISHED,
  APP_FACT_TURN_ENDED,
  APP_FACT_WORLD_READY,
  APP_UI_CAMERA_UPDATED,
  APP_UI_DEV_FOG_OF_WAR_CHANGED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_FACT_DWELLING_FLAGGED,
  APP_FACT_GARRISON_CAPTURED,
  APP_FACT_HERO_SECONDARY_SKILL_LEARNED,
  APP_FACT_LIGHTHOUSE_FLAGGED,
  APP_FACT_MAP_OBJECT_VISITED,
  APP_FACT_MAP_REVEALED,
  APP_FACT_MINE_CAPTURED,
  APP_FACT_QUEST_COMPLETED,
  APP_FACT_SHIPYARD_FLAGGED,
  APP_FACT_TOWN_BUILDING_BUILT,
  APP_FACT_TOWN_CAPTURED
} from '../events.js'

function clearNode(node) {
  if (!node) {
    return
  }

  node.replaceChildren?.()
}

export const registerMinimapViewModule = defineModule(
  ({ emit, env, state }) => {
    const minimapMap = env.document?.getElementById('minimap-map')
    const minimapTerrain = env.document?.getElementById('minimap-terrain')
    const minimapTowns = env.document?.getElementById('minimap-towns')
    const minimapHeroes = env.document?.getElementById('minimap-heroes')
    const minimapViewport = env.document?.getElementById('minimap-viewport')
    const createElement = env.document?.createElement?.bind(env.document)

    let map = null
    let staticOccupancy = null
    let entitiesById = new Map()
    let flaggedObjectTilesById = new Map()
    let tileElements = []
    let shownState = null
    let towns = []
    const heroMarkersById = new Map()
    let isDragging = false
    let dragTile = null
    let lastCameraUpdate = null

    function getObjectCovering(tile) {
      const occupant = staticOccupancy?.getAt(tile)
      return occupant?.kind === FOOTPRINT_BLOCKER_KIND
        ? entitiesById.get(occupant.ownerId)
        : occupant
    }

    function getFlaggedObjectCovering(tile) {
      const entity = getObjectCovering(tile)
      return fliesFlag(entity) ? entity : null
    }

    function ownerOnMinimap(entity) {
      return flaggedObjectOwner(state.get(), entity.id)
    }

    function isExplored(tile) {
      return isTileExplored(state.get(), viewingPlayer(state.get()), tile)
    }

    function getTileClassName(tile) {
      if (!isExplored(tile)) {
        return 'minimap-tile minimap-tile--unexplored'
      }

      const classNames = ['minimap-tile']
      const terrainName = map.getTerrainType(tile)?.name
      if (terrainName) {
        classNames.push(`terrain-tile--${terrainName}`)
      }
      if (getObjectCovering(tile)?.kind === 'OBSTACLE') {
        classNames.push('minimap-tile--blocked')
      }
      const flaggedObject = getFlaggedObjectCovering(tile)
      if (flaggedObject && !ownerOnMinimap(flaggedObject)) {
        classNames.push('minimap-tile--neutral')
      }

      return classNames.join(' ')
    }

    // A tile covered by an object that flies a flag takes its owner's colour instead of the terrain's.
    function paintTile(element, tile) {
      element.className = getTileClassName(tile)
      const flaggedObject = isExplored(tile) ? getFlaggedObjectCovering(tile) : null
      const owner = flaggedObject ? ownerOnMinimap(flaggedObject) : null
      if (owner) {
        element.dataset.player = owner
      } else {
        delete element.dataset.player
      }
    }

    function paintMarker(marker, player) {
      if (player) {
        marker.dataset.player = player
      }
    }

    function placeMarker(marker, tile) {
      setStyleVar(marker, '--minimap-marker-x', `${((tile.x + 0.5) / map.width) * 100}%`)
      setStyleVar(marker, '--minimap-marker-y', `${((tile.y + 0.5) / map.height) * 100}%`)
    }

    function addRegion({ x, y, width, height, value }) {
      if (value !== null) addTile(x, y, width, height)
    }

    function renderTerrain() {
      if (!map || !minimapTerrain || typeof createElement !== 'function') {
        return
      }

      clearNode(minimapTerrain)
      flaggedObjectTilesById = new Map()
      const sparse = compactMap(map)
      tileElements = sparse ? [] : new Array(map.width * map.height)
      minimapTerrain.style.backgroundColor = sparse ? 'black' : ''
      forEachTileRegion(map, sparse ? tileKey : () => true, addRegion)
    }

    // Never combine distinct flag owners, even while their colours happen to match.
    function tileKey(x, y) {
      const tile = { x, y }
      if (!isExplored(tile)) return null
      return getFlaggedObjectCovering(tile) ?? getTileClassName(tile)
    }

    let lastExploredTownKey = ''
    let lastExploredHeroKey = ''

    function addTile(x, y, width = 1, height = 1, parent = minimapTerrain) {
      const tile = createElement('div')
      paintTile(tile, { x, y })
      tile.dataset.x = String(x)
      tile.dataset.y = String(y)
      if (compactMap(map)) {
        tile.style.gridArea = `${y + 1} / ${x + 1} / span ${height} / span ${width}`
      } else tileElements[y * map.width + x] = tile
      parent.appendChild(tile)
      const object = getFlaggedObjectCovering({ x, y })
      if (object) {
        if (!flaggedObjectTilesById.has(object.id)) flaggedObjectTilesById.set(object.id, [])
        flaggedObjectTilesById.get(object.id).push(tile)
      }
    }

    // A capture changes only the tiles that object covers, so the rest of the minimap stays as is.
    function renderFlaggedObjectTiles(entityId) {
      for (const tile of flaggedObjectTilesById.get(entityId) ?? []) {
        paintTile(tile, { x: Number(tile.dataset.x), y: Number(tile.dataset.y) })
      }
    }

    // A move usually exposes a narrow crescent. Group only the new tiles
    // inside its bounds, leaving previously painted regions untouched.
    function addExplored(tiles) {
      const fresh = new Set()
      const bounds = { left: map.width, top: map.height, right: 0, bottom: 0 }
      for (const { x, y } of tiles) {
        fresh.add(y * map.width + x)
        bounds.left = Math.min(bounds.left, x)
        bounds.right = Math.max(bounds.right, x + 1)
        bounds.top = Math.min(bounds.top, y)
        bounds.bottom = Math.max(bounds.bottom, y + 1)
      }
      const fragment = env.document?.createDocumentFragment?.() ?? minimapTerrain
      forEachTileRegion(
        map,
        (x, y) => (fresh.has(y * map.width + x) ? tileKey(x, y) : null),
        ({ x, y, width, height, value }) => {
          if (value !== null) addTile(x, y, width, height, fragment)
        },
        bounds
      )
      if (fragment !== minimapTerrain) {
        minimapTerrain.appendChild(fragment)
      }
    }

    function exploredTownKey(current) {
      return towns
        .filter((town) => isExplored(town.tile))
        .map((town) => `${town.id}:${townOwner(current, town.id) ?? ''}`)
        .join(',')
    }

    function syncExploredMarkers(current) {
      if (exploredTownKey(current) !== lastExploredTownKey) {
        renderTowns()
      }
      if (heroIdsShown().join(',') !== lastExploredHeroKey) {
        renderHeroes()
      }
    }

    // The towns are drawn again only when tiles were explored or covered, since one may have come
    // into view or gone out of it.
    function renderExplored() {
      if (!minimapTerrain || !shownState) return
      const current = state.get()
      const { explored, covered } = fogChangesSince(shownState, current, viewingPlayer(current))
      shownState = current
      if (explored.length === 0 && covered.length === 0) return
      if (compactMap(map)) {
        if (covered.length) renderTerrain()
        else addExplored(explored)
      } else {
        for (const tile of [...explored, ...covered]) {
          paintTile(tileElements[tile.y * map.width + tile.x], tile)
        }
      }
      syncExploredMarkers(current)
    }

    function renderExploration() {
      renderTerrain()
      shownState = state.get()
      renderTowns()
    }

    function renderTowns() {
      if (!map || !minimapTowns || typeof createElement !== 'function') {
        return
      }

      clearNode(minimapTowns)

      const visibleTowns = towns.filter((town) => isExplored(town.tile))
      const current = state.get()
      lastExploredTownKey = visibleTowns
        .map((town) => `${town.id}:${townOwner(current, town.id) ?? ''}`)
        .join(',')
      for (const town of visibleTowns) {
        const marker = createElement('div')
        marker.className = 'minimap-town-marker'
        paintMarker(marker, townOwner(current, town.id))
        marker.dataset.entityId = town.id
        placeMarker(marker, town.tile)
        minimapTowns.appendChild(marker)
      }
    }

    // Every player's heroes on the tiles the player has explored.
    function heroIdsShown() {
      const current = state.get()
      return playerColors(current).flatMap((player) =>
        heroIdsOf(current, player).filter((heroId) => isExplored(heroTile(current, heroId)))
      )
    }

    function renderHeroes() {
      heroMarkersById.clear()
      if (!map || !minimapHeroes || typeof createElement !== 'function') {
        return
      }

      clearNode(minimapHeroes)
      const shownIds = heroIdsShown()
      lastExploredHeroKey = shownIds.join(',')
      for (const heroId of shownIds) {
        const marker = createElement('div')
        marker.className = 'minimap-hero-marker'
        paintMarker(marker, heroOwner(state.get(), heroId))
        marker.dataset.entityId = heroId
        placeMarker(marker, heroTile(state.get(), heroId))
        minimapHeroes.appendChild(marker)
        heroMarkersById.set(heroId, marker)
      }
    }

    function tileAtPoint(event) {
      const rect = minimapMap.getBoundingClientRect?.()
      const width = Number(rect?.width ?? 0)
      const height = Number(rect?.height ?? 0)
      if (!map || width <= 0 || height <= 0) {
        return null
      }

      const localX = clamp(Number(event.clientX) - rect.left, 0, Math.max(0, width - 1))
      const localY = clamp(Number(event.clientY) - rect.top, 0, Math.max(0, height - 1))
      const tileX = Math.min(map.width - 1, Math.floor((localX / width) * map.width))
      const tileY = Math.min(map.height - 1, Math.floor((localY / height) * map.height))
      const tile = { x: tileX, y: tileY }
      return map.inBounds(tile) ? tile : null
    }

    // Past the minimap edge every move lands on the same edge tile, so only a new tile moves the camera.
    function dragCameraTo(event) {
      const tile = tileAtPoint(event)
      if (!tile || (tile.x === dragTile?.x && tile.y === dragTile?.y)) {
        return
      }

      dragTile = tile
      emit(APP_COMMAND_CAMERA_CENTER_ON_TILE, { tile })
    }

    let lastViewportWidthPct = ''
    let lastViewportHeightPct = ''
    let lastViewportBoxKey = ''

    function setViewportSize(widthPct, heightPct) {
      if (widthPct !== lastViewportWidthPct) {
        lastViewportWidthPct = widthPct
        setStyleVar(minimapViewport, '--minimap-viewport-width', widthPct)
      }
      if (heightPct !== lastViewportHeightPct) {
        lastViewportHeightPct = heightPct
        setStyleVar(minimapViewport, '--minimap-viewport-height', heightPct)
      }
    }

    function updateViewportBox(cameraUpdate) {
      if (!map || !minimapViewport || !cameraUpdate) {
        return
      }

      const viewportWidth = Number(cameraUpdate.viewportSize?.width ?? 0)
      const viewportHeight = Number(cameraUpdate.viewportSize?.height ?? 0)
      const offsetX = Number(cameraUpdate.offset?.x ?? 0)
      const offsetY = Number(cameraUpdate.offset?.y ?? 0)
      const mapPixelWidth = map.width * map.tileWidth
      const mapPixelHeight = map.height * map.tileHeight

      if (mapPixelWidth <= 0 || mapPixelHeight <= 0 || viewportWidth <= 0 || viewportHeight <= 0) {
        lastViewportBoxKey = ''
        setViewportSize('0%', '0%')
        return
      }

      const maxVisibleX = Math.max(0, mapPixelWidth - viewportWidth)
      const maxVisibleY = Math.max(0, mapPixelHeight - viewportHeight)
      const visibleStartX = clamp(-offsetX, 0, maxVisibleX)
      const visibleStartY = clamp(-offsetY, 0, maxVisibleY)
      const boxKey = `${visibleStartX},${visibleStartY},${viewportWidth},${viewportHeight},${mapPixelWidth},${mapPixelHeight}`
      if (boxKey === lastViewportBoxKey) {
        return
      }
      lastViewportBoxKey = boxKey

      setViewportSize(
        `${clamp((viewportWidth / mapPixelWidth) * 100, 0, 100)}%`,
        `${clamp((viewportHeight / mapPixelHeight) * 100, 0, 100)}%`
      )

      const boxWidthPx = Math.min(viewportWidth, mapPixelWidth)
      const boxHeightPx = Math.min(viewportHeight, mapPixelHeight)
      setStyleVar(minimapViewport, '--minimap-viewport-x', `${(visibleStartX / boxWidthPx) * 100}%`)
      setStyleVar(
        minimapViewport,
        '--minimap-viewport-y',
        `${(visibleStartY / boxHeightPx) * 100}%`
      )
      setStyleVar(
        minimapViewport,
        '--minimap-viewport-left',
        `${(visibleStartX / mapPixelWidth) * 100}%`
      )
      setStyleVar(
        minimapViewport,
        '--minimap-viewport-top',
        `${(visibleStartY / mapPixelHeight) * 100}%`
      )
    }

    return {
      domSubscriptions: [
        {
          // Pointer events cover mouse, touch and pen alike.
          target: minimapMap,
          type: 'pointerdown',
          handler: (event) => {
            if (!event.isPrimary || event.button !== 0) {
              return
            }

            // Keeps the browser from selecting text or dragging an image while the player drags.
            event.preventDefault?.()
            isDragging = true
            dragTile = null
            dragCameraTo(event)
          }
        },
        {
          // The drag follows the pointer on the whole window, so it keeps going when the pointer
          // leaves the minimap.
          target: env.window,
          type: 'pointermove',
          handler: (event) => {
            // Checking the held button too ends a drag whose pointerup never arrived.
            if (isDragging && event.isPrimary && (event.buttons & 1) === 1) {
              dragCameraTo(event)
            }
          }
        },
        {
          target: env.window,
          type: 'pointerup',
          handler: () => {
            isDragging = false
          }
        },
        {
          target: env.window,
          type: 'pointercancel',
          handler: () => {
            isDragging = false
          }
        }
      ],
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            const entities = event.detail.scenario?.entities ?? []
            map = event.detail.map
            staticOccupancy = event.detail.staticOccupancy ?? null
            entitiesById = new Map(entities.map((entity) => [entity.id, entity]))
            towns = entities.filter(isTown)

            if (minimapMap && map?.width > 0 && map?.height > 0) {
              setStyleVar(minimapMap, '--minimap-columns', String(map.width))
              setStyleVar(minimapMap, '--minimap-rows', String(map.height))
              setStyleVar(minimapMap, '--minimap-map-width', String(map.width))
              setStyleVar(minimapMap, '--minimap-map-height', String(map.height))
            }

            lastViewportWidthPct = ''
            lastViewportHeightPct = ''
            lastViewportBoxKey = ''
            renderExploration()
            renderHeroes()
            updateViewportBox(lastCameraUpdate)
          }
        },
        {
          type: APP_FACT_HERO_MOVED,
          handler: (event) => {
            renderExplored()

            const tile = event.detail?.to
            const marker = heroMarkersById.get(event.detail?.heroId)
            if (map && tile && Boolean(marker) !== isExplored(tile)) {
              renderHeroes()
            } else if (map && marker && tile) {
              placeMarker(marker, tile)
            }
          }
        },
        {
          type: APP_FACT_HERO_SECONDARY_SKILL_LEARNED,
          handler: () => {
            renderExplored()
          }
        },
        {
          type: APP_FACT_QUEST_COMPLETED,
          handler: () => {
            renderExplored()
          }
        },
        {
          type: APP_FACT_MAP_REVEALED,
          handler: () => {
            renderExplored()
          }
        },
        {
          type: APP_FACT_MAP_OBJECT_VISITED,
          handler: () => {
            renderExplored()
          }
        },
        ...[APP_FACT_PLAYER_TURN_ENDED, APP_FACT_TURN_ENDED].map((type) => ({
          type,
          handler: () => {
            renderExplored()
          }
        })),
        {
          type: APP_FACT_HERO_HIRED,
          handler: () => renderHeroes()
        },
        {
          type: APP_FACT_HERO_FREED,
          handler: () => {
            renderExplored()
            renderHeroes()
          }
        },
        {
          type: APP_FACT_ENTITY_REMOVED,
          handler: (event) => {
            if (heroMarkersById.has(event.detail.entityId)) {
              renderHeroes()
            }
          }
        },
        {
          type: APP_FACT_MINE_CAPTURED,
          handler: (event) => renderFlaggedObjectTiles(event.detail.entityId)
        },
        {
          type: APP_FACT_GARRISON_CAPTURED,
          handler: (event) => renderFlaggedObjectTiles(event.detail.entityId)
        },
        {
          type: APP_FACT_LIGHTHOUSE_FLAGGED,
          handler: (event) => renderFlaggedObjectTiles(event.detail.entityId)
        },
        {
          type: APP_FACT_SHIPYARD_FLAGGED,
          handler: (event) => renderFlaggedObjectTiles(event.detail.entityId)
        },
        {
          type: APP_FACT_DWELLING_FLAGGED,
          handler: (event) => renderFlaggedObjectTiles(event.detail.entityId)
        },
        {
          type: APP_FACT_PLAYER_VANQUISHED,
          handler: () => {
            for (const entityId of flaggedObjectTilesById.keys()) {
              renderFlaggedObjectTiles(entityId)
            }
          }
        },
        {
          type: APP_FACT_TOWN_CAPTURED,
          handler: () => {
            renderTowns()
            renderExplored()
          }
        },
        { type: APP_FACT_TOWN_BUILDING_BUILT, handler: renderExplored },
        { type: APP_UI_DEV_FOG_OF_WAR_CHANGED, handler: renderExploration },
        {
          type: APP_UI_CAMERA_UPDATED,
          handler: (event) => {
            lastCameraUpdate = event.detail
            updateViewportBox(lastCameraUpdate)
          }
        }
      ]
    }
  },
  {
    id: 'minimap-view',
    phase: 'view',
    consumes: [
      APP_FACT_QUEST_COMPLETED,
      APP_FACT_WORLD_READY,
      APP_FACT_HERO_MOVED,
      APP_FACT_HERO_SECONDARY_SKILL_LEARNED,
      APP_FACT_HERO_HIRED,
      APP_FACT_HERO_FREED,
      APP_FACT_ENTITY_REMOVED,
      APP_FACT_DWELLING_FLAGGED,
      APP_FACT_GARRISON_CAPTURED,
      APP_FACT_LIGHTHOUSE_FLAGGED,
      APP_FACT_SHIPYARD_FLAGGED,
      APP_FACT_MAP_REVEALED,
      APP_FACT_MAP_OBJECT_VISITED,
      APP_FACT_MINE_CAPTURED,
      APP_FACT_PLAYER_TURN_ENDED,
      APP_FACT_PLAYER_VANQUISHED,
      APP_FACT_TOWN_BUILDING_BUILT,
      APP_FACT_TOWN_CAPTURED,
      APP_FACT_TURN_ENDED,
      APP_UI_CAMERA_UPDATED,
      APP_UI_DEV_FOG_OF_WAR_CHANGED
    ],
    produces: [APP_COMMAND_CAMERA_CENTER_ON_TILE]
  }
)
