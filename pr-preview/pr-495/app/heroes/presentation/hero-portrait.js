import { prepareHeroPortraits } from '../gradients/castle.js'

// Row order in the four-column portrait sheet. Custom heroes keep their initial.
export const portraitNames = [
  'Lord Haart',
  'Valeska',
  'Orrin',
  'Edric',
  'Adela',
  'Ingham',
  'Sanya',
  'Theodorus',
  'Ivor',
  'Gem',
  'Ufretin',
  'Kyrre',
  'Fiona',
  'Gretchin',
  'Sandro',
  'Galthran'
]

export function showHeroPortrait(element, name, document = element.ownerDocument) {
  element.textContent = name.charAt(0)
  const index = portraitNames.indexOf(name)
  if (index < 0) delete element.dataset.heroPortrait
  else {
    prepareHeroPortraits(document)
    element.dataset.heroPortrait = String(index)
  }
}
