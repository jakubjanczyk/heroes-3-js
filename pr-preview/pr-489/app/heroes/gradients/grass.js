const BLADES = [
  '#0a18074c',
  '#142e0c4b',
  '#2e38103d',
  '#3a381a3f',
  '#41561642',
  '#3c5f2e37',
  '#6a8d3d36',
  '#9ca14545',
  '#81a5473d',
  '#c4c0583f'
]
const SHADOWS = [
  '#0828074c',
  '#1b360753',
  '#182e0b44',
  '#2b53113b',
  '#4a551937',
  '#5484323c',
  '#959e2f45',
  '#8dba3d48'
]
const MOSS = ['#2d3f0627', '#3a4e1727', '#7e952c1f', '#18330d2f', '#284b0f27']

function makeGrain() {
  let seed = 127
  // The tilt advances one colour per pixel along one axis and a whole
  // stride along the other, giving the grass its fine, irregular grain.
  return (stride, count, palette, scale = 1) => {
    const size = Math.hypot(1, stride) / scale
    const angle = (stride < 0 ? 0 : 90) + (Math.atan(stride) * 180) / Math.PI
    const stops = []
    for (let i = 0; i < count; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const color = palette[Math.floor((seed / 4294967296) * palette.length)]
      stops.push(`${color} ${(i / size).toFixed(5)}px ${((i + 1) / size).toFixed(5)}px`)
    }
    return `repeating-linear-gradient(${angle}deg, ${stops.join(',')}) 0 0 / 256px 256px`
  }
}

function patch(width, height, x, y, color, spots) {
  return spots.map(
    ([dx, dy, rx, ry]) =>
      `radial-gradient(ellipse ${rx}px ${ry}px at ${x + dx}px ${y + dy}px, ${color} 28%, transparent) 0 0 / ${width}px ${height}px`
  )
}

export function prepareGrass(document) {
  const grain = makeGrain()
  const layers = [
    grain(31, 997, BLADES),
    grain(-19, 601, SHADOWS),
    grain(7, 211, MOSS, 2.8),
    ...patch(487, 361, 350, 184, '#693318ff', [
      [-8, -3, 6, 2],
      [-4, -1, 6, 3],
      [1, 1, 7, 3],
      [6, 0, 5, 2],
      [9, -2, 4, 2],
      [1, 4, 3, 2]
    ]),
    ...patch(381, 413, 49, 82, '#562d13df', [
      [0, -5, 3, 4],
      [2, -2, 3, 4],
      [0, 1, 4, 3],
      [-4, 3, 5, 2],
      [-8, 4, 3, 1.5],
      [4, 2, 4, 1.5]
    ]),
    ...patch(429, 347, 102, 121, '#9b5128ee', [
      [-6, 0, 6, 4],
      [0, -2, 8, 5],
      [5, 1, 7, 5],
      [10, 3, 4, 2],
      [-3, 4, 3, 2]
    ]),
    ...patch(457, 317, 193, 266, '#7b4222dd', [
      [-5, 3, 5, 2],
      [0, 0, 6, 3],
      [4, -3, 4, 3],
      [7, -6, 2, 2]
    ]),
    ...patch(383, 399, 248, 56, '#613818cf', [
      [-4, -3, 4, 3],
      [0, 0, 4, 4],
      [1, 4, 2, 3]
    ]),
    ...patch(353, 382, 142, 309, '#985024cd', [
      [-7, 1, 6, 3],
      [0, 0, 8, 4],
      [5, -2, 5, 4],
      [9, 1, 4, 2]
    ]),
    ...patch(511, 349, 475, 241, '#5c351cea', [
      [-5, -2, 4, 2],
      [0, 0, 6, 3],
      [4, 2, 4, 3],
      [3, 6, 3, 3]
    ]),
    ...patch(179, 137, 69, 34, '#0e3512bf', [
      [-9, 6, 18, 10],
      [3, 0, 18, 13],
      [15, -4, 12, 8],
      [7, 10, 9, 6]
    ]),
    ...patch(151, 173, 104, 75, '#88983996', [
      [-11, -3, 11, 7],
      [0, 1, 17, 10],
      [12, 4, 11, 7]
    ]),
    'radial-gradient(ellipse closest-side, #6c8a2964, transparent) 0 0 / 49px 35px',
    'radial-gradient(ellipse closest-side, #183517a0, transparent) 0 0 / 71px 47px',
    'radial-gradient(ellipse closest-side, #486720, transparent) 0 0 / 117px 91px'
  ]
  const style = document.createElement('style')
  style.textContent = `.terrain-tile.terrain-tile--grass { background: ${layers.join(',')}, #2c5d1a; background-position: var(--terrain-offset); }`
  document.head.append(style)
}
