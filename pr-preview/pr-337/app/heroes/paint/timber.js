import { arch, banner, ledge, masonry } from './stone.js'

export function roof(b, x, y, w, h, peak = 0.25) {
  const { gradient, polygon, line, rect, clip, random } = b
  const p = x + w * peak
  const slope = [p, y, x + w * 0.79, y + 2, x + w, y + h, x, y + h]
  clip(slope, () => {
    rect(gradient(x, y, w, -h, '#40231a', '#a8532d', '#ba6538', '#7d3f27', '#381f20'), x, y, w, h)
    for (let v = 0; v < h; v += 4) {
      line('#220e17a6', 1, x, y + v + 3, x + w, y + v + 3)
      for (let u = v % 8; u < w; u += 8) {
        rect(random() < 0.5 ? '#ffcd894f' : '#38172161', x + u, y + v, 6, 3)
        rect('#ffd69a99', x + u, y + v, 4, 0.85)
        line('#26141b88', 0.8, x + u, y + v, x + u - 2, y + v + 3)
      }
    }
  })
  polygon('#341f1b6b', p, y, x + w * 0.45, y + h, x, y + h)
  line('#39211a', 3, x, y + h, p, y, p + w * 0.18, y + h, x + w, y + h)
  line('#e9a35a', 1, x, y + h - 1, p, y, x + w * 0.79, y + 1, x + w, y + h)
}

function lattice(b, x, y, w, h) {
  const { rect, gradient, line } = b
  rect('#2f1914', x - 2, y - 2, w + 4, h + 5)
  rect(gradient(x, y, 0, h, '#10121d', '#425367', '#dd9d4c'), x, y, w, h)
  for (let v = 2; v < h - 1; v += 5)
    for (let u = 0; u < w - 2; u += 5) {
      line(
        '#dce3db9c',
        0.75,
        x + u,
        y + v,
        x + u + 2,
        y + v - 2,
        x + u + 4,
        y + v,
        x + u + 2,
        y + v + 2,
        x + u,
        y + v
      )
    }
  rect('#9c683d', x + w * 0.48, y, 1.3, h)
  rect('#c59b67', x - 3, y + h + 1, w + 6, 1)
}

export function house(b, x, y, w, h, floors = 2) {
  const { rect, line, gradient, polygon } = b
  const eave = y + h * 0.34,
    bottom = y + h,
    side = w * 0.4
  const storey = (bottom - eave - 5) / floors
  masonry(b, x + 5, bottom - 10, w - 10, 10)
  rect(
    gradient(x, y, 0, h, '#865239', '#edce9b', '#faebca'),
    x + 5,
    eave,
    w - 10,
    bottom - eave - 7
  )
  rect('#3226334f', x + 5, eave, side - 5, bottom - eave - 7)
  rect('#351d16', x + side - 2, eave, 4, bottom - eave - 6)
  for (let i = 0; i < floors; i++) {
    const top = eave + i * storey
    const bays = Math.max(2, Math.round((w - 10) / 29))
    const span = (w - 10) / bays
    rect('#392119', x + 3, top, w - 6, 4)
    rect('#bc824a', x + 3, top + 1, w - 6, 0.9)
    for (let j = 0; j < bays; j++) {
      const left = x + 5 + j * span,
        mid = left + span / 2
      rect('#311c14', left, top, 3, storey)
      rect('#ae764a', left + 1, top + 2, 0.85, storey - 3)
      line('#4f2d1f', 2, left + 1, top + storey, left + span - 1, top + 3)
      if (i === floors - 1 && j === Math.floor(bays * 0.64)) {
        arch(b, mid, top + 6, span * 0.63, storey - 2, '#482b20')
        rect('#87603a', mid - 1, top + 10, 1, storey - 4)
        rect('#ffe098', mid + 2, bottom - 12, 2, 2)
      } else lattice(b, mid - span * 0.22, top + 7, span * 0.47, Math.max(4, storey - 11))
    }
    rect('#321b12', x + w - 7, top, 3, storey)
  }
  roof(b, x, y, w, h * 0.34)
  const peak = x + w * 0.25
  polygon('#f6dea9', x + 3, eave - 2, peak, y + 4, x + w * 0.43, eave - 2)
  for (let i = 1; i <= 5; i++) {
    const dx = i * w * 0.034
    rect('#492817', peak - dx, y + 8 + (i - 1) * h * 0.057, dx * 2, 1.4)
  }
  line('#3f2518', 3, x + 1, eave, peak, y + 1, x + w * 0.43, eave)
  lattice(b, peak - w * 0.036, eave - h * 0.14, w * 0.075, h * 0.11)
}

export function hall(b, w, h, id) {
  const level = ['VILLAGE_HALL', 'TOWN_HALL', 'CITY_HALL', 'CAPITOL'].indexOf(id)
  const { rect, polygon, line } = b
  if (level === 3) {
    masonry(b, w * 0.55, 35, 34, 60)
    arch(b, w * 0.55 + 17, 42, 10, 19)
    roof(b, w * 0.55 - 6, 5, 46, 33, 0.52)
    line('#8d5316', 2, w * 0.55 + 18, 0, w * 0.55 + 18, 10)
  }
  const y = [16, 22, 32, 55][level]
  const x = level === 0 ? 0 : w * 0.13
  masonry(b, w * 0.73, y - 13, 12, h * 0.31)
  ledge(b, w * 0.73 - 2, y - 14, 16)
  house(b, x, y, w - x, h - y, level + 2)
  if (level > 0) house(b, 0, h * 0.22, w * 0.41, h * 0.77, level + 1)
  if (level > 1) {
    banner(b, w * 0.46, h * 0.51, 18, 65)
    banner(b, w * 0.91, h * 0.49, 16, 58)
    for (const u of [0.55, 0.69, 0.83]) {
      rect('#e3ce9c', u * w - 9, h * 0.39, 18, 18)
      polygon('#472519', u * w - 15, h * 0.4, u * w, h * 0.32, u * w + 14, h * 0.4)
      lattice(b, u * w - 5, h * 0.4, 10, 12)
    }
  }
}

export function brotherhood(b, w, h) {
  house(b, 0, 0, w, h, 2)
  const { polygon, line, rect } = b
  for (let inset = 0; inset < 3; inset += 2) {
    const l = 16 + inset,
      r = w - l
    polygon(
      inset ? '#172d69' : '#dda841',
      l,
      32 + inset,
      r,
      32 + inset,
      r,
      63,
      w / 2,
      75 - inset,
      l,
      63
    )
  }
  for (const s of [-1, 1]) {
    const x = w / 2
    line('#f4f4e0', 3, x - s * 12, 39, x + s * 10, 62)
    line('#cc882b', 3, x + s * 3, 62, x + s * 11, 54)
    rect('#fff098', x + s * 11 - 1, 62, 3, 4)
  }
}

function tent(b, x, y, w, h, color) {
  const { polygon, rect, line, gradient } = b
  for (let i = 0; i < 8; i++) {
    const u = x + (w * i) / 8
    polygon(
      gradient(u, y, w / 8, 0, color, '#161536', color),
      x + w * 0.44,
      y,
      u,
      y + h * 0.54,
      u + w / 8,
      y + h * 0.54
    )
  }
  rect(gradient(x, y, w, 0, '#1c1c40', color, '#161532'), x, y + h * 0.54, w, h * 0.46)
  polygon('#180e17', x + w * 0.5, y + h * 0.54, x + w * 0.35, y + h, x + w * 0.61, y + h)
  line('#ffc063', 2, x, y + h * 0.54, x + w, y + h * 0.54)
  for (let i = 0; i < 8; i++) rect('#d29435', x + (i * w) / 8, y + h * 0.54, 2, 5)
}

export function grounds(b, upgraded) {
  const { line, rect } = b
  tent(b, 6, 5, 142, 78, '#393590')
  if (upgraded) tent(b, 164, 18, 74, 49, '#312798')
  for (let i = 0; i < (upgraded ? 5 : 2); i++) {
    const x = 143 + i * 35
    line('#603522', 2, x, 71, x, 3)
    banner(b, x + 6, 5 + i, 14, 28)
  }
  for (let r = 0; r < 3; r++) {
    const y = 95 + r * 16
    for (let x = 28; x < 330; x += 18) rect('#51291a', x, y - x * 0.16 - 12, 3, 16)
    line('#422019', 4, 24, y - 10, 332, y - 59)
    line('#d2a872', 1, 24, y - 12, 332, y - 61)
  }
}

export function market(b) {
  for (const [x, y, color] of [
    [5, 32, '#7c991f'],
    [61, 7, '#424990'],
    [120, 22, '#ba652d'],
    [184, 29, '#4e8527']
  ]) {
    const { rect, polygon, line, random } = b
    rect('#3d1f14', x + 4, y + 11, 54, 38)
    for (let j = 0; j < 7; j++) {
      const left = x + j * 8
      polygon(
        j % 2 ? color : '#f9d681',
        left,
        y + 2,
        left + 8,
        y + 2,
        left + 13,
        y + 20,
        left + 4,
        y + 20
      )
    }
    for (const u of [4, 55]) line('#bb8e53', 2, x + u, y + 17, x + u, y + 50)
    rect('#8c5831', x + 3, y + 38, 54, 9)
    for (let i = 0; i < 42; i++)
      rect(i % 2 ? '#ffbc34' : '#cd4422', x + 5 + random() * 48, y + 34 + random() * 5, 3, 3)
  }
}
