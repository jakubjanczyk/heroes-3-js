// The C++ side batches drawing operations so a stone or a leaf does not
// require its own call across the WebAssembly boundary.
const palette = new Map()
function color(value) {
  let css = palette.get(value)
  if (!css) {
    css = `#${value.toString(16).padStart(6, '0')}`
    palette.set(value, css)
  }
  return css
}

function shade(ctx, a, i) {
  const c = color(a[i])
  const x = a[i + 3],
    y = a[i + 4],
    w = a[i + 5],
    h = a[i + 6]
  const vertical = a[i + 7]
  const g = ctx.createLinearGradient(x, y, x + (vertical ? 0 : w), y + (vertical ? h : 0))
  for (let n = 0; n < 2; n++) {
    const alpha = Math.round(255 * a[i + 1 + n])
      .toString(16)
      .padStart(2, '0')
    g.addColorStop(n, c + alpha)
  }
  ctx.fillStyle = g
  ctx.fillRect(x, y, w, h)
}

export function draw(ctx, a, count) {
  let i = 0
  while (i < count) {
    switch (a[i++]) {
      case 0:
        ctx.fillStyle = color(a[i++])
        ctx.fillRect(a[i], a[i + 1], a[i + 2], a[i + 3])
        i += 4
        break
      case 1:
        ctx.fillStyle = color(a[i++])
        ctx.beginPath()
        ctx.moveTo(a[i], a[i + 1])
        ctx.lineTo(a[i + 2], a[i + 3])
        ctx.lineTo(a[i + 4], a[i + 5])
        ctx.lineTo(a[i + 6], a[i + 7])
        ctx.fill()
        i += 8
        break
      case 2:
        ctx.strokeStyle = color(a[i++])
        ctx.lineWidth = a[i++]
        ctx.beginPath()
        ctx.moveTo(a[i], a[i + 1])
        ctx.lineTo(a[i + 2], a[i + 3])
        ctx.stroke()
        i += 4
        break
      case 3:
        shade(ctx, a, i)
        i += 8
        break
      case 4:
        ctx.save()
        ctx.transform(1, a[i + 2], 0, 1, a[i], a[i + 1])
        i += 3
        break
      case 5:
        ctx.restore()
        break
      case 6:
        ctx.fillStyle = color(a[i++])
        ctx.beginPath()
        break
      case 7:
        ctx.rect(a[i], a[i + 1], a[i + 2], a[i + 3])
        i += 4
        break
      case 8:
        ctx.fill()
        break
      default:
        throw Error('Unknown keep drawing command')
    }
  }
}
