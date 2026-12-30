import { fillArmySlots, renderArmyStack } from './hero-box.js'
import { showBuilding, showFort } from './town-box.js'

export const RECRUITS_FROM_PORTAL = 'portal'

function showVisitingHero(place, name) {
  place.setAttribute('role', 'img')
  place.setAttribute('aria-label', name)
  place.textContent = name.charAt(0)
}

function renderCreatureButton(document, { name, count, recruitsFrom }) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'kingdom-overview__creature'
  button.dataset.recruitsFrom = recruitsFrom
  button.setAttribute('aria-label', `Recruit ${name}`)
  button.append(renderArmyStack(document, { name, count }))
  button.querySelector('.army-slot__creature').removeAttribute('title')
  return button
}

function showCreatures(document, row, creatures, portalOffer) {
  const [growthPlaces, hirePlaces] = row.querySelectorAll('.kingdom-overview__creature-places')
  creatures.forEach((creature, index) => {
    if (creature) {
      const { name, growth, available } = creature
      const recruitsFrom = String(index + 1)
      growthPlaces.children[index].append(
        renderCreatureButton(document, { name, count: `+${growth}`, recruitsFrom })
      )
      hirePlaces.children[index].append(
        renderCreatureButton(document, { name, count: available, recruitsFrom })
      )
    }
  })
  if (portalOffer) {
    const place = document.createElement('li')
    place.className = 'army-slot'
    const [{ name }] = portalOffer.recruits
    place.append(
      renderCreatureButton(document, {
        name,
        count: portalOffer.available,
        recruitsFrom: RECRUITS_FROM_PORTAL
      })
    )
    hirePlaces.append(place)
  }
}

export function renderTownRow(
  document,
  { townId, name, hall, fort, goldIncome, garrison, visitingHero, creatures, portalOffer }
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
  showCreatures(document, row, creatures, portalOffer)
  return row
}
