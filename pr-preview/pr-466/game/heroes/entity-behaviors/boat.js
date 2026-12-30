import { isAboard } from '../../state/queries.js'

export const boatBehavior = Object.freeze({
  kind: 'BOAT',
  // Boats move, so the state holds where they are.
  occupiesOwnTile: false,
  isOpenTo: ({ state, heroId }) => !isAboard(state, heroId)
})
