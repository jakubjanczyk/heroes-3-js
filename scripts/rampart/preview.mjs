import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { packDrawing } from '../castle/stops.mjs'

const read = (name) => readFileSync(new URL(name, import.meta.url))
const bundle = gunzipSync(read('highlands.gradients.gz'))
let offset = bundle.readUInt32LE(0) + 4
const original = JSON.parse(bundle.toString('utf8', 4, offset))
const layers = new Map()
for (const { length, ...part } of original) {
  const bytes = bundle.subarray(offset, offset + length)
  offset += length
  layers.set(part.id, { ...part, bytes })
}
const layout = JSON.parse(read('layout.json'))
const parts = layout.map(([id, center, baseline, width, height, level]) => {
  const part = layers.get(id)
  if (!part) throw Error(`Unknown or repeated layer ${id}`)
  layers.delete(id)
  return { ...part, x: Math.round(center - width / 2), y: baseline - height, width, height, level }
})
if (layers.size) throw Error(`Missing layers ${[...layers.keys()].join(', ')}`)
const preview = read('preview.html')
  .toString()
  .replace('PACK64', packDrawing(parts).toString('base64'))
  .replace('PROGRAM64', read('../../app/heroes/gradients/gradient.wasm').toString('base64'))
mkdirSync('dist', { recursive: true })
writeFileSync('dist/highlands.html', preview)
console.log('Open dist/highlands.html')
