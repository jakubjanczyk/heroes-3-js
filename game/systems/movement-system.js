import { buildRouteTree, findPath } from '../../engine/pathfinding.js'
import { sameTile } from '../../engine/tile-utils.js'
import { toEntityIdOrNull } from '../domain/value-objects/entity-id.js'

function isStep(from, to) {
  const dx = Math.abs(to.x - from.x)
  const dy = Math.abs(to.y - from.y)
  return (dx !== 0 || dy !== 0) && dx <= 1 && dy <= 1
}

const sharedRouteLookupsByState = new WeakMap()

function sameCacheKey(a, b) {
  return (
    a !== null &&
    b !== null &&
    a.state === b.state &&
    a.heroId === b.heroId &&
    a.map === b.map &&
    a.entityBehaviors === b.entityBehaviors &&
    a.movementRules === b.movementRules &&
    a.definitions === b.definitions
  )
}

function getSharedRouteLookup(key) {
  if (!key?.shared || !key.state || typeof key.state !== 'object') {
    return null
  }
  const entries = sharedRouteLookupsByState.get(key.state)
  return entries?.find((entry) => sameCacheKey(entry.key, key)) ?? null
}

function setSharedRouteLookup(key, lookup) {
  if (!key?.shared || !key.state || typeof key.state !== 'object') {
    return
  }
  let entries = sharedRouteLookupsByState.get(key.state)
  if (!entries) {
    entries = []
    sharedRouteLookupsByState.set(key.state, entries)
  }
  entries.push(lookup)
}

function cachedTileFlag(flags, width, tile, compute) {
  const idx = tile.y * width + tile.x
  const cached = flags[idx]
  if (cached !== -1) {
    return cached === 1
  }
  const value = compute(tile)
  flags[idx] = value ? 1 : 0
  return value
}

// `canCross(tile)` says whether the hero may still go through a tile between the ends.
function isValidPlannedPath({ path, fromTile, toTile, map, canEndOn, canCross }) {
  if (!Array.isArray(path) || path.length < 2) {
    return false
  }

  if (!sameTile(path[0], fromTile) || !sameTile(path[path.length - 1], toTile)) {
    return false
  }

  const lastIndex = path.length - 1
  return path.slice(1).every((tile, index) => {
    const isEnd = index + 1 === lastIndex
    return (
      map.inBounds(tile) && (isEnd ? canEndOn(tile) : canCross(tile)) && isStep(path[index], tile)
    )
  })
}

async function defaultSleep(ms) {
  if (ms <= 0) {
    return
  }
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

function clampDelayMs(delayMs) {
  return Number.isFinite(delayMs) ? Math.max(0, delayMs) : 0
}

// `getHero` returns the moving hero ({ id, tile }); `occupancy.getAt(tile)` says what blocks a tile,
// and `occupancy.getObjectAt(tile)` what map object stands there under any hero.
// `canStandOn(tile)` says which tiles the hero can go through, and `canEndOn(tile)` which ones a
// route can end on: a hero ashore can end theirs on a boat, one in a boat on the shore.
// `canStep(from, to)` says whether the hero can go straight from a tile to one next to it.
// `getStepCost(from, to, routeCost)` is what the route search minimises; `getStepCharges(path)`
// lists what each step of `path` the hero can still take costs. `getGuardsAt(tile)` lists the
// entities that fight a hero stepping onto `tile`, in the order it fights them; a route can't go
// on from there. `getWalkStopperAt(tile)` is the entity that ends a walk over `tile`, unknown to
// the player beforehand, or null. `getCrossing()` is what the hero can cross today without standing
// on it, or null: `canCross(tile)` says which tiles, `isOver(tile)` where they pass over whatever
// is there, `canGoOnTo(tile)` where they can step from such a tile, and the route must land before
// `points` movement points run out.
// `getStepDelayMs(from, to)` is how long one step takes, `stepDelayMs` for every step unless given.
export function createMovementSystem({
  getHero,
  map,
  occupancy,
  entityBehaviors,
  canStandOn = map.isPassable,
  canEndOn = canStandOn,
  canStep = () => true,
  getGuardsAt = () => [],
  getWalkStopperAt = () => null,
  isExplored = () => true,
  sleep = defaultSleep,
  stepDelayMs = 80,
  getStepDelayMs = () => stepDelayMs,
  getStepCost = () => 1,
  getStepCharges = (path) => new Array(path.length - 1).fill(1),
  getArrivalContext = () => ({}),
  getCrossing = () => null,
  createSearchContext = null,
  getRouteCacheKey = null,
  spendMovementPoints = () => {},
  onMoveStart = () => {},
  onMoveFinish = () => {},
  onStep = () => {}
}) {
  let isMoving = false
  let isStopRequested = false
  let cachedRouteLookup = null

  const defaultSnapshot = {
    occupancy,
    canStandOn,
    canEndOn,
    canStep,
    getGuardsAt,
    getWalkStopperAt,
    getStepCost,
    getCrossing,
    getArrivalContext,
    isExplored
  }

  function currentSearchSnapshot() {
    return createSearchContext ? createSearchContext() : defaultSnapshot
  }

  // A guard's own tile is not guarded.
  function guardsAt(tile, snapshot = defaultSnapshot) {
    return entityBehaviors.guardsSurroundings(snapshot.occupancy.getAt(tile))
      ? []
      : snapshot.getGuardsAt(tile)
  }

  // Whether the hero interacts with what stands on `tile` from the tile next to it.
  function isVisitedFromNextTo(tile, hero, snapshot = defaultSnapshot) {
    const occupant = snapshot.occupancy.getAt(tile)
    if (!occupant || occupant.id === hero.id) {
      return false
    }

    return (
      entityBehaviors.isArrivalInteractionEntity(occupant) &&
      !entityBehaviors.entersTarget(occupant, snapshot.getArrivalContext())
    )
  }

  function isEntrance(tile, snapshot = defaultSnapshot) {
    return entityBehaviors.entersTarget(
      snapshot.occupancy.getObjectAt(tile),
      snapshot.getArrivalContext()
    )
  }

  const isClosedFromAbove = (tile, snapshot = defaultSnapshot) =>
    isEntrance(tile, snapshot) &&
    !entityBehaviors.isEnteredFromAbove(snapshot.occupancy.getObjectAt(tile))

  function isTakenByOther(tile, hero, snapshot = defaultSnapshot) {
    const occupant = snapshot.occupancy.getAt(tile)
    return occupant !== null && occupant.id !== hero.id
  }

  // Whether the hero may go through `tile` on some route, walking on it or crossing it.
  function canCross(tile, hero) {
    const walkable = canStandOn(tile) && !isTakenByOther(tile, hero)
    return walkable || getCrossing()?.canCross(tile) === true
  }

  function createSearchRules(hero, snapshot, startTiles = [hero.tile]) {
    const { width, height } = map
    const tileCount = width * height
    const startMask = new Uint8Array(tileCount)
    for (const tile of startTiles) {
      if (map.inBounds(tile)) {
        startMask[tile.y * width + tile.x] = 1
      }
    }

    const canWalkOnFlags = new Int8Array(tileCount).fill(-1)
    const exploredFlags = new Int8Array(tileCount).fill(-1)
    const guardedFlags = new Int8Array(tileCount).fill(-1)
    const closedAboveFlags = new Int8Array(tileCount).fill(-1)

    const canWalkOn = (tile) =>
      cachedTileFlag(
        canWalkOnFlags,
        width,
        tile,
        (t) => snapshot.canStandOn(t) && !isTakenByOther(t, hero, snapshot)
      )
    const isExploredCached = (tile) =>
      cachedTileFlag(exploredFlags, width, tile, snapshot.isExplored)
    const isGuardedCached = (tile) =>
      cachedTileFlag(guardedFlags, width, tile, (t) => guardsAt(t, snapshot).length > 0)
    const isClosedAboveCached = (tile) =>
      cachedTileFlag(closedAboveFlags, width, tile, (t) => isClosedFromAbove(t, snapshot))
    const crossesEntranceTop = (from, to) =>
      (to.y < from.y && isClosedAboveCached(from)) || (to.y > from.y && isClosedAboveCached(to))

    const crossing = snapshot.getCrossing()
    const crossesOver = (tile, routeCost) =>
      crossing !== null && routeCost <= crossing.points && crossing.isOver(tile)
    const isStart = (tile) => startMask[tile.y * width + tile.x] === 1

    const canLeaveTile = (from, to, routeCost, visitsTarget) => {
      if (isStart(from)) {
        return true
      }
      if (crossesOver(from, routeCost) && crossing.canGoOnTo(to) && !visitsTarget) {
        return true
      }
      return canWalkOn(from) && (!isGuardedCached(from) || visitsTarget)
    }

    const canLeaveWith = (visitsTarget) => (from, to, routeCost) =>
      snapshot.canStep(from, to) &&
      !crossesEntranceTop(from, to) &&
      canLeaveTile(from, to, routeCost, visitsTarget)

    const canLeavePass = canLeaveWith(false)
    const canLeaveVisit = canLeaveWith(true)

    return {
      fromTile: hero.tile,
      map,
      canEndOn: snapshot.canEndOn,
      getStepCost: snapshot.getStepCost,
      canPass: (tile, routeCost) =>
        isExploredCached(tile) &&
        (canWalkOn(tile) || (crossesOver(tile, routeCost) && crossing.canCross(tile))),
      canLeave: canLeavePass,
      canLeaveTarget: (toTile) =>
        isVisitedFromNextTo(toTile, hero, snapshot) ? canLeaveVisit : canLeavePass
    }
  }

  function routeLookupFor(hero) {
    const key = getRouteCacheKey ? getRouteCacheKey() : null
    if (key && cachedRouteLookup && sameCacheKey(cachedRouteLookup.key, key)) {
      return cachedRouteLookup
    }
    const shared = key ? getSharedRouteLookup(key) : null
    if (shared) {
      cachedRouteLookup = shared
      return shared
    }

    const snapshot = currentSearchSnapshot()
    const rules = createSearchRules(hero, snapshot)
    const tree = buildRouteTree(rules)
    const lookup = { key, hero, snapshot, rules, tree }
    if (key) {
      cachedRouteLookup = lookup
      setSharedRouteLookup(key, lookup)
    }
    return lookup
  }

  function findRoute(hero, toTile) {
    if (getRouteCacheKey) {
      const lookup = routeLookupFor(hero)
      return lookup.tree.pathTo(toTile, {
        canEndOn: lookup.snapshot.canEndOn,
        canLeave: lookup.rules.canLeaveTarget(toTile)
      })
    }

    const snapshot = currentSearchSnapshot()
    const rules = createSearchRules(hero, snapshot)
    const visitsTarget = isVisitedFromNextTo(toTile, hero, snapshot)
    return findPath({
      ...rules,
      canLeave: (from, to, routeCost) => {
        const leave =
          visitsTarget && sameTile(to, toTile) ? rules.canLeaveTarget(toTile) : rules.canLeave
        return leave(from, to, routeCost)
      },
      toTile
    })
  }

  // The first step of `path`, up to `lastStepIndex`, that lands on a tile `isStop(tile)`.
  function firstStopStep(path, lastStepIndex, isStop) {
    const crossing = getCrossing()
    const lastCrossingStep = crossing ? Math.min(getStepCharges(path).length, lastStepIndex) : 0
    for (let stepIndex = 1; stepIndex <= lastStepIndex; stepIndex += 1) {
      const passesOver = stepIndex < lastCrossingStep && crossing.isOver(path[stepIndex])
      if (!passesOver && isStop(path[stepIndex])) {
        return stepIndex
      }
    }

    return null
  }

  const isGuarded = (tile) => guardsAt(tile).length > 0

  function interactionsWith(entities) {
    return entities.map((entity) => ({
      entityId: entity.id,
      kind: entityBehaviors.getArrivalInteraction(entity)?.movementInteractionKind,
      targetTile: entity.tile
    }))
  }

  // The part of `path` the hero walks and pays for before a battle on the way, or null when it
  // gets to the end of `path` without one.
  function getPathToBattle(path) {
    const hero = getHero()
    const toTile = path[path.length - 1]
    const visitsTargetFromNextTo = hero ? isVisitedFromNextTo(toTile, hero) : false
    const lastStepIndex = path.length - (visitsTargetFromNextTo ? 2 : 1)
    const guardedStep = firstStopStep(path, lastStepIndex, isGuarded)
    if (guardedStep !== null) {
      return path.slice(0, guardedStep + 1)
    }

    const target = occupancy.getAt(toTile)
    const fightsAtTarget =
      visitsTargetFromNextTo &&
      (entityBehaviors.guardsSurroundings(target) || guardsAt(toTile).length > 0)
    return fightsAtTarget ? path : null
  }

  // Whether the hero may plan a route ending on `toTile`: one holding an entity only when the hero
  // can interact with it.
  function canTarget(hero, toTile, snapshot = defaultSnapshot) {
    if (!snapshot.isExplored(toTile)) {
      return false
    }

    const destinationOccupant = snapshot.occupancy.getAt(toTile)
    return (
      !destinationOccupant ||
      destinationOccupant.id === hero.id ||
      (entityBehaviors.isArrivalInteractionEntity(destinationOccupant) &&
        !entityBehaviors.isSheltered(destinationOccupant, {
          ...snapshot.getArrivalContext(),
          standsOn: snapshot.occupancy.getObjectAt(toTile)
        }))
    )
  }

  function pathFromLookup(lookup, hero, toTile) {
    if (!canTarget(hero, toTile, lookup.snapshot)) {
      return null
    }
    const path = lookup.tree.pathTo(toTile, {
      canEndOn: lookup.snapshot.canEndOn,
      canLeave: lookup.rules.canLeaveTarget(toTile)
    })
    return path && path.length >= 2 ? path : null
  }

  // The route the hero would take to `toTile`, or null when it can't go there.
  function planRoute(toTile) {
    const hero = getHero()
    if (!hero?.tile) {
      return null
    }
    if (getRouteCacheKey) {
      return pathFromLookup(routeLookupFor(hero), hero, toTile)
    }
    if (!canTarget(hero, toTile)) {
      return null
    }
    const path = findRoute(hero, toTile)
    return path && path.length >= 2 ? path : null
  }

  // `planRoute` for each of `toTiles`, from one search, which gives up past `maxCost`. With `starts`
  // (see `findPaths`) the hero may set off from any of them, or already be on the tile.
  function planRoutes(toTiles, { maxCost, starts } = {}) {
    const hero = getHero()
    if (!hero?.tile) {
      return toTiles.map(() => null)
    }

    const snapshot = currentSearchSnapshot()
    const rules = createSearchRules(
      hero,
      snapshot,
      starts?.map(({ tile }) => tile)
    )
    const tree = buildRouteTree({
      ...rules,
      starts,
      maxCost
    })
    return toTiles.map((toTile) => {
      if (!canTarget(hero, toTile, snapshot)) {
        return null
      }
      const path = tree.pathTo(toTile, {
        canEndOn: snapshot.canEndOn,
        canLeave: rules.canLeaveTarget(toTile)
      })
      return path && (starts || path.length >= 2) ? path : null
    })
  }

  // What stands on `toTile` for the moving hero: nothing, an entity the arrival plan interacts
  // with, or an entity that blocks the hero from ending its route there.
  function resolveArrival(hero, toTile, arrivalPlan) {
    const occupant = occupancy.getAt(toTile)
    if (!occupant || occupant.id === hero.id) {
      return { blocked: false, interaction: null }
    }

    if (occupant.id !== toEntityIdOrNull(arrivalPlan?.entityId)) {
      return { blocked: true, interaction: null }
    }

    return {
      blocked: false,
      interaction: {
        entityId: occupant.id,
        kind: arrivalPlan.movementInteractionKind,
        targetTile: toTile,
        stopBeforeTarget: arrivalPlan.stopBeforeTarget
      }
    }
  }

  // Where the walk ends and what the hero does there, in order: the battles with the guards of
  // the first guarded tile it steps onto, else of the target it visits, then what stops a walk
  // over that tile, then the target itself.
  function planStop({ path, cappedStepCount, interaction }) {
    const walkedStepCount = interaction?.stopBeforeTarget ? cappedStepCount - 1 : cappedStepCount
    const stopStep = firstStopStep(
      path,
      walkedStepCount,
      (tile) => isGuarded(tile) || getWalkStopperAt(tile) !== null
    )
    if (stopStep !== null) {
      const entersTarget = interaction && stopStep === path.length - 1
      const stopTile = path[stopStep]
      const walkStopper = getWalkStopperAt(stopTile)
      return {
        executedStepCount: stopStep,
        interactions: [
          ...interactionsWith([...guardsAt(stopTile), ...(walkStopper ? [walkStopper] : [])]),
          ...(entersTarget ? [interaction] : [])
        ],
        chargesTargetStep: false
      }
    }

    if (!interaction) {
      return { executedStepCount: walkedStepCount, interactions: [], chargesTargetStep: false }
    }

    const targetGuards = interaction.stopBeforeTarget ? guardsAt(interaction.targetTile) : []
    return {
      executedStepCount: walkedStepCount,
      interactions: [...interactionsWith(targetGuards), interaction],
      // Visiting from the tile next to the target still costs the step onto it.
      chargesTargetStep: Boolean(interaction.stopBeforeTarget)
    }
  }

  // The selected route when it still leads from the hero to `toTile`, else a fresh one.
  function routeFor(hero, toTile, plannedPath) {
    const isStillValid = isValidPlannedPath({
      path: plannedPath,
      fromTile: hero.tile,
      toTile,
      map,
      canEndOn,
      canCross: (tile) => canCross(tile, hero)
    })
    if (isStillValid) {
      return plannedPath
    }

    const path = findRoute(hero, toTile)
    return path && path.length >= 2 ? path : null
  }

  // The steps the hero takes towards `toTile` today, or null when it can't set off.
  function planMove(toTile, plannedPath, arrivalPlan) {
    const hero = getHero()
    if (!hero) {
      return null
    }

    const path = routeFor(hero, toTile, plannedPath)
    if (!path) {
      return null
    }

    const totalStepCount = path.length - 1
    const stepCharges = getStepCharges(path).slice(0, totalStepCount)
    const cappedStepCount = stepCharges.length
    if (cappedStepCount < 1) {
      return null
    }

    const reachesTarget = cappedStepCount === totalStepCount
    const arrival = resolveArrival(hero, toTile, arrivalPlan)
    // A hero can only end its route on another entity's tile by interacting with it.
    if (reachesTarget && arrival.blocked) {
      return null
    }

    const interaction = reachesTarget ? arrival.interaction : null
    return {
      hero,
      path,
      stepCharges,
      cappedStepCount,
      ...planStop({ path, cappedStepCount, interaction })
    }
  }

  // Whether a stop asked for can take effect on `tile`: a hero passing over it goes on to the
  // first tile where nothing would have happened had they landed.
  function canStopOn(tile) {
    return (
      !getCrossing()?.isOver(tile) ||
      (canStandOn(tile) &&
        occupancy.getObjectAt(tile) === null &&
        !isGuarded(tile) &&
        getWalkStopperAt(tile) === null)
    )
  }

  // Walks the planned steps and returns the tile the hero ends on.
  async function walk({ hero, path, stepCharges, executedStepCount }, onTileReached) {
    let currentTile = { x: hero.tile.x, y: hero.tile.y }
    let lastStepDelayMs = 0
    for (let stepIndex = 0; stepIndex < executedStepCount; stepIndex += 1) {
      const stepTile = path[stepIndex + 1]
      const stepFromTile = currentTile
      lastStepDelayMs = clampDelayMs(getStepDelayMs(stepFromTile, stepTile))
      await sleep(lastStepDelayMs)
      // The step drawn while the hero waited is the one under way: a stop asked for then ends there.
      if (isStopRequested && (stepIndex === 0 || canStopOn(currentTile))) {
        break
      }
      currentTile = { x: stepTile.x, y: stepTile.y }
      onTileReached(currentTile)
      onStep({
        hero,
        from: stepFromTile,
        to: stepTile,
        isRouteEnd: stepIndex === path.length - 2
      })
      spendMovementPoints(stepCharges[stepIndex])
    }

    if (executedStepCount > 0) {
      await sleep(lastStepDelayMs)
    }
  }

  async function moveHeroTo(toTile, { path: plannedPath = null, arrivalPlan = null } = {}) {
    if (isMoving) {
      return false
    }

    const plan = planMove(toTile, plannedPath, arrivalPlan)
    if (!plan) {
      return false
    }

    const {
      hero,
      path,
      stepCharges,
      cappedStepCount,
      interactions,
      chargesTargetStep,
      executedStepCount
    } = plan
    const fromTile = { x: hero.tile.x, y: hero.tile.y }
    let currentTile = fromTile
    isMoving = true
    isStopRequested = false
    onMoveStart({
      hero,
      from: fromTile,
      targetTile: toTile,
      reachedTile: path[executedStepCount],
      cappedStepCount
    })
    const isStoppedEarly = () => !sameTile(currentTile, path[executedStepCount])
    try {
      await walk(plan, (tile) => {
        currentTile = tile
      })

      if (chargesTargetStep && !isStoppedEarly()) {
        spendMovementPoints(stepCharges[cappedStepCount - 1])
      }
    } finally {
      isMoving = false
      isStopRequested = false
      onMoveFinish({
        hero,
        from: fromTile,
        targetTile: toTile,
        reachedTile: currentTile,
        cappedStepCount,
        interactions: (isStoppedEarly() ? [] : interactions).map(
          ({ kind, entityId, targetTile }) => ({
            kind,
            entityId,
            targetTile
          })
        )
      })
    }

    return true
  }

  // The hero finishes the step under way and takes no other.
  function stop() {
    if (isMoving) {
      isStopRequested = true
    }
  }

  // The battles a hero fights on arriving at `tile` without walking there.
  function battlesOnArrivalAt(tile) {
    return interactionsWith(guardsAt(tile))
  }

  // Whether something stands under the hero to visit again, and what the hero does with it. An
  // object open to the hero has no interaction: arriving there is the whole visit.
  function visitHere() {
    const tile = getHero()?.tile
    if (!tile) {
      return null
    }

    const object = occupancy.getObjectAt(tile)
    if (entityBehaviors.isOpenTo(object, getArrivalContext())) {
      return { tile, interaction: null }
    }

    const visited = isEntrance(tile) ? object : getWalkStopperAt(tile)
    return visited ? { tile, interaction: interactionsWith([visited])[0] } : null
  }

  return {
    planRoute,
    planRoutes,
    getPathToBattle,
    battlesOnArrivalAt,
    visitHere,
    moveHeroTo,
    stop
  }
}
