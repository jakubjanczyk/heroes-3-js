export function masonry(b, x, y, w, h, round = false) {
  const { gradient, rect, random } = b
  rect(gradient(x, y, w, 0, '#635957', '#f7eee1', '#ded4bf', '#a9a09a', '#645f66'), x, y, w, h)
  for (let row = 0; row < h; row += 3) {
    for (let i = -(row % 2) * 3; i < w; i += 7) {
      const left = Math.max(0, i)
      rect(
        random() < 0.5 ? '#fff5ce4d' : '#3c252933',
        x + left,
        y + row,
        Math.min(w, i + 6.6) - left,
        Math.min(2.6, h - row)
      )
      rect('#46323460', x + left, y + row, 0.65, Math.min(2.8, h - row))
    }
    rect('#2b20234a', x, y + row, w, 0.6)
  }
  if (!round) rect('#3934435c', x, y, w * 0.2, h)
  rect('#3a292c99', x + w - 1, y, 1, h)
  rect('#ffe9c9b0', x + w * 0.21, y, 0.9, h)
}

export function ledge({ rect }, x, y, w) {
  rect('#392c30', x, y + 1, w, 3)
  rect('#b9a593', x, y, w, 2)
  rect('#fff4da', x, y, w, 0.9)
  rect('#786354', x, y + 2, w, 0.8)
}

export function parapet(b, x, y, w) {
  const { rect } = b
  masonry(b, x, y + 5, w, 5)
  const gap = w / Math.max(3, Math.round(w / 10))
  for (let i = 0; i < w - 0.1; i += gap) {
    const size = gap * 0.64,
      left = x + i + gap * 0.18
    masonry(b, left, y, size, 6)
    rect('#fff5d5', left, y, size, 1)
    rect('#4e4143', left + 1, y + 10, size * 0.6, 5)
    rect('#d6c6ad', left, y + 10, size * 0.48, 4)
  }
  ledge(b, x - 1, y + 8, w + 2)
}

export function arch(b, x, y, w, h, inside = '#231c20') {
  const { ctx, rect, line } = b
  const r = w / 2
  ctx.beginPath()
  ctx.arc(x, y + r, r, Math.PI, 2 * Math.PI)
  ctx.lineTo(x + r, y + h)
  ctx.lineTo(x - r, y + h)
  ctx.closePath()
  ctx.fillStyle = inside
  ctx.fill()
  ctx.strokeStyle = '#493836'
  ctx.lineWidth = 1.3
  ctx.stroke()
  for (let i = 0; i < 9; i++) {
    ctx.beginPath()
    ctx.arc(x, y + r, r + 0.75, Math.PI * (1 + i / 9), Math.PI * (1 + (i + 0.9) / 9))
    ctx.lineWidth = 1.7
    ctx.strokeStyle = i % 2 ? '#b09a84' : '#fff4d2'
    ctx.stroke()
  }
  line('#f8ebd3', 1, x - r - 0.6, y + r, x - r - 0.6, y + h)
  rect('#27181a88', x - r, y + h - 1, w, 1)
}

export function banner(b, x, y, w, h) {
  const { gradient, polygon, line, rect } = b
  const a = x - w / 2
  line('#422916', 2, a - 2, y, x + w / 2 + 2, y)
  line('#ffc869', 1, a - 2, y - 1, x + w / 2 + 2, y - 1)
  const cloth = (c, k) =>
    polygon(
      c,
      a + k,
      y,
      a + w - k,
      y,
      a + w - k,
      y + h - k * 2,
      x,
      y + h - w * 0.42 - k * 2,
      a + k,
      y + h - k * 2
    )
  cloth('#d9a64a', 0)
  cloth(gradient(a, y, w, 0, '#0b133b', '#304eb6', '#162269', '#0a113b'), 0.8)
  const mid = y + h * 0.43
  polygon(
    '#ffd769',
    a + w * 0.16,
    mid - w * 0.25,
    x - w * 0.11,
    mid - w * 0.1,
    x,
    mid - w * 0.32,
    x + w * 0.14,
    mid - w * 0.1,
    x + w * 0.84 - w * 0.5,
    mid - w * 0.25,
    x + w * 0.23,
    mid + 0.5,
    x - w * 0.23,
    mid + 0.5
  )
  rect('#eeb447', x - w * 0.25, mid + 1, w * 0.5, 1)
}

export function tower(b, x, y, width, height, level = 1) {
  const { rect, gradient, line } = b
  const w = width * 0.81,
    left = x - w / 2
  masonry(b, left, y + 9, w, height - 9, true)
  ledge(b, left - 1, y + height - 6, w + 2)
  for (let dy = 21; dy < height - 17; dy += 21) {
    arch(b, x, y + dy, Math.min(4, w * 0.16), 10)
    rect('#eee0c7', x - 3, y + dy + 10, 7, 1)
  }
  if (level > 1) {
    const h = Math.min(height * 0.35, 36)
    arch(
      b,
      x,
      y + height - h,
      w * 0.36,
      h,
      gradient(x - 7, 0, 14, 0, '#241311', '#6c4024', '#201213')
    )
    line('#171012', 1, x, y + height - h + 1, x, y + height)
  }
  parapet(b, x - width / 2 + 1, y, width - 2)
  if (level >= 3)
    banner(b, x + width * 0.33, y + 10, Math.min(14, w * 0.29), Math.min(29, height * 0.36))
}

export function wall(b, x, y, w, h) {
  masonry(b, x, y + 6, w, h - 6)
  parapet(b, x, y, w)
  for (let u = x + 9; u < x + w - 4; u += 15) b.rect('#32272a', u, y + 16, 2, 6)
}
