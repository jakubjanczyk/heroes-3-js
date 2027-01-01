import { readFileSync } from 'node:fs'
import { portraitNames } from '../../app/heroes/presentation/hero-portrait.js'
import { encodeStops, writeDrawing } from './stops.mjs'
import { decode } from './units/sheet.mjs'

const width = 80
const columns = 4
const { pixels, size, height } = decode(readFileSync('art-source/heroes/portraits.png'))
if (size !== width * columns || height !== width * Math.ceil(portraitNames.length / columns))
  throw Error('Expected four 80px portraits per row.')
const portraits = portraitNames.map((_, id) => {
  const face = Buffer.alloc(width * width * 4)
  for (let y = 0; y < width; y++) {
    const start = ((Math.floor(id / columns) * width + y) * size + (id % columns) * width) * 4
    pixels.copy(face, y * width * 4, start, start + width * 4)
  }
  return { id, width, height: width, bytes: encodeStops(face, width, width, () => 15) }
})
writeDrawing('hero-portraits', portraits)
