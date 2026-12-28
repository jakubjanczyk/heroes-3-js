const clamp = (x) => Math.min(1, Math.max(0, x))
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * clamp(t))
function ramp(...hex) {
  const stops = hex.map((c) => [c >> 16, (c >> 8) & 255, c & 255])
  return (v) => {
    const f = clamp(v / 255) * (stops.length - 1)
    const k = Math.min(stops.length - 2, Math.floor(f))
    return mix(stops[k], stops[k + 1], f - k)
  }
}
const steel = ramp(0x080910, 0x232332, 0x515364, 0x999ba1, 0xfffcf4)
const linen = ramp(0x0d0e17, 0x3c3b4e, 0x828297, 0xc0c0ca, 0xfffaeb)
const blue = ramp(0x050617, 0x101647, 0x172b87, 0x334da1, 0x98b2f3)
const leather = ramp(0x0e0a0c, 0x321f19, 0x62382b, 0x89503c, 0xc39c6e)
const gold = ramp(0x100b0b, 0x3e2914, 0x88602d, 0xc6a251, 0xffedb5)
const hide = ramp(0x0d0b10, 0x31241f, 0x61452d, 0x987345, 0xcead73)
const tawny = ramp(0x191115, 0x4b300e, 0x866313, 0xc69924, 0xffda4a)
const ivory = ramp(0x121322, 0x30303a, 0x555768, 0x82858f, 0xd7d9de)
const flesh = ramp(0x1a0e12, 0x49271c, 0x965f44, 0xd3a47d, 0xffe6bc)

// These are colour masks for the Castle sheets. Coordinates are relative to the
// visible figure, so the same dye reaches the tunic on a bust and a full figure.
function feathers({ id, u, v, portrait, pose, warm }, value) {
  if (id === 'ROYAL_GRIFFIN') {
    if (warm && (v > 0.66 || u > 0.81)) return gold(value)
    return mix(ivory(value * 0.94), linen(value * 0.94), (u - 0.56) * 5 + 0.36 - v * 0.35)
  }
  const extended = pose === 'raised' || pose === 'attack'
  const boundary = extended ? 0.78 : 0.54
  const breast = portrait ? 0.4 : boundary
  return mix(hide(value * 0.94), tawny(value), (u - breast) * 8 + (0.48 - v) * 0.72)
}

function cavalry({ id, u, v, portrait, r, g, b, brass }, value) {
  if (r > g * 1.65 && r > b * 1.5) return [r * 0.92, g * 0.8, b * 0.85]
  const horse = portrait ? u > 0.56 && v > 0.44 : v > 0.48 || (v > 0.31 && u > 0.7)
  if (brass) return gold(value)
  if (!horse) return steel(value)
  const coat = hide(value * 0.94)
  if (id === 'CAVALIER') return mix(steel(value), coat, 0.69)
  const barding = u > 0.69 && v < 0.79
  return barding ? ivory(value) : mix(steel(value * 0.89), coat, 0.55)
}

function fabric({ id, u, v, portrait, r, g, b, warm, brass }, value) {
  if (id === 'MONK') return warm ? leather(value) : linen(value)
  if (id === 'ZEALOT' && brass)
    return mix(blue(value * 0.5), gold(value * 0.92), value > 148 ? 0.88 : 0.26)
  if (warm) {
    const skin = r > g + 10 && g > b + 10 && g > 98
    return id === 'ZEALOT' || id === 'CRUSADER' || (brass && !skin) ? gold(value) : flesh(value)
  }
  return tunic(id, u, v, portrait, value)
}

function tunic(id, u, v, portrait, value) {
  const torso = portrait ? v > 0.51 : v > 0.22 && v < 0.74
  if ((id === 'PIKEMAN' || id === 'SWORDSMAN') && torso && value > 95) {
    const tabard = clamp((u - 0.11) * 9) * clamp((0.77 - u) * 10)
    return mix(steel(value), blue(value * 0.85), tabard)
  }
  if ((id === 'ARCHER' || id === 'MARKSMAN') && torso && value > 140) return linen(value)
  return steel(value)
}

function pigment(sample, value) {
  const { id, r, g, b } = sample
  if (id === 'GRIFFIN' || id === 'ROYAL_GRIFFIN') return feathers(sample, value)
  const rider = id === 'CAVALIER' || id === 'CHAMPION'
  const angel = id === 'ANGEL' || id === 'ARCHANGEL'
  if (b > r + 26 && b > g + 18) return blueCloth(sample, value, rider, angel)
  if (rider) return cavalry(sample, value)
  if (angel) return celestial(sample, value)
  return fabric(sample, value)
}

function blueCloth({ id, b, r }, value, rider, angel) {
  const cloth = blue((value * 0.56 + b * 0.48) * (id === 'ZEALOT' ? 0.67 : 1))
  if (rider && b - r < 80) return steel(value)
  return angel ? mix(steel(value), cloth, b - r > 86 ? 0.72 : 0.12) : cloth
}

function celestial({ id, u, v, warm }, value) {
  const armour = id === 'ARCHANGEL' && !(v < 0.23 && u > 0.36 && u < 0.66)
  if (warm) return armour ? gold(value * 0.86) : flesh(value)
  return linen(value * 0.98)
}

// Soften internal ink lines but preserve bright points on mail and blades.
// Never mix with transparent neighbours or alter the alpha mask.
export function shadeCastle(id, pixels, width, pose) {
  const src = Buffer.from(pixels)
  const occupied = []
  for (let i = 0; i < src.length / 4; i++) if (src[4 * i + 3]) occupied.push(i)
  const start = Math.floor(occupied[0] / width),
    end = Math.floor(occupied.at(-1) / width)
  const xs = occupied.map((i) => i % width),
    left = Math.min(...xs),
    right = Math.max(...xs)
  const light = (i) => src[i] * 0.29 + src[i + 1] * 0.57 + src[i + 2] * 0.14
  for (const n of occupied) {
    const i = n * 4,
      x = n % width,
      y = Math.floor(n / width)
    const u = (x - left) / Math.max(1, right - left),
      v = (y - start) / Math.max(1, end - start)
    const r = src[i],
      g = src[i + 1],
      b = src[i + 2]
    const l = light(i)
    const neighbours = [i - width * 4, i + width * 4]
    if (x > 0) neighbours.push(i - 4)
    if (x < width - 1) neighbours.push(i + 4)
    const visible = neighbours.filter((k) => src[k + 3])
    const avg = visible.reduce((sum, k) => sum + light(k), l) / (1 + visible.length)
    const gleam = l > 238 && avg > 85 && avg < 204
    const value = l + (avg - l) * (gleam ? 0.24 : 0.48)
    const warm = r > b + 26 && r > g + 9
    const colour = pigment(
      { id, u, v, pose, portrait: pose === 'portrait', r, g, b, warm, brass: warm && g - b > 39 },
      value
    )
    const lightFromRight = 1 + 0.115 * (u - 0.5) - 0.08 * (v - 0.5)
    for (let p = 0; p < 3; p++)
      pixels[i + p] = Math.min(255, Math.round(colour[p] * lightFromRight))
  }
}
