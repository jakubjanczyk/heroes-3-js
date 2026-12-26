export const grailSlice = {
  key: 'grail',
  initial: () => null,
  on: {
    'fact.grail.buried': (_grail, { tile, crossOffset }) => ({ tile, crossOffset })
  }
}

export function buriedGrail(state) {
  return state.grail ?? null
}
