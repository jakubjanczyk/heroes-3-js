const EMPTY_BEHAVIORS = Object.freeze([])
const entityBehaviorsCache = new WeakMap()

export function createEntityBehaviors(behaviors = EMPTY_BEHAVIORS) {
  const cached =
    behaviors && typeof behaviors === 'object' ? entityBehaviorsCache.get(behaviors) : null
  if (cached) {
    return cached
  }
  const behaviorByKind = new Map(behaviors.map((behavior) => [behavior.kind, behavior]))

  function getArrivalInteraction(entity) {
    return behaviorByKind.get(entity?.kind)?.arrivalInteraction ?? null
  }

  function getFootprintOffsets(entity, definitions = {}) {
    const offsets = behaviorByKind.get(entity?.kind)?.footprintOffsets ?? []
    return typeof offsets === 'function' ? offsets(entity, definitions) : offsets
  }

  function getEntranceOffsets(entity, definitions = {}) {
    return behaviorByKind.get(entity?.kind)?.entranceOffsets?.(entity, definitions) ?? []
  }

  function occupiesOwnTile(entity) {
    return behaviorByKind.get(entity?.kind)?.occupiesOwnTile !== false
  }

  function guardsSurroundings(entity) {
    return behaviorByKind.get(entity?.kind)?.guardsSurroundings === true
  }

  // Whether the hero steps onto the entity's tile to visit it, rather than from the tile next to
  // it. `context` holds the game state and the visiting hero.
  function entersTarget(entity, context = {}) {
    const interaction = getArrivalInteraction(entity)
    return (
      Boolean(interaction?.requiresSteppingIntoTarget) &&
      !interaction.stopsBeforeTarget?.({ entity, ...context })
    )
  }

  function isEnteredFromAbove(entity) {
    return getArrivalInteraction(entity)?.isEnteredFromAbove === true
  }

  // Whether what the entity stands on (`context.standsOn`) keeps the hero from interacting with it.
  function isSheltered(entity, context) {
    return getArrivalInteraction(entity)?.isSheltered?.({ entity, ...context }) === true
  }

  // Whether a hero ashore visits the entity on the water from the land next to it.
  function isVisitedFromShore(entity, context) {
    return getArrivalInteraction(entity)?.isVisitedFromShore?.({ entity, ...context }) === true
  }

  // Whether the hero in `context` walks through the entity's tile as if it were empty.
  function isOpenTo(entity, context) {
    return behaviorByKind.get(entity?.kind)?.isOpenTo?.({ entity, ...context }) === true
  }

  // Whether the hero in `context`, walking over the entity's tile, ends the walk there.
  function stopsWalk(entity, context) {
    return behaviorByKind.get(entity?.kind)?.stopsWalk?.({ entity, ...context }) === true
  }

  function isArrivalInteractionEntity(entity) {
    return getArrivalInteraction(entity) !== null
  }

  function resolveArrivalOutcome({ entity, definitions = {}, tile, state, heroId, random }) {
    const interaction = getArrivalInteraction(entity)
    if (!interaction) {
      return null
    }

    return interaction.resolveArrivalOutcome({ entity, definitions, tile, state, heroId, random })
  }

  const resolved = Object.freeze({
    entersTarget,
    getArrivalInteraction,
    getEntranceOffsets,
    getFootprintOffsets,
    guardsSurroundings,
    isArrivalInteractionEntity,
    isEnteredFromAbove,
    isOpenTo,
    isSheltered,
    isVisitedFromShore,
    occupiesOwnTile,
    resolveArrivalOutcome,
    stopsWalk
  })
  if (behaviors && typeof behaviors === 'object') {
    entityBehaviorsCache.set(behaviors, resolved)
  }
  return resolved
}
