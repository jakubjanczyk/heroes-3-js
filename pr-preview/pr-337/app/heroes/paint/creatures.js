import { cavalry } from './cavalry.js'
import { griffin, infantry } from './figures.js'

export const colors = ['coat', 'crest', 'wings', 'pattern']

function draw(b, id, pose, recipe) {
  switch (id) {
    case 'GRIFFIN':
      return griffin(b, pose, recipe)
    case 'ROYAL_GRIFFIN':
      return griffin(b, pose, { coat: '#b68b53', wings: '#a8acbb', crest: '#fff9e2', pattern: 1 })
    case 'CAVALIER':
    case 'CHAMPION':
      return cavalry(b, pose, id === 'CHAMPION')
    default:
      return infantry(b, id, pose)
  }
}

export function creature(b, id, pose, portrait, recipe) {
  const { ctx } = b
  if (portrait) {
    if (id.includes('GRIFFIN')) b.at(-53, -29, 2.13, 2.13, () => draw(b, id, 0, recipe))
    else if (id === 'CAVALIER' || id === 'CHAMPION')
      b.at(-28, -5, 1.49, 1.49, () => draw(b, id, 0, recipe))
    else b.at(-38, -13, 2.28, 2.28, () => draw(b, id, 0, recipe))
    return
  }
  if (pose === 6) {
    ctx.translate(61, 23)
    ctx.rotate(Math.PI / 2)
    ctx.scale(1, 0.93)
    draw(b, id, 0, recipe)
    return
  }
  if (pose === 7) ctx.translate(0, 1)
  if (pose === 5) {
    ctx.translate(-6, 4)
    ctx.rotate(-0.08)
  }
  draw(b, id, pose, recipe)
}
