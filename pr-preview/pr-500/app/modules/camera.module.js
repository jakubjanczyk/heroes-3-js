import { createCamera } from '../../engine/camera.js'
import { attachCameraInput } from '../../engine/input.js'
import { DEFAULT_HERO_SPEED, stepDurationMs } from '../../game/domain/movement/hero-speeds.js'
import {
  heroOwner,
  heroTile,
  isOtherPlayersTurn,
  isTileExplored,
  selectedHeroIdOf,
  viewingPlayer
} from '../../game/state/queries.js'
import {
  APP_COMMAND_CAMERA_CENTER_ON_TILE,
  APP_COMMAND_CAMERA_PAN_BY,
  APP_COMMAND_MAP_TILE_AIMED,
  APP_COMMAND_TILE_CLICKED,
  APP_FACT_HERO_MOVED,
  APP_FACT_MOVE_FINISHED,
  APP_FACT_MOVE_STARTED,
  APP_FACT_WORLD_READY,
  APP_UI_CAMERA_UPDATED,
  APP_UI_MAP_AIMING_ENDED,
  APP_UI_MAP_AIMING_STARTED,
  APP_UI_MAP_EDGE_SCROLLED,
  APP_UI_MAP_SPEEDS_CHANGED,
  APP_UI_RESTORE_COMPLETED,
  APP_UI_RESTORE_STARTED,
  APP_UI_TILE_HOVERED,
  APP_UI_TILE_INFO_DISMISSED,
  APP_UI_TILE_INFO_REQUESTED,
  APP_UI_WORLD_MOTION_UPDATED
} from '../events.js'
import { DEFAULT_MAP_SCROLL_SPEED, scrollPixelsPerSecond } from '../map-scroll-speeds.js'
import { defineModule } from './shared/module-runtime.js'

export const registerCameraModule = defineModule(
  ({ emit, env, config, state, screen }) => {
    const viewport = env.document?.querySelector('.viewport')
    const configuredStepDurationMs = Number(config?.movementStepDelayMs ?? 220)
    const walkStepDurationMs = Number.isFinite(configuredStepDurationMs)
      ? Math.max(0, configuredStepDurationMs)
      : 220
    let heroSpeed = DEFAULT_HERO_SPEED
    let mapScrollSpeed = DEFAULT_MAP_SCROLL_SPEED
    let camera = null
    let map = null
    let detachCameraInput = null
    let resizeObserver = null
    let cachedViewportSize = null
    let isAiming = false

    function readViewportSize() {
      if (cachedViewportSize && cachedViewportSize.width > 0 && cachedViewportSize.height > 0) {
        return cachedViewportSize
      }
      const width = viewport?.clientWidth ?? 0
      const height = viewport?.clientHeight ?? 0
      if (width > 0 && height > 0 && resizeObserver) {
        cachedViewportSize = { width, height }
      }
      return { width, height }
    }

    if (viewport && typeof env.window?.ResizeObserver === 'function') {
      resizeObserver = new env.window.ResizeObserver((entries) => {
        const rect = entries[entries.length - 1]?.contentRect
        if (rect && rect.width > 0 && rect.height > 0) {
          cachedViewportSize = { width: Math.round(rect.width), height: Math.round(rect.height) }
        }
      })
      resizeObserver.observe(viewport)
    }

    function stopAiming() {
      if (isAiming) {
        isAiming = false
        emit(APP_UI_MAP_AIMING_ENDED, {})
      }
    }

    function onKeyDown(event) {
      if (event.key === 'Escape') {
        stopAiming()
      }
    }

    function centerOnSelectedHero() {
      const current = state.get()
      centerOn(heroTile(current, selectedHeroIdOf(current, viewingPlayer(current))))
    }

    // Another player's hero is followed only on a step the player can see one end of.
    function followHero(heroId, tile, otherEnd = tile) {
      const current = state.get()
      const player = viewingPlayer(current)
      const isSeen =
        heroOwner(current, heroId) === player ||
        isTileExplored(current, player, tile) ||
        isTileExplored(current, player, otherEnd)
      if (isSeen) {
        centerOn(tile)
      }
    }

    function heroStepDurationMs(heroId) {
      const current = state.get()
      return heroOwner(current, heroId) === viewingPlayer(current)
        ? stepDurationMs(heroSpeed, walkStepDurationMs)
        : walkStepDurationMs
    }

    function centerOn(tile) {
      if (!camera || !tile) {
        return
      }

      camera.centerOnTile?.(tile)
      emitCameraUpdated()
    }

    function emitCameraUpdated() {
      if (!camera) {
        return
      }

      const offset = camera.getOffset?.()

      emit(APP_UI_CAMERA_UPDATED, {
        offset,
        viewportSize: readViewportSize()
      })
    }

    function emitWorldMotionUpdated({ followHero = undefined, stepDurationMs = undefined } = {}) {
      const detail = {
        followHero,
        cameraStepDurationMs: stepDurationMs
      }

      if (Object.values(detail).every((v) => v === undefined)) {
        return
      }

      emit(APP_UI_WORLD_MOTION_UPDATED, detail)
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            isAiming = false
            cachedViewportSize = null
            const world = event.detail
            map = world.map

            if (!viewport || !map) {
              return
            }

            camera = createCamera({
              viewport,
              map,
              getViewportSize: resizeObserver ? readViewportSize : null
            })

            emitWorldMotionUpdated({
              followHero: false,
              stepDurationMs: walkStepDurationMs
            })

            // Start on the hero; from here on every hero fact carries the tile to center on.
            centerOnSelectedHero()

            const inputCamera = {
              moveBy(dx, dy) {
                if (screen.isMapFree() && !isOtherPlayersTurn(state.get())) {
                  emit(APP_COMMAND_CAMERA_PAN_BY, { dx, dy })
                }
              },
              getOffset: camera.getOffset?.bind(camera)
            }

            detachCameraInput?.()
            detachCameraInput =
              attachCameraInput({
                camera: inputCamera,
                viewport,
                window: env.window,
                edgePanDelayMs: 300,
                getEdgePanSpeed: () => scrollPixelsPerSecond(mapScrollSpeed),
                map,
                onTileClick: (tile) => {
                  emit(isAiming ? APP_COMMAND_MAP_TILE_AIMED : APP_COMMAND_TILE_CLICKED, { tile })
                },
                // null once the pointer is off the map.
                onTileHover: (tile) => {
                  emit(APP_UI_TILE_HOVERED, { tile })
                },
                // null once edge scrolling stops.
                onEdgeScroll: (direction) => {
                  emit(APP_UI_MAP_EDGE_SCROLLED, { direction })
                },
                onTileInfoPress: (tile, pointer) => {
                  if (isAiming) {
                    stopAiming()
                    return
                  }
                  emit(APP_UI_TILE_INFO_REQUESTED, { tile, pointer })
                },
                onTileInfoRelease: () => {
                  emit(APP_UI_TILE_INFO_DISMISSED, {})
                },
                longPressMs: config?.longPressMs
              }) ?? null
          }
        },
        {
          type: APP_UI_MAP_SPEEDS_CHANGED,
          handler: ({ detail }) => {
            heroSpeed = detail.heroSpeed
            mapScrollSpeed = detail.mapScrollSpeed
          }
        },
        {
          type: APP_UI_RESTORE_STARTED,
          handler: () => {
            viewport.dataset.viewportVisibility = 'hidden'
            viewport.dataset.restoring = 'true'
          }
        },
        {
          type: APP_UI_RESTORE_COMPLETED,
          handler: () => {
            centerOnSelectedHero()
            viewport.dataset.viewportVisibility = 'visible'
            delete viewport.dataset.restoring
          }
        },
        {
          type: APP_UI_MAP_AIMING_STARTED,
          handler: () => {
            isAiming = true
          }
        },
        {
          type: APP_UI_MAP_AIMING_ENDED,
          handler: () => {
            isAiming = false
          }
        },
        {
          type: APP_COMMAND_CAMERA_PAN_BY,
          handler: (event) => {
            const { dx = 0, dy = 0 } = event.detail
            camera.moveBy(dx, dy)
            emitCameraUpdated()
          }
        },
        {
          type: APP_COMMAND_CAMERA_CENTER_ON_TILE,
          handler: (event) => {
            if (!camera || !map) {
              return
            }

            const tile = event.detail?.tile
            if (!tile) {
              return
            }

            if (map.inBounds?.(tile)) {
              camera.centerOnTile?.(tile)
              emitCameraUpdated()
            }
          }
        },
        {
          type: APP_FACT_MOVE_STARTED,
          handler: (event) => {
            if (!camera) {
              return
            }

            const { heroId, from } = event.detail ?? {}
            emitWorldMotionUpdated({
              followHero: true,
              stepDurationMs: heroStepDurationMs(heroId)
            })
            camera.clearPan?.()
            camera.lockFollow?.()
            if (from) {
              followHero(heroId, from)
            }
          }
        },
        {
          type: APP_FACT_HERO_MOVED,
          handler: (event) => {
            const { heroId, from, to } = event.detail ?? {}
            if (to) {
              followHero(heroId, to, from ?? to)
            }
          }
        },
        {
          type: APP_FACT_MOVE_FINISHED,
          handler: () => {
            if (!camera) {
              return
            }

            emitWorldMotionUpdated({ followHero: false })
            camera.unlockFollow?.()
          }
        }
      ],
      domSubscriptions: env.window
        ? [{ target: env.window, type: 'keydown', handler: onKeyDown }]
        : [],
      dispose: () => {
        resizeObserver?.disconnect()
        detachCameraInput?.()
      }
    }
  },
  {
    id: 'camera',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_UI_MAP_SPEEDS_CHANGED,
      APP_UI_RESTORE_STARTED,
      APP_UI_RESTORE_COMPLETED,
      APP_UI_MAP_AIMING_STARTED,
      APP_UI_MAP_AIMING_ENDED,
      APP_COMMAND_CAMERA_PAN_BY,
      APP_COMMAND_CAMERA_CENTER_ON_TILE,
      APP_FACT_MOVE_STARTED,
      APP_FACT_HERO_MOVED,
      APP_FACT_MOVE_FINISHED
    ],
    produces: [
      APP_COMMAND_CAMERA_PAN_BY,
      APP_COMMAND_MAP_TILE_AIMED,
      APP_COMMAND_TILE_CLICKED,
      APP_UI_CAMERA_UPDATED,
      APP_UI_MAP_AIMING_ENDED,
      APP_UI_MAP_EDGE_SCROLLED,
      APP_UI_TILE_HOVERED,
      APP_UI_TILE_INFO_REQUESTED,
      APP_UI_TILE_INFO_DISMISSED,
      APP_UI_WORLD_MOTION_UPDATED
    ]
  }
)
