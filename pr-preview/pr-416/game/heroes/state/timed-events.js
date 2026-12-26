export const timedEventsSlice = {
  key: 'timedEvents',
  initial: () => ({ lastDay: 0 }),
  on: {
    'fact.timedEvent.happened': (_timedEvents, { turnNumber }) => ({ lastDay: turnNumber })
  }
}

export const haveTimedEventsHappened = (state, turnNumber) =>
  state.timedEvents.lastDay >= turnNumber
