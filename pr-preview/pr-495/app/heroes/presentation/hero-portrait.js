import { sheetLoader } from '../gradients/loader.js'

const prepareHeroPortraits = sheetLoader('hero-portraits')

export function showHeroPortrait(element, name, document = element.ownerDocument) {
  element.textContent = name.charAt(0)
  // Only a matching rule in the loaded pack hides the initial.
  element.dataset.heroPortrait = name.toUpperCase().replaceAll(' ', '_')
  prepareHeroPortraits(document)
}
