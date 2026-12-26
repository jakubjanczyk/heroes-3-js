import { execFileSync } from 'node:child_process'

function decode(source) {
  if (source.length < 24) throw Error('Expected a PNG sheet.')
  const size = source.readUInt32BE(16)
  if (
    source.toString('hex', 0, 8) !== '89504e470d0a1a0a' ||
    source.readUInt32BE(20) !== size ||
    size < 192 ||
    size > 4096
  )
    throw Error('Use a square transparent PNG between 192 and 4096 pixels wide.')
  const args = ['png:-', '-colorspace', 'sRGB', '-alpha', 'on', '-depth', '8', 'rgba:-']
  const pixels = magick(args, source)
  if (pixels.length !== size * size * 4) throw Error('Expected one image.')
  return { size, pixels }
}

function magick(args, input) {
  return execFileSync('magick', args, { input, maxBuffer: 72 * 1024 * 1024 })
}

function bounds({ size, pixels }, cell) {
  const col = cell % 3
  const row = Math.floor(cell / 3)
  const edge = (n) => Math.round((size * n) / 3)
  let left = size,
    top = size,
    right = -1,
    bottom = -1
  for (let y = edge(row); y < edge(row + 1); y++) {
    for (let x = edge(col); x < edge(col + 1); x++) {
      if (pixels[(y * size + x) * 4 + 3] < 128) continue
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
    }
  }
  if (right < left) throw Error(`Cell ${cell + 1} is empty.`)
  if (
    left === edge(col) ||
    right === edge(col + 1) - 1 ||
    top === edge(row) ||
    bottom === edge(row + 1) - 1
  )
    throw Error(`Art touches the edge of cell ${cell + 1}. Add a transparent gutter.`)
  return { width: right - left + 1, height: bottom - top + 1, left, top }
}

function frames(sheet, cells, width, height, margin) {
  // Feet share a baseline. A raised arm must not shrink the entire character.
  const scale = Math.min(
    (width - margin) / Math.max(...cells.map((cell) => cell.width)),
    (height - margin) / Math.max(...cells.map((cell) => cell.height))
  )
  return cells.map((cell) => {
    const crop = `${cell.width}x${cell.height}+${cell.left}+${cell.top}`
    const resized = `${Math.round(cell.width * scale)}x${Math.round(cell.height * scale)}!`
    const args = [
      '-size',
      `${sheet.size}x${sheet.size}`,
      '-depth',
      '8',
      'rgba:-',
      '-crop',
      crop,
      '+repage',
      '-filter',
      'Lanczos',
      '-resize',
      resized,
      '-unsharp',
      '0x0.65+0.9+0.02',
      '-modulate',
      '115,132,100',
      '-channel',
      'A',
      '-threshold',
      width === 40 ? '22%' : '34%',
      '+channel',
      '-background',
      'none',
      '-gravity',
      'south',
      '-extent',
      `${width}x${height - margin / 2}`,
      '-gravity',
      'north',
      '-extent',
      `${width}x${height}`,
      '-depth',
      '8',
      'rgba:-'
    ]
    return magick(args, sheet.pixels)
  })
}

export { decode, frames, bounds }
