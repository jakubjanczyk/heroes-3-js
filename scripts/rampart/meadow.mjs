import { execFileSync } from 'node:child_process'
import { decodePieceToRgba } from '../art/optimize-packs.mjs'
import { encodeStops, readDrawing } from '../art/stops.mjs'

export function meadow() {
  const land = readDrawing('rampart').find((part) => part.id === 'LAND')
  const { w, h, rgba } = decodePieceToRgba(land, land.bytes)
  const pixels = execFileSync(
    'magick',
    [
      '-size',
      `${w}x${h}`,
      '-depth',
      '8',
      'rgba:-',
      '-crop',
      '635x462+16+0',
      '+repage',
      '-resize',
      '132x96!',
      '-modulate',
      '85,90,100',
      '-depth',
      '8',
      'rgba:-'
    ],
    { input: rgba }
  )
  return {
    id: 'MEADOW',
    pose: 'prop',
    width: 132,
    height: 96,
    bytes: encodeStops(pixels, 132, 96, () => 13)
  }
}
