const ORDINARY_WEEK = [0.99, 0]
const CREATURE_MONTH = 0

export const A_GROUP = 0
const NO_GROUP = 0.99

export function rollsInTurn(...values) {
  let next = 0
  return () => {
    const value = values[next % values.length]
    next += 1
    return value
  }
}

export const monthOfOnlyMonthCreature = () =>
  rollsInTurn(...ORDINARY_WEEK, ...ORDINARY_WEEK, ...ORDINARY_WEEK, CREATURE_MONTH, 0)

export function groupOnFreeTile(number, sizeRoll = 0) {
  const tilesBefore = new Array(number - 1).fill(NO_GROUP)
  const rolls = [...tilesBefore, A_GROUP, sizeRoll]
  return () => rolls.shift() ?? NO_GROUP
}
