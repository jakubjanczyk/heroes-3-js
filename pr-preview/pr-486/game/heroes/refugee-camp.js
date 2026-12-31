export function rollRefugees({ monsters, random }) {
  const pool = Object.entries(monsters).filter(([, { growth }]) => growth > 0)
  if (pool.length === 0) {
    return null
  }
  const [creature, { growth }] = pool[Math.floor(random() * pool.length)]
  return { creature, count: growth }
}
