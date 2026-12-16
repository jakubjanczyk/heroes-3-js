import {
  down,
  fallen,
  folded,
  glide,
  palette,
  portrait,
  recoil,
  standing,
  strike,
  up
} from './griffin-art.js'
import { griffinVariants } from './griffin-variant.js'
import { pixelStrip } from './pixel-strip.js'

export const sheets = {
  portrait: [portrait],
  standing: [standing],
  folded: [folded],
  battle: [standing, up, glide, down, strike, recoil, fallen]
}

export function griffinSheet(document, kind) {
  const variant = griffinVariants.get(document)
  if (variant) return variant.art[kind]
  const frames = sheets[kind].map(({ top, rows }) => '\n'.repeat(top) + rows)
  return pixelStrip(palette, 64, ...frames)
}
