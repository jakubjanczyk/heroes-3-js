export const fadeOut = Object.freeze({
  className: 'entity--monster-defeating',
  durationMs: 220
})

export function getEntityLayerStyle({ entity }) {
  return {
    className: 'entity entity--monster',
    dataset: entity.type === 'GRIFFIN' ? { sprite: 'griffin' } : undefined,
    width: 22,
    height: 22,
    offsetX: -11,
    offsetY: -11
  }
}
