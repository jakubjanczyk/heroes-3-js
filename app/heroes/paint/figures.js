const ink = '#1c1720'
const gilt = '#ffcf5e'

function wing(b, x, y, spread, plumage, tip) {
  const { at, ctx, polygon, line, gradient } = b
  at(x, y, 1, 1, () => {
    ctx.rotate(spread)
    const layer = gradient(-18, -28, 12, 26, tip, plumage, '#403238')
    for (let i = 8; i >= 0; i--) {
      const u = -14 - i * 1.35,
        v = -27 + i * 3.3
      polygon(ink, 0, 0, -12, -4, u, v, u + 6, v + 3, -2, -18)
      polygon(layer, 0, 0, -11, -5, u + 2, v + 2, u + 6, v + 4, -3, -16)
      line(tip, 0.55, -7, -9, u + 1, v + 2)
    }
    polygon(layer, 1, 0, -6, -2, -13, -10, -10, -16, -4, -18, 2, -13)
    for (let i = 0; i < 5; i++) line(tip, 0.8, -5, -16 + i * 2, -10, -13 + i * 2)
  })
}

export function griffin(b, pose, colors = {}) {
  const { polygon, line, oval, gradient, rect } = b
  const { coat = '#b77432', wings = '#9c5824', crest = '#ffe6a4', pattern = 0 } = colors
  const body = gradient(18, 31, 0, 19, crest, coat, '#442329')
  const spread = [-0.3, 0.35, -0.65, -1.13, -0.1, 0.24, 0, -0.17][pose] ?? 0
  line(ink, 2.4, 19, 40, 9, 47, 3, 38, 5, 29)
  line(coat, 1.3, 19, 39, 9, 46, 3, 38, 5, 29)
  oval(wings, 6, 28, 2, 4, 0.5)
  wing(b, 39, 35, spread + 0.31, wings, coat)
  for (const x of [18, 22, 40, 45]) {
    const rear = x < 28,
      bend = rear ? -6 : 3
    const raised = pose > 0 && pose < 5
    const foot = raised ? x + bend * 1.9 : x + bend
    const y = raised ? 52 : 61
    line(ink, 4, x, 42, x + bend, 51, foot, y)
    line(rear ? coat : gilt, 2.5, x, 42, x + bend, 51, foot, y)
    line('#c68029', 2, foot - 1, y, foot + 5, y)
    line('#fff0c3', 1, foot + 3, y - 1, foot + 6, y)
  }
  oval(ink, 31, 41, 20, 10)
  oval(body, 31, 40, 19, 10)
  oval(body, 20, 43, 8, 7)
  markings(b, pattern, crest)
  const reach = pose === 4 ? 3 : 0
  polygon(ink, 33, 40, 39, 25, 48 + reach, 28, 51, 42, 45, 48, 38, 49)
  polygon(
    gradient(36, 28, 13, 12, wings, crest, coat),
    34,
    39,
    40,
    22,
    48 + reach,
    26,
    49,
    39,
    46,
    45,
    44,
    40,
    41,
    46,
    40,
    38,
    37,
    44
  )
  wing(b, 34, 36, spread, wings, crest)
  b.at(reach, pose === 4 ? 5 : 0, 1, 1, () => {
    polygon(ink, 36, 31, 40, 24, 36, 16, 46, 20, 53, 21, 56, 28, 46, 33)
    polygon(crest, 33, 30, 41, 24, 38, 18, 46, 21, 52, 21, 54, 26, 47, 31, 39, 35, 41, 30)
    polygon(wings, 37, 29, 44, 24, 53, 25, 51, 28, 41, 31)
    polygon('#9a4f18', 51, 25, 59, 27, 60, 31, 58, 33, 56, 30, 50, 29)
    polygon('#ffce49', 52, 24, 59, 27, 59, 30, 57, 28, 50, 28)
    rect(ink, 47, 24, 4, 3)
    rect('#fff3bc', 49, 24, 1.5, 1.5)
    line(crest, 1.2, 45, 22, 51, 24)
  })
}

function garment(id) {
  if (id === 'MONK') return ['#392019', '#9e5d38', '#e6b170']
  if (id === 'ANGEL') return ['#766579', '#faf0cb', '#fff9ec']
  if (id === 'ARCHER') return ['#273241', '#60758b', '#ddd9bf']
  return ['#11143b', '#244aa2', '#879ed9']
}

export function helmet(b, x, y, knight, upgraded) {
  const { gradient, oval, polygon, line, rect } = b
  const metal = gradient(x - 6, y, 12, 0, '#2b2838', '#9294a1', '#fffbd9', '#656878', '#322d37')
  oval(ink, x, y, 6, 6)
  oval(metal, x, y, 5.6, 5.7)
  polygon(metal, x - 5, y - 2, x + 6, y - 2, x + 5, y + 5, x + 1, y + 7, x - 4, y + 4)
  rect('#1a1317', x, y - 1, 6, 1.6)
  line(upgraded ? gilt : '#eeefff', 1, x - 5, y - 1, x + 1, y - 2, x + 6, y - 2)
  if (knight) {
    line('#433337', 0.75, x + 2, y + 2, x + 5, y + 1)
    line('#433337', 0.75, x + 2, y + 4, x + 5, y + 3)
  } else
    polygon('#eab17a', x + 2, y, x + 5, y, x + 7, y + 2, x + 5, y + 2, x + 5, y + 5, x + 2, y + 4)
  if (upgraded)
    polygon(
      '#f9efcb',
      x,
      y - 5,
      x - 3,
      y - 10,
      x - 10,
      y - 9,
      x - 14,
      y - 5,
      x - 9,
      y - 7,
      x - 4,
      y - 6
    )
}

function face(b, id, hood, colors) {
  const { oval, polygon, line, rect, gradient } = b
  const [dark, middle, light] = colors
  if (hood) {
    polygon(ink, 20, 23, 21, 12, 28, 6, 36, 8, 42, 14, 39, 24)
    polygon(
      gradient(22, 9, 10, 9, light, middle, dark),
      20,
      22,
      23,
      12,
      27,
      7,
      36,
      9,
      41,
      14,
      32,
      14,
      29,
      21
    )
    polygon(dark, 27, 7, 21, 7, 24, 13)
  } else {
    oval('#7b421b', 31, 15, 7, 8)
    oval('#e8ad42', 31, 13, 6, 6)
  }
  polygon(hood ? dark : '#804022', 30, 14, 37, 13, 39, 17, 37, 18, 36, 22, 32, 21)
  polygon(hood ? '#a46748' : '#ffce94', 33, 15, 37, 14, 39, 17, 36, 17, 36, 20, 33, 19)
  rect(ink, 34, 15, 2, 0.8)
  line('#502316', 0.8, 34, 18.5, 37, 18)
  if (hood) line(id === 'ZEALOT' ? gilt : light, 0.8, 28, 21, 32, 14, 41, 14)
}

function weapon(b, id, pose) {
  const { polygon, line, oval, gradient } = b
  const strike = pose === 4
  if (id === 'ARCHER' || id === 'MARKSMAN') {
    const y = strike ? 27 : 33
    line('#4f2b1d', 3, 29, y + 2, 57, y - 1)
    line('#f6d388', 1.2, 30, y, 59, y - 2)
    line(ink, 1.7, 46, y - 10, 52, y - 5, 53, y, 52, y + 6, 47, y + 9)
    line('#d8d1b3', 0.65, 46, y - 10, 36, y, 47, y + 9)
    polygon('#d5d9de', 56, y - 4, 63, y - 2, 56, y)
  } else if (id === 'MONK' || id === 'ZEALOT') {
    const x = strike ? 53 : 41,
      y = strike ? 24 : 29
    oval('#74cdff66', x, y, 6, 6)
    oval(gradient(x - 3, y, 6, 0, '#a4d8ff', '#ffffff', '#688be1'), x, y, 3.8, 3.8)
    line('#fff8d5', 0.7, x, y - 7, x, y + 7)
  } else if (id === 'PIKEMAN' || id === 'HALBERDIER') {
    polearm(b, id, strike)
  } else {
    b.at(45, 33, strike ? 0.63 : 1, 1, () => {
      b.ctx.rotate(strike ? 1.5 : 0.34)
      polygon('#556073', -2, 0, -2, -22, 0, -29, 2, -22, 2, 0)
      polygon('#fffcdf', 0, 0, 0, -29, 2, -22, 2, 0)
      line(gilt, 2, -5, -1, 5, -1)
      line('#926444', 2, 0, 0, 0, 6)
    })
  }
}

function shield(b) {
  const { polygon, line } = b
  polygon('#c69246', 14, 25, 30, 27, 29, 40, 22, 47, 15, 40)
  polygon('#1f3674', 15, 27, 29, 28, 28, 39, 22, 45, 16, 39)
  line('#eee4b3', 2, 22, 29, 22, 41)
  line('#eee4b3', 2, 17, 33, 27, 33)
}

export function infantry(b, id, pose) {
  const { rect, gradient } = b
  const monk = id === 'MONK' || id === 'ZEALOT'
  const angel = id === 'ANGEL' || id === 'ARCHANGEL'
  const archer = id === 'ARCHER' || id === 'MARKSMAN'
  const swordsman = id === 'SWORDSMAN' || id === 'CRUSADER'
  const colors = garment(id)
  const [dark, middle, light] = colors
  const robe = gradient(18, 26, 25, 0, dark, middle, light, middle, dark)
  if (angel) {
    const tilt = [-0.8, 0.1, -0.48, -1][pose] ?? -0.75
    wing(b, 30, 29, tilt, '#bfc9d3', '#fffaea')
    wing(b, 24, 26, tilt + 0.24, '#d7cdb5', '#fffce8')
  }
  uniform(b, id, pose, robe, colors, angel || monk)
  if (angel || monk || archer) face(b, id, !angel, colors)
  else helmet(b, 32, 14, swordsman, id === 'CRUSADER' || id === 'HALBERDIER')
  rect('#482b1b', 23, 34, 15, 3)
  rect('#dcb56a', 31, 34, 4, 3)
  sleeve(b, pose, monk, archer, robe, light)
  weapon(b, id, pose)
  if (swordsman) shield(b)
}

function uniform(b, id, pose, robe, [dark, , light], longRobe) {
  const { polygon, rect, line } = b
  const stride = [0, 5, -2, 4][pose] ?? 0
  for (const side of [-1, 1]) {
    const x = 30 + (6 + stride) * side
    line('#241d25', 6, 30 + side * 4, 39, x, 60)
    line('#654433', 3, 30 + side * 4, 41, x, 58)
    rect('#21161a', x - 3, 58, 9, 4)
  }
  const hem = longRobe ? 58 : 45
  polygon(ink, 22, 22, 32, 18, 40, 23, 37, 34, 44 + stride, hem, 15 - stride, hem - 1, 23, 33)
  polygon(robe, 23, 22, 33, 18, 39, 23, 36, 34, 43 + stride, hem - 1, 17 - stride, hem - 2, 24, 33)
  for (const i of [-1, 0, 1]) {
    polygon(dark, 30 + 4 * i, 34, 31 + 7 * i, hem - 1, 28 + 7 * i, hem - 1)
  }
  line(id === 'ZEALOT' ? gilt : light, 1.3, 18 - stride, hem - 3, 42 + stride, hem - 2)
}

function sleeve(b, pose, monk, archer, robe, light) {
  const { line, oval, gradient } = b
  const reach = pose === 4 ? 11 : 0
  const hand = monk ? 38 + reach : 43
  const up = pose === 4 ? 6 : 0
  line(ink, 8, 24, 25, 26 + reach, 34 - up, hand, 31 - up)
  line(robe, 6, 24, 25, 26 + reach, 34 - up, hand, 31 - up)
  line(light, 1.3, 23, 24, 26 + reach, 32 - up, hand, 29 - up)
  oval('#e2a565', hand, 31 - up, 2.6, 2.5)
  if (!monk && !archer) {
    oval(gradient(24, 22, 0, 9, '#fffae7', '#8d99a7', '#252838'), 24, 24, 6, 5)
    line(gilt, 1, 19, 26, 29, 27)
  }
}

function markings({ line, oval }, pattern, crest) {
  if (pattern === 1) {
    for (let i = 0; i < 3; i++) line('#4d291b', 1.7, 16 + 3 * i, 40, 19 + 3 * i, 46)
  }
  if (pattern === 2) {
    for (const [x, y] of [
      [15, 41],
      [19, 44],
      [23, 40],
      [24, 46]
    ])
      oval('#502b21', x, y, 1.4, 1.6)
  }
  if (pattern === 3) line(crest, 2, 15, 41, 20, 46, 26, 40)
}

function polearm(b, id, strike) {
  const { line, polygon } = b
  b.at(42, 33, strike ? 0.67 : 1, 1, () => {
    b.ctx.rotate(strike ? 1.57 : 0.13)
    line('#48291a', 2, 0, -22, 0, 26)
    line('#d59b61', 0.8, 0, -23, 0, 26)
    polygon('#c7d7e3', 0, -32, 3, -23, 0, -20, -2, -23)
    if (id === 'HALBERDIER') polygon('#dbe3e5', 0, -23, 6, -25, 7, -17, 0, -20)
  })
}
