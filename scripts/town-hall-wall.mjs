export const WALL_WIDTH = 40

const oak = [88, 48, 30]
const plaster = [183, 163, 140]
const stone = [141, 116, 94]
const shadow = [37, 24, 20]

function grain(x, y, seed = 0) {
  let a = Math.imul(x + 1009 * seed, 374761393) + Math.imul(y, 668265263)
  a = Math.imul(a ^ (a >>> 13), 1274126177)
  return ((a ^ (a >>> 16)) >>> 0) / 4294967296
}

function tint(rgb, light) {
  return rgb
    .map((c) =>
      Math.max(0, Math.min(255, Math.round(c + light)))
        .toString(16)
        .padStart(2, '0')
    )
    .join('')
}

function timber(distance, noise, width = 4) {
  let light = 0
  if (distance < 1) light = 47
  if (distance >= width - 1) light = -36
  return tint(oak, noise * 0.65 + light)
}

function gable(x, y, z, noise) {
  const edge = 30 + (y - 21) * 0.48 - x
  const rear = x - 30 + (y - 21) * 0.64
  if (x < 1 || rear < -0.7) return '00000000'
  if (edge < -1.5) return tint([124, 62, 32], noise + (y % 5 === 0 ? -47 : 15))
  if (rear < 5) return timber(rear, noise, 5)
  if (edge < 5) return timber(edge + 1.4, noise, 6)
  if (z >= 76) return timber(z - 76, noise, 5)
  return braces(x, z, noise, Math.min(rear, edge))
}

function braces(x, z, noise, inset) {
  if (x >= 28 && x < 32) return timber(x - 28, noise)
  if (z >= 58 && z <= 61) return timber(z - 58, noise)
  const brace = Math.abs(x - 30) - 0.89 * (z - 61)
  if (z > 61 && brace >= -1 && brace < 3) return timber(brace + 1, noise)
  if (z > 61 && ((x >= 15 && x < 18) || (x >= 42 && x < 45)))
    return timber(x < 18 ? x - 15 : x - 42, noise, 3)
  return tint(plaster, noise - 26 - Math.max(0, 10 - inset) * 10)
}

function windowFrame(x, z, noise) {
  if (z >= 109) return timber(z - 109, noise, 2)
  if (x <= 24 || x >= 37) return timber(x <= 24 ? x - 21 : x - 37, noise)
  if (z >= 107 || z < 88) return timber(z < 88 ? z - 85 : z - 107, noise, 3)
  if (x === 30 || x === 31 || z === 96) return timber(x - 30, noise, 2)
  if ((x + z) % 6 === 0 || (x - z) % 6 === 0) return tint([112, 98, 79], noise)
  return tint([40, 41, 46], noise + ((x + z) % 7) * 3)
}

function upperFloor(x, z, noise) {
  if (z >= 117 || z <= 84) return tint(shadow, noise)
  if (z >= 112) return timber(z - 112, noise, 5)
  if (x < 10 || x >= 52) return timber(x < 10 ? x - 5 : x - 52, noise, 5)
  if (x >= 21 && x <= 40) return windowFrame(x, z, noise)
  const u = x <= 20 ? x - 10 : 51 - x
  const brace = u - 0.48 * (z - 86)
  if (Math.abs(brace) < 1.6) return timber(brace + 1.6, noise, 3)
  return tint(plaster, noise + 10 - Math.max(0, 92 - z) * 10 - (u < 2 ? 32 : 0))
}

function masonry(x, z, noise) {
  const band = Math.floor((z - 119) / 6),
    row = (z - 119) % 6
  const block = (x + (band % 2) * 6) % 12,
    corner = x <= 10 + (band % 2) * 2 || x >= 51 - (band % 2) * 2
  const chip = (grain(Math.floor((x + (band % 2) * 6) / 12), band, 8) - 0.5) * 35
  const seam =
    row === 0 || (!corner && block === 0) || x === 10 + (band % 2) * 2 || x === 51 - (band % 2) * 2
  const edge = seam ? -54 : [0, 20, 0, 0, 0, -14][row]
  return tint(stone, noise + chip + (corner ? 12 : 0) + edge - Math.max(0, 126 - z) * 8)
}

function lowerFloor(x, z, noise) {
  const dx = Math.abs(x < 31 ? x - 20 : x - 41)
  const radius = Math.hypot(dx, Math.min(z - 136, 0))
  if (z <= 151 && radius < 8) return arch(x, z, dx, radius, noise)
  if (z >= 152 && z <= 154 && dx <= 8) return tint(stone, noise + [37, 0, -56][z - 152])
  if (z >= 165) return tint([59, 45, 31], noise)
  if (z >= 161) return tint(stone, noise + [9, -21, -47, -47][z - 161])
  return masonry(x, z, noise)
}

function arch(x, z, dx, radius, noise) {
  if (radius <= 5) {
    if (radius > 4.25 || z < 133) return tint([28, 19, 17], noise)
    if (dx === 0 || z === 142) return tint([90, 68, 46], noise)
    return tint([41, 40, 41], noise + ((x + z) % 5 === 0 ? 36 : 0))
  }
  const joint =
    z < 136 ? Math.abs(Math.sin(Math.atan2(136 - z, dx) * 7)) < 0.32 : (z - 119) % 6 === 0
  return tint(stone, noise + (joint ? -48 : 13))
}

function wall(x, y) {
  const z = y + Math.round(0.25 * (56 - x))
  const noise = (grain(x, y) - 0.5) * 22
  if (z < 81) return gable(x, y, z, noise)
  if (z > 166 || x < 5) return '00000000'
  if (z <= 118) return upperFloor(x, z, noise)
  return lowerFloor(x, z, noise)
}

export function extendHall(points, y) {
  const front = points.map(({ x, hex }) => ({ x: x + WALL_WIDTH, hex }))
  if (y < 21 || y > 166) return front
  const end = y < 81 ? Math.max(52, Math.ceil(30 + (y - 21) * 0.48 + 2)) : 57
  const side = Array.from({ length: end }, (_, x) => ({ x, hex: wall(x, y) }))
  return side.concat(front.filter((point) => point.x >= end))
}
