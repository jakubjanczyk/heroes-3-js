import { hasSpellBook } from '../../../game/heroes/spell-book.js'
import { renderArtifactPicture, SPELL_BOOK_PICTURE, showArtifactFrames } from './artifacts.js'

const SPELL_BOOK_HELP = 'Left-click on the spell book to view your spells.'

export const FIRST_ARTIFACT_LIST = 'equipped'

function renderSpellBookButton(document) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'kingdom-overview__spell-book-button'
  button.dataset.status = 'View Spells'
  button.dataset.help = SPELL_BOOK_HELP
  const picture = document.createElement('img')
  picture.src = SPELL_BOOK_PICTURE
  picture.alt = 'Spell Book'
  button.append(picture)
  return button
}

export function showArtifactList(row, listName) {
  for (const button of row.querySelectorAll('[data-shows-artifacts]')) {
    button.setAttribute('aria-pressed', String(button.dataset.showsArtifacts === listName))
  }
  for (const list of row.querySelectorAll('[data-artifacts]')) {
    list.hidden = list.dataset.artifacts !== listName
  }
}

export function fillArtifactLists(document, row, hero, definitions) {
  const backpackFrames = row.querySelectorAll('.kingdom-overview__backpack-places > li')
  showArtifactFrames({
    slotFrames: row.querySelectorAll('[data-artifact-slot]'),
    backpackFrames,
    artifacts: hero.artifacts,
    definitions,
    renderPicture: (artifact) =>
      renderArtifactPicture(document, artifact, 'kingdom-overview__artifact-picture')
  })
  if (hasSpellBook(hero)) {
    row.querySelector('.kingdom-overview__spell-book').append(renderSpellBookButton(document))
  }
  const fitsWhole = (hero.artifacts?.backpack?.length ?? 0) <= backpackFrames.length
  for (const arrow of row.querySelectorAll('.kingdom-overview__backpack-arrow')) {
    arrow.disabled = fitsWhole
  }
}
