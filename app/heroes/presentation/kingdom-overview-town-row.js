import { fillArmySlots } from './hero-box.js'
import { showBuilding, showFort } from './town-box.js'

function showVisitingHero(place, name) {
  place.setAttribute('role', 'img')
  place.setAttribute('aria-label', name)
  place.textContent = name.charAt(0)
}

export function renderTownRow(
  document,
  { townId, name, hall, fort, goldIncome, garrison, visitingHero }
) {
  const row = document
    .getElementById('kingdom-overview-town-template')
    .content.firstElementChild.cloneNode(true)
  const picture = row.querySelector('.kingdom-overview__town-picture')
  row.dataset.townId = townId
  picture.setAttribute('aria-label', name)
  row.querySelector('.kingdom-overview__name').textContent = name
  showBuilding(row.querySelector('.kingdom-overview__hall'), hall)
  showFort(row.querySelector('.kingdom-overview__fort'), fort)
  row.querySelector('.kingdom-overview__income').textContent = String(goldIncome)

  const [garrisonHalf, visitingHalf] = row.querySelectorAll('.kingdom-overview__town-army')
  fillArmySlots(document, garrisonHalf, garrison)
  if (visitingHero) {
    showVisitingHero(visitingHalf.querySelector('.kingdom-overview__hero-place'), visitingHero.name)
    fillArmySlots(document, visitingHalf, visitingHero.army)
  }
  return row
}
