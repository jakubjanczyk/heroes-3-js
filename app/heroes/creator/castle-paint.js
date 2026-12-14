function drawingRows([width, height, encoded]) {
  const words = new Uint16Array(Uint8Array.fromBase64(encoded).buffer)
  const rows = []
  for (let i = 0; i < words.length; ) {
    const y = words[i++]
    const length = words[i++]
    rows.push([y, words.subarray(i, i + length)])
    i += length
  }
  return { width, height, rows }
}

function paintDrawing(ctx, size, { width, height, rows }, colors) {
  ctx.scale(size.width / width, size.height / height)
  for (const [y, points] of rows) {
    const gradient = ctx.createLinearGradient(0, 0, width, 0)
    for (let i = 0; i < points.length; i += 2) {
      gradient.addColorStop((points[i] + 0.5) / width, colors[points[i + 1]])
    }
    ctx.fillStyle = gradient
    ctx.fillRect(0, y, width, 2)
  }
}

function paving(rows, colors) {
  const lines = []
  for (const [y, points] of rows) {
    if (y < 410 || y >= 450) continue
    const line = []
    for (let i = 0; i < points.length; i += 2) {
      const x = points[i]
      if (x >= 580 && x <= 860) line.push([x, colors[points[i + 1]]])
    }
    lines[y - 410] = line
  }
  return lines
}

function drawStreet(ctx, active, lines) {
  let seed = 683
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function block(x, y, w, h, style) {
    ctx.fillStyle = style
    ctx.fillRect(
      Math.round(x),
      Math.round(y),
      Math.max(1, Math.round(w)),
      Math.max(1, Math.round(h))
    )
  }
  function road(y0, y1, center, half, strength) {
    for (let y = y0; y < y1; y++) {
      const t = (y - y0) / (y1 - y0),
        r = half(t),
        mid = center(t)
      const source = 720 + Math.round(11 * Math.sin(t * 7))
      const offset = Math.round(mid - source)
      const g = ctx.createLinearGradient(580 + offset, 0, 861 + offset, 0)
      const end = Math.min(1, (y1 - y) / 9, (y - y0 + 2) / 6)
      for (const [x, c] of lines[y % 40]) {
        const edge = (r - Math.abs(x - source) + 6 + rand() * 4) / 13
        const alpha = Math.round(255 * strength * end * Math.max(0, Math.min(1, edge)))
        g.addColorStop((x - 580 + 0.5) / 281, c + alpha.toString(16).padStart(2, '0'))
      }
      ctx.fillStyle = g
      ctx.fillRect(Math.floor(mid - r - 10), y, Math.ceil(r * 2 + 20), 1)
    }
  }
  function bushes(x, y, r) {
    seed = 683 + x * 137 + y
    for (let i = 0; i < r * 3; i++) {
      const u = rand() * 2 - 1,
        px = x + u * r,
        py = y - Math.sqrt(1 - u * u) * r * rand() * 0.72
      for (let j = 0; j < 20; j++) {
        const a = rand() * Math.PI * 2,
          d = rand() * 4
        const light = (1 - Math.sin(a) - Math.cos(a)) * 0.22 + rand() * 0.46
        const c = ['#292911', '#353618', '#4e501e', '#65612b', '#7c7d39', '#93934e', '#b8ad64'][
          Math.max(0, Math.min(6, Math.floor(light * 6)))
        ]
        ctx.globalAlpha = 0.62
        block(px + d * Math.cos(a), py + d * Math.sin(a), 1 + rand() * 1.4, 1 + rand() * 0.8, c)
      }
    }
  }
  if (active.includes('TAVERN') || active.includes('TOWN_HALL'))
    road(
      322,
      444,
      (t) => 99 + 65 * t + 12 * Math.sin(t * 5),
      (t) => 6 + 11 * t,
      0.86
    )
  if (active.includes('BLACKSMITH'))
    road(
      412,
      453,
      () => 478,
      (t) => 75 + 28 * Math.sin(t * 2.9),
      0.91
    )
  if (active.includes('TAVERN')) {
    bushes(10, 438, 4)
    bushes(125, 437, 4)
  }
  if (active.includes('TOWN_HALL')) {
    bushes(159, 443, 10)
    bushes(361, 444, 8)
    bushes(371, 445, 5)
  }
  if (active.includes('BLACKSMITH')) {
    bushes(390, 430, 7)
    bushes(566, 427, 5)
  }
}

// Appended by the worker so the worklet needs no network or access to the page.
export function installCastle(colors, encoded) {
  const drawings = new Map()
  function drawing(name) {
    if (!drawings.has(name)) drawings.set(name, drawingRows(encoded[name]))
    return drawings.get(name)
  }
  let street
  registerPaint(
    'castle',
    class {
      static get inputProperties() {
        return ['--castle-piece']
      }
      paint(ctx, size, props) {
        const name = props.get('--castle-piece').toString().trim()
        if (Object.hasOwn(encoded, name)) paintDrawing(ctx, size, drawing(name), colors)
      }
    }
  )
  registerPaint(
    'castle-street',
    class {
      static get inputProperties() {
        return ['--castle-street']
      }
      paint(ctx, size, props) {
        const active = props.get('--castle-street')?.toString().trim().split(/\s+/)
        if (!active?.length) return
        street ??= paving(drawing('LAND').rows, colors)
        ctx.scale(size.width / 600, size.height / 144)
        ctx.translate(0, -316)
        drawStreet(ctx, active, street)
      }
    }
  )
}
