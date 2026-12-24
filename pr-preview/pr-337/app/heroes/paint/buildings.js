import { griffin } from './figures.js'
import { arch, banner, ledge, masonry, tower, wall } from './stone.js'
import { bush, crag, ridge, street } from './terrain.js'
import { brotherhood, grounds, hall, house, market, roof } from './timber.js'

function fortress(b, w, h, level) {
  wall(b, 5, h * 0.47, w - 10, h * 0.53)
  tower(b, w * 0.49, h * 0.17, w * 0.38, h * 0.81, level + 1)
  for (const x of [0.13, 0.85]) tower(b, w * x, 3, w * 0.22, h - 4, level)
}

function dome(b, x, y, r) {
  const { oval, rect, gradient, line } = b
  b.ctx.save()
  b.ctx.beginPath()
  b.ctx.rect(x - r, y - r, 2 * r, r + 1)
  b.ctx.clip()
  oval(
    gradient(x - r, 0, r * 2, 0, '#56291a', '#cb723f', '#ffca87', '#a24e31', '#472428'),
    x,
    y,
    r,
    r
  )
  for (let i = -2; i < 3; i++)
    line('#633126', 0.9, x, y - r, x + i * r * 0.38, y - r * 0.6, x + i * r * 0.41, y)
  b.ctx.restore()
  rect('#c79448', x - 1, y - r - 6, 2, 8)
  oval('#ffde72', x, y - r - 5, 2, 2)
}

function colonnade(b, x, y, w, h, n) {
  const step = w / n
  masonry(b, x, y, w, h)
  for (let i = 0; i < n; i++) {
    const left = x + i * step
    arch(
      b,
      left + step * 0.5,
      y + 5,
      step - 5,
      h - 5,
      b.gradient(left, 0, step, 0, '#1c1514', '#624127', '#251a17')
    )
    b.rect('#f5e1b4', left + 1, y + step * 0.47, 1.3, h - step * 0.47)
    b.rect('#5f5242', left + step - 2, y + step * 0.47, 1.2, h - step * 0.47)
    b.rect('#f9eacc', left, y + h - 4, 4, 4)
  }
  ledge(b, x - 1, y, w + 2)
  ledge(b, x - 2, y + h - 2, w + 4)
}

function guild(b, w, h, level) {
  const base = h - 51
  masonry(b, 5, base, w - 10, 51, true)
  arch(b, w * 0.58, base + 21, 13, 30)
  arch(b, 17, base + 17, 5, 10)
  for (let i = 0; i < level; i++) {
    const span = (base - 31) / level
    const width = w - 12 - i * 2.7
    colonnade(b, (w - width) / 2, base - (i + 1) * span, width, span, 3)
  }
  dome(b, w / 2, 31, 21)
  ledge(b, 5, 30, w - 10)
}

function monastery(b, w, h, upgraded) {
  const { rect } = b
  const x = upgraded ? 76 : 86
  masonry(b, x + 6, 30, w - x - 13, h - 31, true)
  for (let i = 0; i < 4; i++) arch(b, x + 14 + i * 12, 36, 4, 10)
  roof(b, x, 2, w - x - 2, 28, 0.53)
  if (upgraded) banner(b, x + 50, 30, 12, 33)
  const aisle = w * 0.7
  colonnade(b, 5, h - 38, aisle, 35, upgraded ? 6 : 5)
  roof(b, 0, h - 64, aisle + 11, 27)
  rect('#bda779', 3, h - 2, aisle + 4, 2)
}

function beacon(b, w, h) {
  const { rect, gradient, polygon, clip, line } = b
  crag(b, 4, h, w * 0.92, 35)
  const taper = [w * 0.33, 31, w * 0.66, 31, w * 0.84, h - 12, w * 0.15, h - 12]
  clip(taper, () => masonry(b, 5, 29, w - 9, h - 36, true))
  for (let i = 0; i < 3; i++) arch(b, 24, 46 + i * 20, 3.8, 8)
  ledge(b, 10, 31, w - 20)
  ledge(b, 7, 28, w - 14)
  rect(
    gradient(11, 14, 26, 0, '#6a391b', '#ffca57', '#fffabb', '#ffdb60', '#702f19'),
    11,
    14,
    28,
    14
  )
  for (let x = 11; x < 40; x += 7) rect('#452916', x, 14, 2, 14)
  polygon('#772d20', 6, 15, 25, 3, 44, 15)
  polygon('#d37b48', 6, 15, 25, 3, 20, 15)
  line('#402622', 2, 5, 15, 45, 15)
  rect('#dfac5c', 24, 0, 2, 6)
}

function aerie(b, _w, h, upgraded) {
  for (const x of [2, 100]) crag(b, x, h, 74, h * 0.78)
  masonry(b, 49, 11, 83, h - 21)
  b.rect('#25172356', 49, 11, 18, h - 20)
  wall(b, 48, 1, 86, 20)
  arch(b, 96, 39, 38, h - 51)
  for (const x of [38, 134]) {
    if (upgraded) {
      tower(b, x, 43, 22, h * 0.57)
      roof(b, x - 12, 15, 24, 29, 0.53)
    }
    crag(b, x - 35, h, 75, 72)
  }
  for (let i = 0; i < 9; i++) {
    const y = 61 + i * 2.7
    b.line('#76614b', 1.2, 78, y, 114, y)
    b.line('#423028', 1.3, 80 + i * 4, 50, 80 + i * 4, 89)
  }
  for (let i = 0; i < 6; i++) ledge(b, 81 - i * 2, h - 23 + i * 3, 29 + i * 3)
  for (let i = 0; i < 16; i++) bush(b, i < 8 ? 15 + i * 8 : 58 + i * 7, h - 8 - b.random() * 24, 7)
}

function portal(b, w, h, upgraded) {
  const { rect, gradient, oval, line } = b
  const base = h - 16
  for (let i = 0; i < 45; i++)
    oval(
      '#f5f4ed75',
      w * 0.1 + b.random() * w * 0.8,
      base + b.random() * 8,
      7 + b.random() * 17,
      3 + b.random() * 7
    )
  rect('#bb8941', 6, base - 3, w - 12, 4)
  rect('#fff6de', 8, base - 4, w - 16, 2)
  const gate = w * 0.23
  arch(
    b,
    w / 2,
    12,
    gate,
    base - 14,
    gradient(w / 2, 14, 0, base - 14, '#5d85cb', '#fcffec', '#e8bd6c')
  )
  const center = upgraded ? 0.255 : 0.195
  for (const x of [0.05, 0.66]) line('#d8a44a', 3, w * x, 26, w * (x + 0.29), 26)
  for (const x of [center, 1 - center]) banner(b, w * x, 26, w * 0.106, (base - 26) * 0.93)
  const columns = upgraded ? [0.05, 0.17, 0.34, 0.66, 0.83, 0.95] : [0.06, 0.34, 0.66, 0.94]
  for (const point of columns) {
    const x = point * w,
      top = point === 0.34 || point === 0.66 ? 10 : 21
    rect(
      gradient(x - 5, top, 10, 0, '#997349', '#fffddc', '#f9f4e3', '#997649'),
      x - 5,
      top,
      10,
      base - top
    )
    for (const y of [top + 2, base - 8]) {
      rect('#bd842c', x - 7, y, 14, 4)
      rect('#fff9dc', x - 7, y, 14, 2)
    }
    oval('#f7ce78', x, top - 1, 4, 5)
    oval('#fffde5', x - 1, top - 2, 2, 3)
  }
  if (upgraded)
    for (const d of [-1, 1]) line('#ffd16d', 2, w / 2, 11, w / 2 + d * 9, 2, w / 2 + d * 19, 3)
}

function ship(b) {
  const { polygon, line, rect } = b
  line('#422616', 2, 35, 3, 35, 59)
  polygon('#f4e5c4', 34, 9, 8, 45, 34, 41)
  polygon('#ddccac', 38, 16, 56, 41, 38, 44)
  polygon('#452619', 4, 46, 63, 46, 48, 60, 15, 60)
  line('#cc8942', 2, 8, 50, 59, 50)
  rect('#815730', 13, 62, 64, 5)
  for (let i = 15; i < 78; i += 14) rect('#3e281b', i, 57, 3, 20)
}

const painters = {
  RIDGE: ridge,
  STREET: street,
  WALL: (b, w, h) => b.at(0, 0, 2, 2, () => wall(b, 0, 0, w / 2, h / 2)),
  FORT: (b, w, h) => fortress(b, w, h, 1),
  CITADEL: (b, w, h) => fortress(b, w, h, 2),
  GRIFFIN_TOWER: aerie,
  GRIFFIN_BASTION: (b) => {
    b.at(0, 3.5, 0.63, 0.63, () =>
      griffin(b, 0, { wings: '#cd8a20', coat: '#dda12b', crest: '#fff2a1' })
    )
    ledge(b, 2, 42, 36)
  },
  GUARDHOUSE: (b, w, h, up) => tower(b, w / 2, 0, w - 2, h, up ? 3 : 2),
  BARRACKS: (b, w, h, up) => {
    tower(b, w / 2, 0, w - 3, h, 1)
    if (up) for (const x of [8, w - 8]) banner(b, x, 10, 10, 24)
  },
  ARCHERS_TOWER: (b, w, h, up) => {
    tower(b, w * 0.47, up ? 22 : 0, w * 0.78, up ? h - 22 : h, 1)
    if (up) roof(b, 0, 0, w, 25, 0.5)
  },
  LIGHTHOUSE: beacon,
  SHIPYARD: ship,
  MONASTERY: monastery,
  PORTAL_OF_GLORY: portal,
  BROTHERHOOD_OF_THE_SWORD: brotherhood,
  TAVERN: (b, w, h) => {
    house(b, 0, 0, w, h, 2)
    b.line('#28160c', 3, 85, 81, 114, 81)
    banner(b, 105, 82, 16, 22)
  },
  BLACKSMITH: (b, w, h) => {
    masonry(b, 109, 0, 17, 65)
    house(b, 0, 20, w, h - 20, 1)
    masonry(b, 114, 70, 59, h - 70)
    arch(b, w * 0.69, 72, 48, 55, b.gradient(0, 72, 0, 49, '#171011', '#b34213', '#ffca54'))
  },
  STABLES: (b, w, h) => {
    colonnade(b, 7, 22, w - 14, h - 26, 4)
    roof(b, 0, 0, w, 22)
  },
  TRAINING_GROUNDS: (b, _w, h, up) => b.at(0, 0, 1, h / 129, () => grounds(b, up)),
  MARKETPLACE: market,
  RESOURCE_SILO: (b, w, h) => {
    masonry(b, 5, 26, w - 10, h - 26, true)
    dome(b, w / 2, 27, 19)
    for (let y = 26; y < h; y += 17) ledge(b, 3, y, w - 6)
  }
}

export function building(b, id, w, h) {
  if (id.endsWith('_HALL') || id === 'CAPITOL') return hall(b, w, h, id)
  if (id.startsWith('MAGE_GUILD_')) return guild(b, w, h, Number(id.at(-1)))
  painters[id.replace(/^UPG_/, '')]?.(b, w, h, id.startsWith('UPG_'))
}
