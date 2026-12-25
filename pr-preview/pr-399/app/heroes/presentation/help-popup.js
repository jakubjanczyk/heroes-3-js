// Shown in the middle of the map, not at the pointer as the map's popup is.
export function openHelpPopup(document, host, map, { title, text }) {
  const popup = document.createElement('div')
  popup.className = 'info-popup info-popup--help message-box'
  popup.setAttribute('role', 'tooltip')
  popup.setAttribute('aria-label', title ?? text)

  if (title) {
    const heading = document.createElement('h2')
    heading.className = 'info-popup__title'
    heading.textContent = title
    popup.append(heading)
  }
  const line = document.createElement('p')
  line.className = 'info-popup__line'
  line.textContent = text
  popup.append(line)

  host.appendChild(popup)
  const { width, height } = popup.getBoundingClientRect()
  const { left, top, right, bottom } = map.getBoundingClientRect()
  popup.style.left = `${(left + right - width) / 2}px`
  popup.style.top = `${(top + bottom - height) / 2}px`
  return popup
}
