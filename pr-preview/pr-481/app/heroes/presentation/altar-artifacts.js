import { ALTAR_CAPACITY } from '../../../game/heroes/altar-of-sacrifice.js'
import { APP_COMMAND_ALTAR_SACRIFICE_REQUESTED } from '../events.js'
import { renderDescriptionPopup } from './artifacts.js'

export function createAltarArtifacts({ document, onRefused }) {
  let view = null
  let placed = []

  function artifactItem(artifact) {
    const item = document.createElement('li')
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'altar__artifact'
    button.dataset.artifactIndex = String(view.artifacts.indexOf(artifact))
    const name = document.createElement('span')
    name.className = 'altar__artifact-name'
    name.textContent = artifact.name
    const experience = document.createElement('span')
    experience.textContent = artifact.experience ? `${artifact.experience} exp` : ''
    button.setAttribute(
      'aria-label',
      [artifact.name, experience.textContent].filter(Boolean).join(', ')
    )
    button.append(name, experience)
    item.append(button)
    return item
  }

  function emptyPlace() {
    const item = document.createElement('li')
    item.className = 'altar__artifact altar__artifact--empty'
    item.setAttribute('aria-hidden', 'true')
    return item
  }

  function place(artifacts) {
    const added = artifacts.filter((artifact) => artifact.experience && !placed.includes(artifact))
    placed = [...placed, ...added].slice(0, ALTAR_CAPACITY)
  }

  function move(artifact) {
    if (placed.includes(artifact)) {
      placed = placed.filter((candidate) => candidate !== artifact)
    } else if (artifact.experience) {
      place([artifact])
    } else {
      onRefused()
    }
  }

  function artifactAt(target) {
    const button = target.closest('[data-artifact-index]')
    return button ? view.artifacts[Number(button.dataset.artifactIndex)] : null
  }

  return {
    open(detail) {
      view = detail
      placed = []
    },
    render(part) {
      const heroTitle = `${view.heroName}'s Artifacts`
      part('hero-title').textContent = heroTitle
      part('hero').setAttribute('aria-label', heroTitle)
      part('altar-title').textContent = 'Sacrifice artifacts for experience'
      part('hero').replaceChildren(
        ...view.artifacts.filter((artifact) => !placed.includes(artifact)).map(artifactItem)
      )
      part('altar').replaceChildren(
        ...placed.map(artifactItem),
        ...Array.from({ length: ALTAR_CAPACITY - placed.length }, emptyPlace)
      )
    },
    click(target) {
      const artifact = artifactAt(target)
      if (artifact) {
        move(artifact)
      }
    },
    popupAt(target) {
      const artifact = artifactAt(target)
      return (
        artifact && {
          source: target.closest('[data-artifact-index]'),
          popup: renderDescriptionPopup(document, {
            title: artifact.name,
            description: artifact.description
          })
        }
      )
    },
    total: () => placed.reduce((sum, { experience }) => sum + experience, 0),
    sacrificeRequest: () => ({
      type: APP_COMMAND_ALTAR_SACRIFICE_REQUESTED,
      detail: { entityId: view.entityId, places: placed.map((artifact) => artifact.place) }
    }),
    actions: {
      'all-artifacts': () => place(view.artifacts),
      backpack: () => place(view.artifacts.filter((artifact) => !artifact.place.slot))
    }
  }
}
