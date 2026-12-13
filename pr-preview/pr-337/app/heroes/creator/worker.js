import { sheets } from '../presentation/griffin.js'
import { palette } from '../presentation/griffin-art.js'
import { mapStrips } from '../presentation/griffin-map.js'
import { coloredStrip } from '../presentation/pixel-strip.js'

function buildArt(instance, { coat, wings, crest, pattern }) {
  const pigments = [coat, wings, crest].map((hex) => Number.parseInt(hex.slice(1), 16))
  function strip(colors, width, ...frames) {
    return coloredStrip(
      (key, x, y) => {
        const hex = colors[key]
        if (hex?.length !== 6) return hex
        const color = instance.exports.shade(Number.parseInt(hex, 16), ...pigments, pattern, x, y)
        return color.toString(16).padStart(6, '0')
      },
      width,
      frames
    )
  }
  const art = mapStrips(strip)
  for (const [kind, poses] of Object.entries(sheets)) {
    art[kind] = strip(palette, 64, ...poses.map(({ top, rows }) => '\n'.repeat(top) + rows))
  }
  return art
}

self.onmessage = async ({ data }) => {
  try {
    const response = await fetch(new URL('./griffin.wasm', import.meta.url))
    const { instance } = await WebAssembly.instantiate(await response.arrayBuffer())
    self.postMessage(buildArt(instance, data))
  } catch {
    self.postMessage(null)
  }
}
