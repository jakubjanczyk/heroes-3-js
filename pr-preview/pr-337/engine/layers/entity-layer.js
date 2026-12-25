import { clearLayerContainer, getLayerElementFactory, setStyleVar } from './dom-layer-utils.js'
import { getMapCenteredOrigin, getTileCenter } from './layout.js'

// Parts sit at tile offsets from the entity's tile, for a picture drawn tile by tile.
function appendParts(entityEl, entity, parts, makeElement) {
  for (const offset of parts) {
    const partEl = makeElement('div')
    partEl.className = 'entity-part'
    partEl.dataset.tileX = String(entity.tile.x + offset.x)
    partEl.dataset.tileY = String(entity.tile.y + offset.y)
    setStyleVar(partEl, '--part-x', String(offset.x))
    setStyleVar(partEl, '--part-y', String(offset.y))
    entityEl.appendChild(partEl)
  }
}

function createEntityElement(entityEl, entity, entityStyle, center) {
  entityEl.className = entityStyle.className
  entityEl.dataset.entityId = entity.id
  entityEl.dataset.tileX = String(entity.tile.x)
  entityEl.dataset.tileY = String(entity.tile.y)
  for (const [key, value] of Object.entries(entityStyle.dataset ?? {})) {
    if (typeof value === 'string') {
      entityEl.dataset[key] = value
    }
  }
  setStyleVar(entityEl, '--entity-width', `${entityStyle.width}px`)
  setStyleVar(entityEl, '--entity-height', `${entityStyle.height}px`)
  setStyleVar(entityEl, '--entity-center-x', `${center.x}px`)
  setStyleVar(entityEl, '--entity-center-y', `${center.y}px`)
  setStyleVar(entityEl, '--entity-offset-x', `${entityStyle.offsetX}px`)
  setStyleVar(entityEl, '--entity-offset-y', `${entityStyle.offsetY}px`)
  if (entityStyle.label) {
    entityEl.textContent = entityStyle.label
  }
  if (entityStyle.backgroundImage) {
    setStyleVar(entityEl, '--entity-background-image', `url('${entityStyle.backgroundImage}')`)
  } else {
    entityEl.style?.removeProperty?.('--entity-background-image')
  }
  entityEl.style.transform = `translate(${center.x + entityStyle.offsetX}px, ${center.y + entityStyle.offsetY}px)`
  return entityEl
}

export function entityRenderer({ map, createElement, getEntityStyle }) {
  const makeElement = getLayerElementFactory(createElement)
  const origin = getMapCenteredOrigin()
  return (entity) => {
    const entityStyle = getEntityStyle({ entity, map })
    if (!entityStyle) return
    const center = getTileCenter({ map, tile: entity.tile, origin })
    const element = createEntityElement(makeElement('div'), entity, entityStyle, center)
    appendParts(element, entity, entityStyle.parts ?? [], makeElement)
    return element
  }
}

export function renderEntityLayer({ container, entities, ...options }) {
  clearLayerContainer(container)
  if (typeof options.getEntityStyle !== 'function') return
  const render = entityRenderer(options)
  for (const entity of entities) {
    const element = render(entity)
    if (element) container.appendChild(element)
  }
}
