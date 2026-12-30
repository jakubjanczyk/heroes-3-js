import { renderDescriptionPopup } from './artifacts.js'
import { renderDwellingBox } from './building-popup.js'
import { renderArmyStack } from './hero-box.js'

export function renderGrowthPopup(document, { name, singularName, growth, growthParts }) {
  const picture = document.createElement('div')
  picture.className = 'army-slot info-popup__creature'
  picture.append(renderArmyStack(document, { name }))
  return renderDescriptionPopup(document, {
    title: '',
    lines: [`Weekly ${singularName} growth is ${growth}`, ...growthParts.map(({ line }) => line)],
    picture
  })
}

export function renderForHirePopup(document, { available, recruits }) {
  const { name, cost } = recruits.at(-1)
  return renderDwellingBox(document, { name, dwelling: { creaturePlural: name, available, cost } })
}
