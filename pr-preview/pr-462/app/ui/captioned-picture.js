export function renderPicture(document, { picture, initials, isSpellScroll, isArtifact, player }) {
  const icon = document.createElement('span')
  icon.className = 'captioned-picture'
  icon.classList.toggle('captioned-picture--spell-scroll', Boolean(isSpellScroll))
  icon.classList.toggle('captioned-picture--artifact', Boolean(isArtifact))
  icon.setAttribute('aria-hidden', 'true')
  if (player) {
    icon.classList.add('captioned-picture--flag')
    icon.dataset.player = player
  }
  if (picture) {
    icon.style.backgroundImage = `url('${picture}')`
  }
  if (initials) {
    icon.dataset.initials = initials
  }
  return icon
}

export function renderCaption(document, { amount, caption }) {
  const lines = caption ?? [String(amount)]
  return lines.map((text) => {
    const line = document.createElement('span')
    line.textContent = text
    return line
  })
}
