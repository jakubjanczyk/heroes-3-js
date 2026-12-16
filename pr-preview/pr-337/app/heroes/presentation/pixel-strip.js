import { bitmap } from './bitmap.js'

export function pixelStrip(palette, width, ...frames) {
  return coloredStrip(palette, width, frames)
}

// Scale the whole strip together. Separately scaled rows leave seams at fractional zoom.
export function coloredStrip(palette, width, frames, shade) {
  const strips = frames.map((frame) => frame.split('\n'))
  const height = Math.max(...strips.map((strip) => strip.length))
  const stride = width * frames.length
  const pixels = new Uint32Array(stride * height)
  const colors = new Map()
  for (const [key, hex] of Object.entries(palette)) {
    const rgb = Number.parseInt(hex.slice(0, 6), 16)
    const alpha = hex.length === 8 ? Number.parseInt(hex.slice(6), 16) : 255
    colors.set(key, (alpha << 24) | rgb)
  }
  strips.forEach((rows, frame) => {
    rows.forEach((row, y) => {
      const start = y * stride + frame * width
      for (let x = 0; x < Math.min(row.length, width); x++) {
        const color = colors.get(row[x])
        if (color === undefined) continue
        // Keep the translucent map shadow and shade each pose in its own coordinates.
        pixels[start + x] =
          shade && color >>> 24 === 255 ? 0xff000000 | shade(color & 0xffffff, x, y) : color
      }
    })
  })
  return bitmap(stride, height, pixels)
}

// Create URLs on the page, since the studio worker exits after sending its strips.
export function stripBackground(document, strip, urls) {
  const { URL, Image } = document.defaultView
  if (!Image.prototype.decode || !URL.createObjectURL) return 'none'
  const url = URL.createObjectURL(strip)
  urls?.push(url)
  return `url("${url}") no-repeat`
}
