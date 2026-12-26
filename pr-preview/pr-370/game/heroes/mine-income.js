// An Abandoned Mine's income is drawn when the game starts; any other mine's is its type's.
export function incomeOfMine(mine, definitions) {
  return mine?.income ?? definitions?.mines?.[mine?.type]?.income ?? null
}

// Sums the daily income of the given mines per resource type, e.g. { GOLD_PILE: 2000 }.
export function dailyIncomeOfMines({ mines, definitions = {} }) {
  const income = {}

  for (const mine of mines) {
    const mineIncome = incomeOfMine(mine, definitions)
    const amount = Number(mineIncome?.amount)
    if (typeof mineIncome?.resource !== 'string' || !Number.isFinite(amount) || amount <= 0) {
      continue
    }

    income[mineIncome.resource] = (income[mineIncome.resource] ?? 0) + amount
  }

  return income
}
