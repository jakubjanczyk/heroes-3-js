import { setStyleVar } from '../../engine/layers/dom-layer-utils.js'
import { renderEntityLayer } from '../../engine/layers/entity-layer.js'
import { getMapCenteredOrigin, getTileCenter } from '../../engine/layers/layout.js'
import { isBoat } from '../../game/domain/entity-queries.js'
import { boatIdOf, boatTile, heroEntity, isAboard } from '../../game/state/queries.js'
import { createMapEntities } from '../../game/systems/map-entities.js'
import {
  APP_FACT_BOAT_SUMMONED,
  APP_FACT_ENTITIES_ADDED,
  APP_FACT_ENTITY_REMOVED,
  APP_FACT_HERO_FREED,
  APP_FACT_HERO_HIRED,
  APP_FACT_HERO_MOVED,
  APP_FACT_TURN_ENDED,
  APP_FACT_WORLD_READY,
  APP_UI_CAMERA_UPDATED,
  APP_UI_RESTORE_COMPLETED,
  APP_UI_RESTORE_STARTED,
  APP_UI_WORLD_MOTION_UPDATED
} from '../events.js'
import { windowEntities } from './entity-window.js'
import { defineModule } from './shared/module-runtime.js'
import { observeVisibleSprites } from './visible-sprites.js'

const MOVING_ENTITIES = '.entity--hero, .entity--boat'

export const registerEntityViewModule = defineModule(
  ({ env, config, state, isReplaying }) => {
    const presentation = config?.content?.entityPresentation
    const getEntityStyle = presentation?.getEntityStyle ?? (() => null)
    const entityLayer = env.document?.querySelector('.entity-layer')
    const createElement = env.document?.createElement?.bind(env.document)
    const fadeOutTimers = new Set()
    const mapEntities = createMapEntities(state.get)

    let camera
    let sprites
    let map = null
    let definitions = {}
    const movingElementsById = new Map()

    function findMovingElement(entityId) {
      let element = movingElementsById.get(entityId)
      if (element && element.parentNode === entityLayer) {
        return element
      }
      element = entityLayer?.querySelector?.(`.entity[data-entity-id="${entityId}"]`) ?? null
      if (element) {
        movingElementsById.set(entityId, element)
      }
      return element
    }

    function applyHeroRestoreMotionOverride() {
      if (!entityLayer || !isReplaying()) {
        return
      }

      const heroEntities = entityLayer.querySelectorAll?.(MOVING_ENTITIES) ?? []
      heroEntities.forEach((heroEntity) => {
        heroEntity.style.transition = 'none'
      })
    }

    function moveEntityElement({ entity, tile, teleported = false }) {
      if (!entityLayer || !map || !tile) {
        return false
      }

      const element = findMovingElement(entity.id)
      if (!element) {
        return false
      }

      const origin = getMapCenteredOrigin()
      const center = getTileCenter({
        map,
        tile,
        origin
      })

      element.dataset.tileX = String(tile.x)
      element.dataset.tileY = String(tile.y)
      const nextTransition = isReplaying() || teleported ? 'none' : ''
      if (element.style.transition !== nextTransition) {
        element.style.transition = nextTransition
      }
      const style = getEntityStyle({ entity, map })
      const offsetX = Number(style?.offsetX)
      const offsetY = Number(style?.offsetY)
      const resolvedOffsetX = Number.isFinite(offsetX) ? offsetX : -12
      const resolvedOffsetY = Number.isFinite(offsetY) ? offsetY : -12

      element.style.transform = `translate(${center.x + resolvedOffsetX}px, ${center.y + resolvedOffsetY}px)`
      return true
    }

    function hideHeroesAboard(heroId = null) {
      const current = state.get()
      if (heroId) {
        const element = findMovingElement(heroId)
        const aboard = isAboard(current, heroId)
        if (element && element.classList.contains('entity--in-boat') !== aboard) {
          element.classList.toggle('entity--in-boat', aboard)
        }
        return
      }
      for (const element of entityLayer?.querySelectorAll?.('.entity--hero') ?? []) {
        const id = element.dataset.entityId
        movingElementsById.set(id, element)
        const aboard = isAboard(current, id)
        if (element.classList.contains('entity--in-boat') !== aboard) {
          element.classList.toggle('entity--in-boat', aboard)
        }
      }
    }

    function updateHeroPosition({ heroId, tile, teleported }) {
      const boatId = boatIdOf(state.get(), heroId)
      if (boatId) {
        moveEntityElement({ entity: mapEntities.byId(boatId), tile, teleported })
      }
      const hero = heroEntity(state.get(), heroId)
      return hero !== null && moveEntityElement({ entity: hero, tile, teleported })
    }

    function removeLostBoats() {
      for (const boat of mapEntities.all().filter(isBoat)) {
        if (!boatTile(state.get(), boat.id)) {
          removeEntityElement(boat.id)
        }
      }
    }

    // Heroes stand where the state has them, and those who came onto the map during play too.
    function entitiesOnMap() {
      const current = state.get()
      const removedIds = mapEntities.removedIds()
      const heroesAdded = Object.keys(current.heroes)
        .filter((heroId) => !mapEntities.byId(heroId))
        .map((heroId) => heroEntity(current, heroId))
      return [...mapEntities.all(), ...heroesAdded]
        .filter((entity) => !removedIds.has(entity.id))
        .map((entity) => {
          const { tile } = current.heroes[entity.id] ?? current.boats[entity.id] ?? entity
          return { ...entity, tile }
        })
        .filter((entity) => !isBoat(entity) || boatTile(current, entity.id))
    }

    function render() {
      if (!entityLayer || !map) {
        return
      }

      sprites?.disconnect()
      movingElementsById.clear()
      const options = {
        container: entityLayer,
        map,
        entities: entitiesOnMap(),
        createElement,
        getEntityStyle: (args) => getEntityStyle({ ...args, definitions })
      }
      presentation?.installSpriteStyles?.(env.document)
      if (
        presentation?.windowOffsets &&
        options.entities.length >= 64 &&
        env.window?.ResizeObserver &&
        env.window.IntersectionObserver &&
        camera?.viewportSize?.width &&
        camera.viewportSize.height
      ) {
        sprites = windowEntities(options, presentation, definitions, camera)
      } else {
        renderEntityLayer(options)
        sprites = observeVisibleSprites(entityLayer, presentation?.batchSprites)
      }
      hideHeroesAboard()
      applyHeroRestoreMotionOverride()
    }

    function removeEntityElement(entityId) {
      if (!entityLayer || typeof entityId !== 'string' || entityId.length === 0) {
        return
      }

      sprites?.forget?.(entityId)
      const cached = movingElementsById.get(entityId)
      movingElementsById.delete(entityId)
      const el =
        cached?.parentNode === entityLayer
          ? cached
          : entityLayer.querySelector?.(`[data-entity-id="${entityId}"]`)
      if (!el) {
        return
      }

      sprites?.remove(el)
      const entityKind = mapEntities.byId(entityId)?.kind
      const fadeOutSpec = presentation?.getFadeOutSpec?.({ entityKind }) ?? null
      const durationMs = Number(
        config?.fadeOutMsByKind?.[entityKind] ?? fadeOutSpec?.durationMs ?? 0
      )
      if (isReplaying() || !fadeOutSpec || durationMs <= 0) {
        el.remove()
        return
      }

      el.classList.add(fadeOutSpec.className)
      const timer = setTimeout(() => {
        fadeOutTimers.delete(timer)
        el.remove()
      }, durationMs)
      fadeOutTimers.add(timer)
    }

    return {
      subscriptions: [
        {
          type: APP_UI_CAMERA_UPDATED,
          handler: (event) => {
            camera = event.detail
            sprites?.pan?.(camera)
          }
        },
        {
          type: APP_UI_WORLD_MOTION_UPDATED,
          handler: ({ detail: { cameraStepDurationMs } }) => {
            if (cameraStepDurationMs !== undefined) {
              setStyleVar(entityLayer, '--hero-step-duration', `${cameraStepDurationMs}ms`)
            }
          }
        },
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            map = event.detail.map
            definitions = event.detail.definitions ?? {}
            mapEntities.onWorldReady(event.detail)
            render()
          }
        },
        {
          type: APP_FACT_HERO_MOVED,
          handler: (event) => {
            const heroId = event.detail?.heroId
            const toTile = event.detail?.to
            const teleported = Boolean(event.detail?.teleported)
            if (updateHeroPosition({ heroId, tile: toTile, teleported })) {
              hideHeroesAboard(heroId)
              return
            }

            render()
            updateHeroPosition({ heroId, tile: toTile, teleported })
          }
        },
        { type: APP_FACT_HERO_HIRED, handler: render },
        { type: APP_FACT_HERO_FREED, handler: render },
        { type: APP_FACT_ENTITIES_ADDED, handler: render },
        {
          type: APP_FACT_TURN_ENDED,
          handler: ({ detail }) => {
            if (detail.entities) {
              render()
            }
          }
        },
        {
          type: APP_FACT_BOAT_SUMMONED,
          handler: ({ detail: { boatId, tile } }) => {
            moveEntityElement({ entity: mapEntities.byId(boatId), tile, teleported: true })
          }
        },
        {
          type: APP_FACT_ENTITY_REMOVED,
          handler: (event) => {
            removeEntityElement(event.detail?.entityId)
            removeLostBoats()
          }
        },
        {
          type: APP_UI_RESTORE_STARTED,
          handler: applyHeroRestoreMotionOverride
        },
        {
          type: APP_UI_RESTORE_COMPLETED,
          handler: () => {
            if (!entityLayer) {
              return
            }

            const heroEntities = entityLayer.querySelectorAll?.(MOVING_ENTITIES) ?? []
            heroEntities.forEach((heroEntity) => {
              heroEntity.style.transition = ''
            })
          }
        }
      ],
      dispose: () => {
        sprites?.disconnect()
        for (const timer of fadeOutTimers) {
          clearTimeout(timer)
        }
        fadeOutTimers.clear()
      }
    }
  },
  {
    id: 'entity-view',
    phase: 'view',
    consumes: [
      APP_UI_CAMERA_UPDATED,
      APP_FACT_WORLD_READY,
      APP_FACT_HERO_MOVED,
      APP_FACT_HERO_HIRED,
      APP_FACT_HERO_FREED,
      APP_FACT_ENTITIES_ADDED,
      APP_FACT_TURN_ENDED,
      APP_FACT_BOAT_SUMMONED,
      APP_FACT_ENTITY_REMOVED,
      APP_UI_RESTORE_STARTED,
      APP_UI_RESTORE_COMPLETED,
      APP_UI_WORLD_MOTION_UPDATED
    ],
    produces: []
  }
)
