export const BORDER_GUARD_PASS_QUESTION =
  'As you reign in your horse, a guard steps up to you, "Welcome.  I have received word of your arrival.  Do you wish to pass at this time?"'
export const BORDER_GUARD_NO_KEY =
  '"No one told me of your coming," says the Border Guard.  "I cannot let you pass.  Perhaps you should first seek a Keymaster\'s Tent."'

export function playerHasKey(state, player, key, definitions) {
  return Object.values(state.visitableObjects ?? {}).some(
    (object) =>
      object.kind === 'BONUS_OBJECT' &&
      definitions?.bonusObjects?.[object.type]?.key === key &&
      object.visitedBy.includes(player)
  )
}

export function borderGuardKey(entity, definitions) {
  return definitions?.borderGuards?.[entity.type]?.key ?? null
}
