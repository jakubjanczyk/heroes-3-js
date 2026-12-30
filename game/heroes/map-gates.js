import { heroIdAt, heroOwner } from '../state/queries.js'

export const MONOLITH_NO_LONGER_WORKS =
  'This structure is obviously a travel gate, but it no longer appears to be functioning.'

function isBlockedByOwnHero({ state, heroId, tile }) {
  const standingThere = heroIdAt(state, tile)
  return standingThere !== null && heroOwner(state, standingThere) === heroOwner(state, heroId)
}

const GATE_KINDS = Object.freeze({
  MONOLITH: {
    definitionOf: ({ type }, definitions) => definitions.monoliths[type],
    isExitBlocked: isBlockedByOwnHero
  }
})

export const isMapGate = ({ kind }) => Object.hasOwn(GATE_KINDS, kind)

export function gateExits({ state, definitions, gates, gate, heroId }) {
  const { definitionOf, isExitBlocked } = GATE_KINDS[gate.kind]
  const { set } = definitionOf(gate, definitions)

  function isConnected(other) {
    if (other.kind !== gate.kind || other.id === gate.id) {
      return false
    }
    const definition = definitionOf(other, definitions)
    return definition.isExit && definition.set === set
  }

  return gates
    .filter(isConnected)
    .map(({ id, tile }) => ({ id, tile }))
    .filter(({ tile }) => !isExitBlocked({ state, heroId, tile }))
}
