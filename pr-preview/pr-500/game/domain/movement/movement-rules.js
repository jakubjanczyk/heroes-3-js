const NO_MOVEMENT_TRAITS = Object.freeze({ flight: null, waterWalk: null })

// Content can pass its own movement rules. Without them every step costs 1 movement point.
const ONE_POINT_PER_STEP = Object.freeze({
  stepCost: () => 1,
  chargeSteps: ({ path, remainingMovementPoints }) => {
    const stepCount = Math.max(0, path.length - 1)
    const affordableSteps = Math.min(stepCount, Math.max(0, Math.floor(remainingMovementPoints)))
    return new Array(affordableSteps).fill(1)
  },
  movementOf: () => NO_MOVEMENT_TRAITS,
  canLandFromBoat: () => true
})

// `movementOf(state, heroId)` is what about the hero changes their steps today: `flight` and
// `waterWalk`, null unless they can, and whatever else the content's rules read. Its fields are
// passed on to:
// `stepCost({ map, from, to, canLand, ...movement })`, what the route search minimises;
// `chargeSteps({ map, path, remainingMovementPoints, canLand, lastStepEndsDay, ...movement })`, what
// each step of `path` the hero can still take today costs; steps beyond it wait for another day.
// Either lets a hero cross tiles they can't land on (`canLand(tile)` is false) as long as they
// land again today.
// `canLandFromBoat(state, tile)` can refuse a landing on a shore tile that is otherwise clear.
const movementRulesCache = new WeakMap()

export function resolveMovementRules(rules) {
  if (!rules || typeof rules !== 'object') {
    return ONE_POINT_PER_STEP
  }
  const cached = movementRulesCache.get(rules)
  if (cached) {
    return cached
  }
  const resolved = Object.freeze({
    stepCost: rules.stepCost ?? ONE_POINT_PER_STEP.stepCost,
    chargeSteps: rules.chargeSteps ?? ONE_POINT_PER_STEP.chargeSteps,
    movementOf: rules.movementOf ?? ONE_POINT_PER_STEP.movementOf,
    canLandFromBoat: rules.canLandFromBoat ?? ONE_POINT_PER_STEP.canLandFromBoat
  })
  movementRulesCache.set(rules, resolved)
  return resolved
}
