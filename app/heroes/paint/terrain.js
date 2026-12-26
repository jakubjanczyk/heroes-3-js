import { tower, wall } from './stone.js'
import { roof } from './timber.js'

export function crag(b, x, y, w, h) {
  const { random, polygon, line } = b
  const ridge = x + w * 0.42
  const top = y - h
  const edge = [
    x - w * 0.1,
    y,
    ridge - w * 0.18,
    top + h * 0.2,
    ridge,
    top,
    ridge + w * 0.14,
    top + h * 0.16,
    x + w,
    y
  ]
  b.clip(edge, () => {
    polygon('#835c42', ...edge)
    for (let i = 0; i < 92; i++) {
      const u = x + random() * w
      const v = y - random() * h * 1.1
      const dx = (u - ridge) * 0.35
      const span = w * (0.04 + random() * 0.15)
      const dy = h * (0.09 + random() * 0.26)
      polygon(u < ridge ? '#bf9266' : '#956c49', u, v, u + dx - span, v + dy, u + dx, v + dy)
      polygon('#553e33', u, v, u + dx, v + dy, u + dx + span, v + dy)
      line('#ddbd89', 1, u - 1, v + 2, u + dx - span * 0.7, v + dy * 0.82)
    }
  })
}

export function bush(b, x, y, r) {
  const { rect, random, oval } = b
  oval('#25321f', x, y, r, r * 0.75)
  for (let i = 0; i < r * 3; i++) {
    const dx = (random() * 2 - 1) * r
    const dy = Math.sqrt(r * r - dx * dx) * (random() - 0.76)
    const shade = i % 3 ? '#515720' : '#313d19'
    rect(dy < -r * 0.28 ? '#9a9844' : shade, x + dx - 1, y + dy - 1, 2 + random() * 3, 2)
  }
}

function mountains(b) {
  const { random, line, polygon } = b
  for (let i = 0; i < 33; i++) {
    const x = i * 34 - 31,
      y = 95 + random() * 80
    const left = x - 80 - random() * 60
    polygon('#7c94a7', left, 218, x - 34, y + 33, x - 24, y + 29, x, y, x + 94, 220)
    polygon('#465c7a', x, y, x + 15, y + 42, x + 8, y + 50, x + 39, 218, x + 94, 220)
    polygon(
      '#e2e8e4',
      x,
      y,
      x - 30,
      y + 39,
      x - 14,
      y + 27,
      x - 22,
      y + 45,
      x,
      y + 12,
      x + 20,
      y + 26
    )
    for (let j = 0; j < 20; j++) {
      const side = random() - 0.53
      const depth = random() * 58 + 7
      const u = x + side * depth * 1.6,
        v = y + depth
      line(
        side < 0 ? '#eff4ee77' : '#a9c1d47d',
        1.3,
        u,
        v,
        u + side * 24,
        v + 16,
        u + side * 22,
        v + 20
      )
    }
  }
}

function sky(b, season) {
  const { gradient, rect, ctx, random } = b
  const dusk = season === 1
  rect(
    gradient(
      0,
      0,
      0,
      210,
      dusk ? '#453e74' : '#224f9a',
      dusk ? '#dd8552' : '#70a4d5',
      dusk ? '#ffe19f' : '#e0e5df'
    ),
    0,
    0,
    1000,
    225
  )
  ctx.save()
  ctx.scale(1, 0.53)
  for (let i = 0; i < 32; i++) {
    const x = random() * 1080 - 70
    const y = random() * 228 - 12
    for (let j = 0; j < 11; j++) {
      const u = x + random() * 150
      const v = y - random() * 38
      const r = 11 + random() * 49
      const cloud = ctx.createRadialGradient(u, v, 0, u, v, r)
      cloud.addColorStop(0, dusk ? '#ffe4b86e' : '#f9ffff83')
      cloud.addColorStop(0.59, dusk ? '#f5cd9140' : '#ebefe742')
      cloud.addColorStop(1, '#e8f4ff00')
      rect(cloud, u - r, v - r, r * 2, r * 2)
    }
  }
  ctx.restore()
  mountains(b)
}

function inlet(b) {
  const { gradient, rect, random, polygon } = b
  rect(gradient(0, 190, 0, 85, '#4591be', '#7cb7d3', '#cbddda'), 445, 193, 370, 91)
  for (let i = 0; i < 310; i++)
    rect(
      i % 4 ? '#d1ebf292' : '#355f89a1',
      496 + random() * 280,
      194 + random() * 87,
      1 + random() * 17,
      1
    )
  for (const side of [-1, 1]) {
    const edge = side === 1 ? 1000 : 0
    const k = side === 1 ? 730 : 543
    polygon(
      '#334826',
      edge,
      109,
      k,
      189,
      k + 36 * side,
      208,
      k - 19 * side,
      234,
      k + 25 * side,
      259,
      edge,
      307
    )
    for (let x = Math.min(edge, k); x < Math.max(edge, k); x += 4) {
      const y = 197 - Math.abs(x - k) * 0.13 + random() * 22
      bush(b, x, y, 10 + random() * 18)
    }
  }
}

function meadow(b, season) {
  const { random, polygon, rect, gradient, line } = b
  const snow = season === 2
  const land = [
    0, 197, 225, 222, 433, 206, 575, 249, 619, 273, 710, 262, 777, 220, 1000, 194, 1000, 468, 0, 468
  ]
  b.clip(land, () => {
    rect(
      gradient(
        0,
        216,
        0,
        260,
        ...(snow ? ['#637687', '#c8d8e6', '#a2bbc9'] : ['#606829', '#98924a', '#7f6a39', '#53431f'])
      ),
      0,
      180,
      1000,
      300
    )
    for (const [x, y, w] of [
      [145, 469, 18],
      [513, 470, 36],
      [948, 468, 15]
    ]) {
      polygon('#a88357', x - w, y, x + w, y, 618, 264, 603, 264)
      line('#d6b581', 2, x + w, y, 618, 264)
    }
    for (let i = 0; i < 8700; i++) {
      rect(
        i % 3 ? '#3221134d' : '#fff1c469',
        random() * 1000,
        200 + random() * 269,
        random() * 4 + 1,
        random() * 1.7 + 0.35
      )
    }
  })
}

export function landscape(b, season) {
  sky(b, season)
  inlet(b)
  meadow(b, season)
  for (let x = 0; x < 565; x += 38) {
    crag(b, x, 205 + x * 0.039, 58 + b.random() * 29, 22 + b.random() * 40)
  }
  crag(b, 2, 214, 129, 83)
  crag(b, 13, 214, 95, 62)
  b.rect('#ac865a', 35, 153, 44, 5)
  for (let x = 727; x <= 1010; x += 44) {
    crag(b, x, 233, 81, 32 + b.random() * 53)
  }
  for (let x = 0; x < 1010; x += 8) {
    if (x > 592 && x < 734) continue
    const y = x < 600 ? 210 + x * 0.041 : 234
    bush(b, x, y - 10 * b.random(), 7 + b.random() * 14)
  }
  for (let i = 0; i < 6; i++) {
    cottage(b, 273 + i * 42, 267 + b.random() * 37, 45, 37)
  }
}

// Low, closely spaced houses establish scale behind the larger clickable buildings.
function cottage(b, x, y, w, h) {
  const { rect, polygon, line, random, oval } = b
  oval('#21181264', x + w * 0.54, y + h, w * 0.54, h * 0.13)
  const eave = y + h * 0.52
  rect(random() > 0.4 ? '#c4aa82' : '#957451', x + 3, eave, w - 6, h * 0.48)
  rect('#503827', x + 3, eave, w * 0.3, h * 0.48)
  const peak = x + w * 0.25
  roof(b, x, y, w, h * 0.54)
  polygon('#60402a', x + 3, eave, peak, y + 3, x + w * 0.42, eave)
  line('#c79463', 1.4, x, eave, peak, y, x + w * 0.43, eave)
  rect('#251c18', peak - 3, eave - h * 0.24, 5, h * 0.16)
  rect('#39251a', x + 3, eave, w - 6, 3)
  for (const u of [0.15, 0.44, 0.78]) {
    const left = x + w * u
    rect('#221a18', left, eave + 5, w * 0.09, h * 0.17)
    rect('#f1ca7e99', left + 1, eave + 6, 1, h * 0.11)
  }
  rect('#281714', x + w * 0.57, eave + h * 0.11, w * 0.14, h * 0.37)
}

export function ridge(b) {
  for (let x = 1; x < 340; x += 26) {
    if (x % 3 === 0) crag(b, x, 38 + x * 0.04, 34, 32)
    bush(b, x + 7, 34 + x * 0.047, 9 + b.random() * 6)
  }
}

export function street(b) {
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 5; col++) {
      const x = col * 67 + 16 + row * 26
      const y = 70 + row * 39 - 19 * b.random() - col * 7
      if (x < 129 && row === 2) continue
      const w = 65 + b.random() * 20
      const h = 47 + 22 * b.random()
      cottage(b, x, y, w, h)
      if (b.random() > 0.5) bush(b, x + 7, y + h, 5)
    }
  }
}

export function courtyard(b) {
  const { rect, gradient, random } = b
  rect(gradient(0, 0, 0, 91, '#415998', '#a7d6ea', '#ecdfac'), 0, 0, 132, 96)
  for (let i = 0; i < 35; i++)
    b.oval('#fffcdf44', random() * 132, random() * 30 + 10, 3 + random() * 15, random() * 4 + 1)
  wall(b, 0, 44, 143, 23)
  for (const x of [6, 27, 105, 126]) tower(b, x, 26 - (x % 11), 17, 50, 3)
  rect(gradient(0, 66, 0, 30, '#576338', '#939051', '#a0824f'), 0, 66, 132, 31)
  for (let i = 0; i < 430; i++)
    rect(
      i % 2 ? '#341e105c' : '#f8e79693',
      random() * 132,
      66 + random() * 31,
      1 + random() * 2,
      0.7
    )
}
