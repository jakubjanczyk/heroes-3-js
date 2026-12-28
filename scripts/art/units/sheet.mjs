import { execFileSync } from 'node:child_process'

function decode(source) {
  if (source.length < 24) throw Error('Expected a PNG sheet.')
  const size = source.readUInt32BE(16)
  const height = source.readUInt32BE(20)
  if (
    source.toString('hex', 0, 8) !== '89504e470d0a1a0a' ||
    height < 192 ||
    height > 4096 ||
    size < 192 ||
    size > 4096
  )
    throw Error('Use a transparent PNG with both dimensions between 192 and 4096 pixels.')
  const args = ['png:-', '-colorspace', 'sRGB', '-alpha', 'on', '-depth', '8', 'rgba:-']
  const pixels = magick(args, source)
  if (pixels.length !== size * height * 4) throw Error('Expected one image.')
  return { size, height, pixels }
}

function magick(args, input) {
  return execFileSync('magick', args, { input, maxBuffer: 72 * 1024 * 1024 })
}

// A wing may cross the nominal third. Move the cut only through clear space.
function gutters(occupied) {
  const size = occupied.length
  function cut(n) {
    const target = Math.round((size * n) / 3)
    for (let d = 0; d <= Math.floor(size / 9); d++) {
      for (const i of [target - d, target + d]) if (!occupied[i - 1] && !occupied[i]) return i
    }
    throw Error('Poses overlap or have no clear gutter near a grid line.')
  }
  return [0, cut(1), cut(2), size]
}

function grid({ size, height = size, pixels }) {
  const rows = new Uint8Array(height)
  for (let i = 0; i < size * height; i++)
    if (pixels[4 * i + 3] >= 128) rows[Math.floor(i / size)] = 1
  const y = gutters(rows)
  return [0, 1, 2].map((row) => {
    const columns = new Uint8Array(size)
    for (let i = y[row] * size; i < y[row + 1] * size; i++)
      if (pixels[4 * i + 3] >= 128) columns[i % size] = 1
    return { start: y[row], end: y[row + 1], x: gutters(columns) }
  })
}

function bounds(sheet, cell, lines = grid(sheet)) {
  const { size, pixels } = sheet
  const col = cell % 3
  const { start, end, x: edges } = lines[Math.floor(cell / 3)]
  let left = size,
    top = sheet.height ?? size,
    right = -1,
    bottom = -1
  for (let y = start; y < end; y++) {
    for (let x = edges[col]; x < edges[col + 1]; x++) {
      if (pixels[(y * size + x) * 4 + 3] < 128) continue
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
    }
  }
  if (right < left) throw Error(`Cell ${cell + 1} is empty.`)
  if (left === edges[col] || right === edges[col + 1] - 1 || top === start || bottom === end - 1)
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
      `${sheet.size}x${sheet.height ?? sheet.size}`,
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
      ...(sheet.preserveColors ? [] : ['-modulate', '115,132,100']),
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

export { decode, frames, bounds, grid }
