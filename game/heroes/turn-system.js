import { toMovementPointsOrNull } from '../domain/value-objects/movement-points.js'
import { heroMovementPoints, heroOwner, isAboard } from '../state/queries.js'
import { artifactLandMovementPoints, artifactSeaMovementPoints } from './artifacts.js'
import { calendarDateOfTurn } from './calendar.js'
import { heroFullMovementPoints, kingdomSeaMovementPoints } from './movement-points.js'
import { kingdomBonusesOfPlayer } from './state/hero-details.js'

export function decideSpendMovementPoints(state, { heroId, amount }) {
  const movementPoints = heroMovementPoints(state, heroId)
  const stepCount = toMovementPointsOrNull(amount)
  if (!movementPoints || stepCount === null || stepCount < 1 || stepCount > movementPoints.value) {
    return null
  }

  return { heroId, value: movementPoints.value - stepCount, max: movementPoints.max }
}

// A skill learned, or a boat boarded or left, during the day changes the hero's maximum at once,
// not the points left today.
export function decideMaxMovementPoints(state, { heroId, definitions }) {
  const movementPoints = heroMovementPoints(state, heroId)
  const max = heroFullMovementPoints(state, heroId, definitions)
  return movementPoints && max !== movementPoints.max
    ? { heroId, value: movementPoints.value, max }
    : null
}

function weekMovementPointsOn(state, heroId, turnNumber) {
  const isNewWeek = calendarDateOfTurn(turnNumber).day === 1
  return isNewWeek ? 0 : (state.heroDetails?.[heroId]?.weekBonus?.movementPoints ?? 0)
}

function bonusMovementPointsOn(state, heroId, turnNumber, definitions) {
  const artifacts = state.heroDetails?.[heroId]?.artifacts
  if (isAboard(state, heroId)) {
    return (
      artifactSeaMovementPoints(artifacts, definitions) +
      kingdomSeaMovementPoints(kingdomBonusesOfPlayer(state, heroOwner(state, heroId)))
    )
  }
  return (
    weekMovementPointsOn(state, heroId, turnNumber) +
    artifactLandMovementPoints(artifacts, definitions)
  )
}

// More than the full points for the rest of the week after the Stables and for the artifacts worn
// as the day starts.
export function newDayMovementPoints({ state, heroId, turnNumber, definitions }) {
  const max = heroFullMovementPoints(state, heroId, definitions)
  return { value: max + bonusMovementPointsOn(state, heroId, turnNumber, definitions), max }
}
