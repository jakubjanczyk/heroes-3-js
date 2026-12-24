import { helmet } from './figures.js'

// Hip, hock and hoof positions for a right lead. The far legs land first.
// At full suspension the hind feet come under the belly as the front knees fold.
const hind = [
  [-4, 6, 3, 12],
  [-1, 7, 9, 16],
  [2, 8, 7, 18],
  [-3, 9, -2, 17],
  [-8, 7, -10, 15],
  [-10, 5, -15, 11],
  [-9, 6, -13, 10],
  [-6, 6, -5, 11]
]
const front = [
  [5, 7, -4, 10],
  [6, 6, 1, 11],
  [7, 5, 8, 11],
  [7, 6, 14, 14],
  [5, 8, 9, 18],
  [0, 9, 1, 18],
  [-3, 9, -6, 16],
  [-1, 8, -9, 10]
]

function leg(b, x, y, points, color) {
  const [dx, dy, u, v] = points
  const { line, rect, oval } = b
  line('#281d1f', 3.3, x, y, x + dx, y + dy, x + u, y + v)
  line(color, 2.1, x, y, x + dx, y + dy, x + u, y + v)
  oval(color, x + dx * 0.5, y + dy * 0.43, 2.3, 4, -Math.atan2(dx, dy))
  rect('#20191a', x + u - 1, y + v - 0.5, 3.8, 2)
}

export function cavalry(b, pose, champion) {
  const moving = pose >= 8
  const phase = moving ? pose - 8 : 0
  const { gradient, oval, polygon, line, rect } = b
  const y = moving ? [39, 40, 42, 43, 42, 41, 40, 39][phase] : 42
  const coat = champion ? '#d4c6a9' : '#844d32'
  const shade = champion ? '#867573' : '#341f1c'
  const cloth = gradient(0, y - 9, 0, 13, '#345ea7', '#101843')
  for (const side of [0, 1]) {
    const i = (phase + 1 - side) % 8
    const c = side ? coat : shade
    leg(b, 17 + side * 2, y, moving ? hind[i] : [-3, 9, -5 + side * 5, 18], c)
    leg(b, 42 + side * 2, y, moving ? front[i] : [1, 8, -2 + side * 5, 18], c)
  }
  polygon(shade, 19, y - 6, 9, y - 4, 2, y + (moving ? 1 : 14), 8, y + 7, 15, y)
  line(coat, 1.3, 16, y - 5, 8, y - 1, 4, y + (moving ? 1 : 10))
  oval('#281d1f', 30, y - 1, 20, 8)
  oval(gradient(23, y - 8, 0, 15, shade, coat, shade), 30, y - 1, 19, 7.5)
  oval(coat, 18, y - 1, 7, 7)
  const drop = moving ? Math.max(0, y - 40) : 0
  polygon(shade, 33, y - 5, 44, y - 20 + drop, 51, y - 20 + drop, 48, y + 1, 41, y + 3)
  polygon(coat, 37, y - 6, 47, y - 19 + drop, 51, y - 17 + drop, 47, y + 1, 42, y + 3)
  b.at(47, y - 16 + drop, 1, 1, () => {
    polygon(shade, -4, 1, -1, -7, 2, -3, 6, -7, 6, -3, 14, 5, 12, 9, 2, 5, -2, 7)
    polygon(coat, -1, 0, 3, -4, 6, -2, 13, 5, 11, 7, 3, 4, -1, 6)
    line('#d29f57', 1, 1, -2, 4, 5, 11, 7, 13, 4)
    rect('#1a1011', 5, -0.4, 2, 1.6)
    rect('#35211d', 11, 4, 2, 1)
  })
  line('#351c10', 1, 39, y - 13, 45, y - 8, 54, y - 10 + drop)
  polygon(cloth, 10, y + 6, 14, y - 6, 39, y - 7, 44, y + 2, 29, y + 7)
  line('#ffc460', 1.3, 10, y + 6, 29, y + 7, 44, y + 2)
  line('#ffc460', 1.4, 19, y - 3, 19, y + 4)
  line('#ffc460', 1.4, 16, y, 22, y)
  rider(b, y, pose, champion)
}

function rider(b, y, pose, champion) {
  const { gradient, polygon, line, rect } = b
  let lean = pose >= 8 ? 2 : 0
  let angle = pose >= 8 ? 0.38 : 0.07
  if (pose === 4) {
    lean = 5
    angle = Math.PI / 2
  }
  const steel = gradient(23, 0, 14, 0, '#2d2c39', '#fffcf0', '#7e8b99', '#303344')
  polygon(steel, 23, y - 7, 24 + lean, y - 19, 32 + lean, y - 20, 34, y - 8, 30, y - 5)
  line('#35221d', 5, 26, y - 7, 34, y - 3, 32, y + 4)
  line('#ad9b7d', 2, 26, y - 7, 34, y - 3, 32, y + 4)
  rect('#1c1820', 30, y + 3, 7, 2)
  helmet(b, 29 + lean, y - 24, true, champion)
  line('#27222c', 5, 26 + lean, y - 16, 30, y - 12, 39, y - 14)
  line('#dfdcce', 2.4, 26 + lean, y - 16, 30, y - 12, 39, y - 14)
  b.at(39, y - 14, 1, 1, () => {
    b.ctx.rotate(angle)
    line('#683c1d', 2, 0, -21, 0, 9)
    for (let i = -21; i < 0; i += 4) line('#ffdfa1', 1.4, -1, i, 1, i + 1)
    polygon('#bfc9df', 0, -25, -2, -19, 2, -19)
  })
}
