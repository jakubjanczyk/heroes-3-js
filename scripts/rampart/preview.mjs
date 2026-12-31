import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { layout } from '../../app/heroes/presentation/rampart-sites.js'
import { packDrawing, readDrawing } from '../art/stops.mjs'

const read = (name) => readFileSync(new URL(name, import.meta.url))
const layers = new Map(readDrawing('rampart').map((part) => [part.id, part]))
layers.delete('HIGHLANDS_CARD')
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
