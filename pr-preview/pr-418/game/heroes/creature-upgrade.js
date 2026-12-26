function upgradeCost(creature, upgraded, count, percent = 100) {
  return Object.fromEntries(
    Object.entries(upgraded.cost ?? {})
      .map(([resourceType, amount]) => [
        resourceType,
        Math.floor((Math.max(0, amount - (creature.cost?.[resourceType] ?? 0)) * percent) / 100) *
          count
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

export function hillFortUpgrade({ stack, monsters, upgradeCostPercent }) {
  const creature = monsters?.[stack?.creature]
  const upgraded = monsters?.[creature?.upgradesTo]
  if (!upgraded) {
    return null
  }
  const percent = upgradeCostPercent[(creature.tier ?? 1) - 1] ?? 100
  return {
    creature: creature.upgradesTo,
    cost: upgradeCost(creature, upgraded, stack.count, percent)
  }
}
