import { griffinVariants } from '../presentation/griffin-variant.js'
import { generate } from './generate.js'
import { gameOptions, parseRecipe, saveName } from './recipe.js'

export async function customGame(text, base) {
  const recipe = parseRecipe(text)
  if (!recipe) throw new Error('Invalid Griffin recipe. Check the link or create a new design.')
  const art = await generate(recipe)
  griffinVariants.set(document, { name: `${recipe.prefix} Griffin`, art })
  return { dbName: saveName(base, recipe), config: gameOptions(recipe) }
}
