import { griffinVariants } from '../presentation/griffin-variant.js'
import { gameOptions, parseRecipe, saveName } from './recipe.js'

export async function customGame(text, base) {
  const recipe = parseRecipe(text)
  if (!recipe) throw new Error('Invalid Griffin recipe. Check the link or create a new design.')
  griffinVariants.set(document, { name: `${recipe.prefix} Griffin`, recipe })
  return { dbName: saveName(base, recipe), config: gameOptions(recipe) }
}
