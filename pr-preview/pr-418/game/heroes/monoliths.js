import { heroIdAt, heroOwner } from '../state/queries.js'

export const MONOLITH_NO_LONGER_WORKS =
  'This structure is obviously a travel gate, but it no longer appears to be functioning.'

export function monolithExits({ state, definitions, monoliths, monolith, heroId }) {
  const { set } = definitions.monoliths[monolith.type]
  const owner = heroOwner(state, heroId)

  function isBlockedByOwnHero(tile) {
    const standingThere = heroIdAt(state, tile)
    return standingThere !== null && heroOwner(state, standingThere) === owner
  }

  return monoliths.filter(({ id, type, tile }) => {
    const other = definitions.monoliths[type]
    return id !== monolith.id && other.isExit && other.set === set && !isBlockedByOwnHero(tile)
  })
}
