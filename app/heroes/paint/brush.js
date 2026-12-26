// Fixed seeds keep materials stable when Chrome repaints a tile or a different pose.
export function brush(ctx, seed = 113) {
  let state = seed
  function random() {
    state = Math.imul(1664525, state) + 1013904223
    return (state >>> 0) / 4294967296
  }
  function gradient(x, y, dx, dy, ...colors) {
    const paint = ctx.createLinearGradient(x, y, x + dx, y + dy)
    colors.forEach((color, i) => {
      paint.addColorStop(i / (colors.length - 1), color)
    })
    return paint
  }
  function rect(color, x, y, w, h) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  function path(points) {
    ctx.beginPath()
    ctx.moveTo(points[0], points[1])
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
  }
  function line(color, width, ...points) {
    path(points)
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.stroke()
  }
  function polygon(color, ...points) {
    path(points)
    ctx.fillStyle = color
    ctx.fill()
  }
  function oval(color, x, y, w, h, angle = 0) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(x, y, w, h, angle, 0, Math.PI * 2)
    ctx.fill()
  }
  function at(x, y, sx, sy, draw) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(sx, sy)
    draw()
    ctx.restore()
  }
  function clip(points, draw) {
    ctx.save()
    path(points)
    ctx.clip()
    draw()
    ctx.restore()
  }
  return { ctx, random, gradient, rect, polygon, line, oval, at, clip }
}

// Group the many small flecks into one path per pigment on each face.
export function surface(ctx, colors, groups) {
  for (let i = 0; i < groups.length; i++) {
    const marks = groups[i]
    if (!marks.length) continue
    ctx.beginPath()
    for (let j = 0; j < marks.length; j += 4)
      ctx.rect(marks[j], marks[j + 1], marks[j + 2], marks[j + 3])
    ctx.fillStyle = colors[i]
    ctx.fill()
  }
}
