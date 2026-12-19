const paving = [
  ['#725538', '#c2a478', '#907657', '#a28b66'],
  ['#4e3034', '#ba8057', '#8e563d', '#885440'],
  ['#655846', '#dfded5', '#89827a', '#a49484']
]

function paintStreet(ctx, active, colors) {
  let seed = 683
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function road(y0, y1, center, half, strength) {
    for (let y = y0; y < y1; y += 4) {
      const t = (y - y0) / (y1 - y0)
      const r = half(t)
      const mid = center(t)
      ctx.globalAlpha = strength * Math.min(1, (y1 - y) / 10, (y - y0 + 2) / 6)
      ctx.fillStyle = colors[3]
      ctx.fillRect(Math.floor(mid - r - rand() * 3), y, Math.round(r * 2 + rand() * 6), 4)
      for (let x = mid - r - 5; x < mid + r + 5; x += 8 + rand() * 12) {
        ctx.fillStyle = colors[Math.floor(rand() * 3)]
        ctx.fillRect(Math.round(x), y + Math.floor(rand() * 3), Math.ceil(rand() * 4), 2)
      }
    }
  }
  function bushes(x, y, r) {
    seed = 683 + x * 137 + y
    ctx.globalAlpha = 0.75
    const leaves = ['#353618', '#4e501e', '#65612b', '#7c7d39', '#93934e', '#b8ad64']
    for (let i = 0; i < r * 4; i++) {
      const u = rand() * 2 - 1
      const v = Math.sqrt(1 - u * u) * rand()
      ctx.fillStyle = leaves[Math.floor((v + rand()) * 3)]
      ctx.fillRect(Math.round(x + u * r), Math.round(y - v * r * 0.85), 2, 2)
    }
  }
  if (active.includes('TAVERN') || active.includes('TOWN_HALL'))
    road(
      409,
      468,
      (t) => 154 - 58 * t + 12 * Math.sin(t * 5),
      (t) => 6 + 11 * t,
      0.45
    )
  if (active.includes('BLACKSMITH'))
    road(
      442,
      468,
      () => 434,
      (t) => 75 + 28 * Math.sin(t * 2.9),
      0.31
    )
  if (active.includes('TAVERN')) {
    bushes(10, 461, 4)
    bushes(108, 442, 4)
  }
  if (active.includes('TOWN_HALL')) {
    bushes(125, 432, 10)
    bushes(252, 387, 8)
    bushes(265, 381, 5)
  }
  if (active.includes('BLACKSMITH')) {
    bushes(345, 440, 7)
    bushes(522, 436, 5)
  }
}

function drawShadows(ctx, shadows) {
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
  gradient.addColorStop(0.12, '#201407')
  gradient.addColorStop(0.44, '#2817089e')
  gradient.addColorStop(0.72, '#28170800')
  ctx.fillStyle = gradient
  for (const entry of shadows) {
    const [x, y, width, height, opacity] = entry.trim().split(/\s+/).map(Number)
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(width / 2, height / 2)
    ctx.globalAlpha = opacity
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
}

registerPaint(
  'castle-ground',
  class {
    static get inputProperties() {
      return ['--castle-street', '--castle-season', '--castle-shadows']
    }
    paint(ctx, size, props) {
      const active = props.get('--castle-street')?.toString().trim().split(/\s+/)
      const shadows = props.get('--castle-shadows')?.toString().trim()
      const season = Number(props.get('--castle-season'))
      ctx.scale(size.width / 1000, size.height / 468)
      if (shadows) drawShadows(ctx, shadows.split(','))
      if (active?.length && active[0] !== 'none')
        paintStreet(ctx, active, paving[season] || paving[0])
    }
  }
)
