export function skeletonOf(creatureId, monsters) {
  return monsters?.[creatureId]?.skeletonTransformsTo ?? 'SKELETON'
}

export function transformedArmy(army, slots, monsters) {
  return army.map((stack, slot) =>
    stack && slots.includes(slot)
      ? { ...stack, creature: skeletonOf(stack.creature, monsters) }
      : stack
  )
}

export function hasSkeletonTransformer(buildings, built) {
  return [...built].some((buildingId) => buildings[buildingId]?.skeletonTransformer)
}
