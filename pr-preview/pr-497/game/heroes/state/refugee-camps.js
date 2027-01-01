import { calendarDateOfTurn } from '../calendar.js'

export const refugeeCampsSlice = {
  key: 'refugeeCamps',
  initial: () => ({}),
  on: {
    'fact.refugeeCamp.creatureRolled': (camps, { entityId, creature, count }) => ({
      ...camps,
      [entityId]: { creature, available: count }
    }),
    'fact.dwelling.creatures.recruited': (camps, { entityId, count }) => {
      const camp = camps[entityId]
      return camp
        ? { ...camps, [entityId]: { ...camp, available: Math.max(0, camp.available - count) } }
        : camps
    },
    'fact.turn.ended': (camps, { turnNumber }) =>
      calendarDateOfTurn(turnNumber).day === 1 ? {} : camps
  }
}

export function refugeesAt(state, entityId) {
  return state.refugeeCamps?.[entityId] ?? null
}
