export const boatBehavior = Object.freeze({
  kind: 'BOAT',
  // Boats move, so the state holds where they are.
  occupiesOwnTile: false,
  isOpenTo: ({ aboard }) => !aboard
})
