// Eight successive contacts, tucks and extensions, in 112-unit drawing space.
// Each triple gives the knee or hock, fetlock and hoof positions.
const hind = [
  [39, 96, 50, 101, 54, 104],
  [37, 95, 48, 105, 51, 109],
  [33, 96, 39, 106, 42, 110],
  [30, 96, 28, 106, 31, 110],
  [29, 94, 20, 102, 18, 106],
  [28, 91, 16, 96, 13, 99],
  [30, 91, 23, 98, 22, 101],
  [35, 94, 40, 98, 43, 102]
]
const front = [
  [82, 95, 72, 98, 69, 101],
  [83, 95, 79, 99, 77, 102],
  [83, 94, 90, 100, 92, 104],
  [85, 92, 96, 97, 99, 101],
  [82, 96, 90, 106, 92, 110],
  [74, 97, 76, 106, 78, 110],
  [69, 97, 63, 106, 64, 110],
  [72, 95, 62, 99, 60, 101]
]
function stroke(buf, x, y, endX, endY, radius, ink) {
  const count = Math.ceil(Math.hypot(endX - x, endY - y) * 2)
  for (let i = 0; i <= count; i++) {
    const u = x + ((endX - x) * i) / count,
      v = y + ((endY - y) * i) / count
    for (let j = Math.ceil(v - radius); j <= v + radius && j < 112; j++) {
      for (let k = Math.ceil(u - radius); k <= u + radius; k++) {
        if ((u - k) ** 2 + (v - j) ** 2 <= radius ** 2) buf.writeUInt32BE(ink, 4 * (j * 112 + k))
      }
    }
  }
}

function leg(frame, root, y, angles, light) {
  const [x1, y1, x2, y2, x3, y3] = angles
  const ink = 0x211c2bff
  for (const [extra, color] of [
    [0.85, ink],
    [0, light]
  ]) {
    stroke(frame, root, y, x1, y1, 2.4 + extra, color)
    stroke(frame, x1, y1, x2, y2, 1.45 + extra, color)
    stroke(frame, x2, y2, x3, y3, 1 + extra, color)
  }
  stroke(frame, x3 - 1, y3, x3 + 2, y3, 1.1, ink)
  stroke(frame, x1 + 1, y1, x2 + 1, y2, 0.64, light === 0x635049ff ? 0x968278ff : 0xbeb39bff)
}

// The support foot passes under the robe as the caster leans forward.
export function passingStep(standing) {
  const result = Buffer.alloc(standing.length)
  for (let row = 0; row < 112; row++) {
    const lean = Math.max(0, Math.round((94 - row) / 15))
    const start = row * 448
    standing.copy(result, start + lean * 4, start, start + 448 - lean * 4)
  }
  return result
}

export function gallop(body, champion, phase) {
  const frame = Buffer.alloc(body.length)
  const lift = [-4, -2, 0, -1, -3, -1, 0, -2][phase]
  const hem = champion ? 92 : 89
  const near = champion ? 0xded3baff : 0x635049ff
  const far = champion ? 0x8c8179ff : 0x3c2c2aff
  leg(frame, 49, hem + lift - 3, hind[(phase + 1) % 8], far)
  leg(frame, 71, hem + lift - 4, front[(phase + 1) % 8], far)
  leg(frame, 41, hem + lift - 3, hind[phase], near)
  leg(frame, 76, hem + lift - 4, front[phase], near)
  for (let y = 0; y < hem; y++)
    for (let x = 0; x < 112; x++) {
      const i = 4 * (112 * y + x)
      if (!body[i + 3]) continue
      const dy =
        lift + Math.round((x - 55) * [0.035, 0.02, -0.01, -0.04, -0.05, -0.02, 0.04, 0.05][phase])
      if (y + dy >= 0) frame.writeUInt32BE(body.readUInt32BE(i), i + dy * 448)
    }
  return frame
}
