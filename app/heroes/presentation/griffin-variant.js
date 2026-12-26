export const griffinVariants = new WeakMap()

export function applyPlumage(element, recipe) {
  for (const key of ['coat', 'wings', 'crest', 'pattern'])
    element.style.setProperty(`--griffin-${key}`, recipe[key])
}
