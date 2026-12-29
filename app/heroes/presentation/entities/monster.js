import { mapSprite } from '../creature-art.js'

export const fadeOut = Object.freeze({
  className: 'entity--monster-defeating',
  durationMs: 220
})

export function getEntityLayerStyle({ entity }) {
  const sprite = mapSprite(entity.type)
  return {
    className: 'entity entity--monster',
    dataset: sprite ? { sprite } : undefined,
    width: 22,
    height: 22,
    offsetX: -11,
    offsetY: -11
  }
}
