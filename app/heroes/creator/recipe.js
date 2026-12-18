export const ranges = { pattern: [0, 3], health: [1, 100], attack: [1, 30], defense: [1, 30] }

export function parseRecipe(text) {
  if (typeof text !== 'string' || text.length > 512) return null
  try {
    const { version, prefix, coat, wings, crest, pattern, health, attack, defense } =
      JSON.parse(text)
    if (
      version !== 1 ||
      typeof prefix !== 'string' ||
      !/^\p{L}{1,12}$/u.test(prefix) ||
      /^royal$/i.test(prefix)
    )
      return null
    if (
      ![coat, wings, crest].every(
        (color) => typeof color === 'string' && /^#[a-f0-9]{6}$/.test(color)
      )
    )
      return null
    const stats = { pattern, health, attack, defense }
    for (const [key, [min, max]] of Object.entries(ranges)) {
      const value = stats[key]
      if (!Number.isInteger(value) || value < min || value > max) return null
    }
    return { version, prefix, coat, wings, crest, ...stats }
  } catch {
    return null
  }
}

export function gameOptions({ prefix, health, attack, defense }) {
  return {
    customizeDefinitions(definitions) {
      const { monsters } = definitions
      const name = `${prefix} Griffin`
      const griffin = { ...monsters.GRIFFIN, name, namePlural: `${name}s`, health, attack, defense }
      return { ...definitions, monsters: { ...monsters, GRIFFIN: griffin } }
    }
  }
}

export function saveName(base, recipe) {
  return `${base}/griffin/${JSON.stringify(recipe)}`
}
