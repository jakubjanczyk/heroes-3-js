import { arch, masonry } from './stone.js'
import { crag } from './terrain.js'
import { roof } from './timber.js'

export function landmark(b, id) {
  const { rect, polygon, oval, line, ctx } = b
  switch (id) {
    case 'MINE':
      mine(b)
      break
    case 'MILL':
      masonry(b, 9, 16, 22, 31, true)
      arch(b, 21, 35, 7, 12)
      roof(b, 3, 2, 34, 16, 0.47)
      break
    case 'SAILS':
      ctx.translate(20, 20)
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2)
        line('#412411', 1.8, 0, 0, 0, 19)
        rect('#fcdfa0', 1, 5, 5, 14)
        for (let v = 5; v < 20; v += 3) rect('#844530', 1, v, 6, 1)
      }
      oval('#35221a', 0, 0, 3, 3)
      break
    case 'FIRE':
      oval('#3e2818', 14, 23, 13, 4)
      for (let i = 0; i < 10; i++)
        oval('#a59886', 14 + 11 * Math.cos(i * 0.63), 23 + 3 * Math.sin(i * 0.63), 2, 1)
      polygon('#df4511', 6, 22, 5, 11, 10, 16, 14, 1, 19, 15, 23, 10, 22, 22)
      polygon('#ffc02e', 9, 23, 8, 16, 13, 18, 15, 7, 20, 22)
      oval('#fff1a0', 14, 20, 4, 4)
  }
}

function mine(b) {
  const { rect, random } = b
  for (let i = 0; i < 5; i++) crag(b, 2 + 14 * i, 53, 31, 34 + random() * 18)
  masonry(b, 21, 23, 56, 28)
  for (const x of [35, 63]) arch(b, x, 26, 18, 25)
  for (let i = 0; i < 32; i++)
    rect(i % 2 ? '#ed9a16' : '#ffe161', 52 + 28 * random(), 45 + random() * 8, 4, 3)
}
