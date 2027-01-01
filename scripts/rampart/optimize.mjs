import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { decodePieceToRgba, encodeStripRgba } from '../art/optimize-packs.mjs'
import { readDrawing, writeDrawing } from '../art/stops.mjs'

// Buildings are authored at 135%. Sample once at their largest in-game size.
// Scale the original outlines with the drawings to retain the same click targets.
export function optimizeHighlands(piece) {
  const terrain = piece.id === 'LAND'
  const card = piece.id === 'HIGHLANDS_CARD'
  const width = terrain ? 880 : piece.width
  const height = terrain ? 412 : piece.height
  const { w, h, rgba, palette } = decodePieceToRgba(piece, piece.bytes)
  const pixels = execFileSync(
    'magick',
    [
      '-size',
      `${w}x${h}`,
      '-depth',
      '8',
      'rgba:-',
      '-filter',
      'Lanczos',
      '-resize',
      `${width}x${height}!`,
      '-unsharp',
      '0x0.6+0.65+0.025',
      '-depth',
      '8',
      'rgba:-'
    ],
    { input: rgba, maxBuffer: width * height * 4 }
  )
  const hit = piece.hit?.map(([x, y]) => [
    Math.round((x * width) / w),
    Math.round((y * height) / h)
  ])
  const tolerance = (y) => {
    if (!terrain) return card ? 10 : 13
    // Long gradients show streaks in the sky and meadow.
    return y < 60 || y >= 210 ? 11 : 15
  }
  const { bytes } = encodeStripRgba(
    pixels,
    width,
    height,
    true,
    terrain || card,
    palette,
    tolerance,
    5
  )
  return { ...piece, drawing: [width, height], hit, bytes }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const parts = readDrawing('rampart')
  if (parts.some((p) => p.id === 'HIGHLANDS_CARD') || parts.every((p) => p.drawing[0] === p.width))
    throw Error('Use the oversampled Highlands master.')
  const land = parts.find((p) => p.id === 'LAND')
  const card = optimizeHighlands({ ...land, id: 'HIGHLANDS_CARD', width: 250, height: 117 })
  writeDrawing('rampart', [...parts.map(optimizeHighlands), card])
}
