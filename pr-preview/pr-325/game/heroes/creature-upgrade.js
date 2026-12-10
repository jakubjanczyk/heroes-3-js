function upgradeCost(creature, upgraded, count) {
  return Object.fromEntries(
    Object.entries(upgraded.cost ?? {})
      .map(([resourceType, amount]) => [
        resourceType,
        Math.max(0, amount - (creature.cost?.[resourceType] ?? 0)) * count
      ])
      .filter(([, amount]) => amount > 0)
  )
}

export function stackUpgrade({ stack, buildings, built, monsters }) {
  const creature = monsters?.[stack?.creature]
  const upgradedId = creature?.upgradesTo
  const isRecruitedHere = [...built].some(
    (buildingId) => buildings[buildingId]?.creature === upgradedId
  )
  if (!upgradedId || !monsters[upgradedId] || !isRecruitedHere) {
    return null
  }
  return {
    creature: upgradedId,
    name: monsters[upgradedId].name,
    cost: upgradeCost(creature, monsters[upgradedId], stack.count)
  }
}
