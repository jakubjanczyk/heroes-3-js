export function showHeroPortrait(element, name) {
  element.textContent = name?.charAt(0) ?? ''
  if (name) element.dataset.heroPortrait = name
  else delete element.dataset.heroPortrait
}
