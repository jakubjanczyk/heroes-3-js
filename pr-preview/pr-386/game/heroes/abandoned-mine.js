export const BATTLE_DEFENDER_MINE_GUARDS = 'MINE_GUARDS'

export const ABANDONED_MINE_TERRAIN = 'subterranean'

export const isAbandonedMine = (mineType, definitions) =>
  Array.isArray(definitions?.mines?.[mineType]?.incomes)

function rollGuards({ creature, min, max }, random) {
  return [{ creature, count: min + Math.floor(random() * (max - min + 1)) }]
}

function rollIncome(incomes, resources, random) {
  const possible = resources
    ? incomes.filter(({ resource }) => resources.includes(resource))
    : incomes
  return possible[Math.floor(random() * possible.length)]
}

// A mine a player already owns has no guards left.
export function rollAbandonedMine(mine, definitions, random) {
  const { guards, incomes } = definitions.mines[mine.type]
  return {
    income: rollIncome(incomes, mine.resources, random),
    guards: mine.owner ? [] : (mine.guards ?? rollGuards(guards, random))
  }
}
