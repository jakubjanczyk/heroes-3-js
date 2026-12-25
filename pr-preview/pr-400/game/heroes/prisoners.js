import { isRemoved } from '../state/queries.js'

const isPrison = (entity) => entity.kind === 'PRISON'

export function prisonersOf(entities) {
  return entities.filter(isPrison).map(({ prisoner }) => prisoner)
}

export function prisonersStillHeld(entities, state) {
  return prisonersOf(entities.filter(({ id }) => !isRemoved(state, id)))
}

export function prisonerWithKit(prisoner, { army, warMachines = [] }) {
  return {
    ...prisoner,
    army: army ?? prisoner.army,
    artifacts: [...(prisoner.artifacts ?? []), ...warMachines]
  }
}

export function prisonerInFact(scenario, { entityId, ...kit }) {
  const { prisoner } = scenario.entities.find(({ id }) => id === entityId)
  return prisonerWithKit(prisoner, kit)
}
