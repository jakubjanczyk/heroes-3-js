export function shortCreatureName(name) {
  const words = name.split(/\s+/).filter(Boolean)
  if (words.length === 1) {
    return words[0].slice(0, 5)
  }
  return words.map((word) => word.slice(0, 3)).join('')
}
