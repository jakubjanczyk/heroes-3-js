import { emptyBoatIdAt, heroIdAt, heroOwner } from '../state/queries.js'
import { lossInWhirlpool } from './whirlpools.js'

export const MONOLITH_NO_LONGER_WORKS =
  'This structure is obviously a travel gate, but it no longer appears to be functioning.'

function isBlockedByOwnHero({ state, heroId, tile }) {
  const standingThere = heroIdAt(state, tile)
  return standingThere !== null && heroOwner(state, standingThere) === heroOwner(state, heroId)
}

const isTaken = ({ state, tile }) =>
  heroIdAt(state, tile) !== null || emptyBoatIdAt(state, tile) !== null

const GATE_KINDS = Object.freeze({
  MONOLITH: {
    definitionOf: ({ type }, definitions) => definitions.monoliths[type],
    isExitBlocked: isBlockedByOwnHero
  },
  WHIRLPOOL: {
    definitionOf: ({ type }, definitions) => definitions.whirlpools[type],
    isExitBlocked: isTaken,
    armyLoss: lossInWhirlpool
  }
})

export const isMapGate = ({ kind }) => Object.hasOwn(GATE_KINDS, kind)

// null when the trip costs the hero no creatures.
export const armyLossInGate = (gate, hero, definitions) =>
  GATE_KINDS[gate.kind].armyLoss?.(hero, definitions) ?? null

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

  const exitsOf = (other) =>
    [{ x: 0, y: 0 }, ...(definitionOf(other, definitions).entrances ?? [])].map(({ x, y }) => ({
      id: other.id,
      tile: { x: other.tile.x + x, y: other.tile.y + y }
    }))

  return gates
    .filter(isConnected)
    .flatMap(exitsOf)
    .filter(({ tile }) => !isExitBlocked({ state, heroId, tile }))
}
