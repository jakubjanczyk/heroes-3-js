import { heroOfTheGame } from './secondary-skills.js'
import { sumIncomes } from './town-income.js'

export function specialtyOf(hero, definitions) {
  return heroOfTheGame(definitions?.heroes, hero?.name)?.specialty ?? null
}

export function specialtyIncomeOf(heroes, definitions) {
  return sumIncomes(
    heroes.map((hero) => heroOfTheGame(definitions?.heroes, hero.name)?.dailyIncome ?? {})
  )
}
