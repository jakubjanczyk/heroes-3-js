import { fillArmySlots } from './hero-box.js'

export function renderGarrisonBox(container, document, { name, garrison }) {
  const box = document.getElementById('garrison-box-template').content.cloneNode(true)

  box.querySelector('.garrison-box__name').textContent = name
  fillArmySlots(document, box, garrison)

  container.classList.add('garrison-box')
  container.replaceChildren(box)
}
