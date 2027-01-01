import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { decodePieceToRgba, encodeStripRgba } from '../art/optimize-packs.mjs'
import { readDrawing, writeDrawing } from '../art/stops.mjs'

// Buildings are authored at 135%. Sample once at their largest in-game size.
// Scale the original outlines with the drawings to retain the same click targets.
export function optimizeHighlands(piece) {
  const { width, height, id } = piece
  if (id === 'LAND') return piece
  const land = id === 'HIGHLANDS_CARD'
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
    { input: rgba }
  )
  const hit = piece.hit?.map(([x, y]) => [
    Math.round((x * width) / w),
    Math.round((y * height) / h)
  ])
  const tolerance = () => (land ? 10 : 13)
  const { bytes } = encodeStripRgba(pixels, width, height, true, land, palette, tolerance, 5)
  return { ...piece, drawing: [width, height], hit, bytes }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const parts = readDrawing('rampart')
  if (parts.every((p) => p.drawing[0] === p.width))
    throw Error('Use the oversampled Highlands master.')
  const land = parts.find((p) => p.id === 'LAND')
  const card = optimizeHighlands({ ...land, id: 'HIGHLANDS_CARD', width: 250, height: 117 })
  writeDrawing('rampart', [...parts.map(optimizeHighlands), card])
}
