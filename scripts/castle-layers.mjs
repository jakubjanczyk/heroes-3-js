import { execFileSync } from 'node:child_process'
import { join } from 'node:path'

// Trace in town coordinates, including the rock and vegetation around foundations.
// The same contours define the mask and the pointer target.
const outlines = {
  GRIFFIN_TOWER:
    '0,127 25,125 29,153 99,165 83,145 114,112 117,36 148,34 149,51 173,56 172,41 200,39 198,117 211,130 226,149 236,153 237,176 202,169 160,174 114,176 98,183 53,177 0,169',
  BARRACKS:
    '228,150 235,150 234,132 257,131 253,96 273,87 300,93 298,131 307,135 308,115 342,118 341,154 354,161 355,200 337,195 300,195 258,185 230,176',
  GUARDHOUSE:
    '351,158 359,159 358,139 397,141 395,114 429,105 449,114 446,165 458,171 458,215 405,210 369,201 350,199',
  ARCHERS_TOWER:
    '453,168 456,153 481,148 486,154 506,149 504,134 538,126 540,137 561,140 563,234 539,230 502,223 477,223 453,212',
  PORTAL_OF_GLORY:
    '485,28 537,23 556,23 566,1 589,2 594,25 637,31 646,55 629,65 590,57 565,55 517,64 498,65',
  CASTLE:
    '714,239 722,213 721,130 753,129 748,60 775,57 775,124 785,125 784,104 815,98 815,88 849,79 863,90 860,49 890,50 886,109 912,111 914,134 935,138 936,229 904,218 869,212 853,215 817,224 793,232 751,226 729,239',
  LIGHTHOUSE:
    '669,250 674,242 685,239 685,194 692,185 700,196 700,239 707,241 718,252 711,257 683,257',
  SHIPYARD: '611,257 634,219 645,217 661,258 654,268 626,268',
  MAGE_GUILD_1:
    '937,87 943,75 960,60 961,32 966,30 967,58 992,81 988,92 989,263 947,267 942,242 936,229 942,226 941,200 936,192 936,181 942,179 942,161 936,151 936,141 942,139 942,124 935,113 935,102 942,101',
  TRAINING_GROUNDS:
    '242,290 270,275 271,189 295,200 303,255 275,237 275,273 300,261 315,243 331,264 331,207 354,220 360,267 335,248 335,266 372,285 383,276 384,209 407,223 410,278 387,261 387,275 409,291 434,290 434,220 452,230 458,274 438,259 438,287 464,273 478,284 479,231 497,239 500,281 482,265 482,286 516,298 516,237 532,246 537,283 520,276 520,303 543,300 544,317 434,345 380,361 277,371 248,361 247,320 242,317',
  MONASTERY:
    '738,306 751,295 789,292 789,282 817,266 817,261 813,261 813,258 817,258 817,254 820,254 820,258 824,258 824,261 820,261 820,266 849,280 847,292 882,294 888,306 882,307 882,339 841,345 799,343 748,350 745,339 745,309'
}

// The lower street is lit by the smithy and market stalls.
const street = {
  TAVERN:
    '-48,332 -12,276 8,274 8,260 19,260 19,246 28,244 32,262 37,262 38,283 71,298 114,341 105,343 104,380 113,397 116,442 52,455 0,465 -40,455 -40,336',
  TOWN_HALL:
    '29,258 31,235 43,236 43,248 69,243 87,206 96,229 116,223 116,204 137,203 137,221 151,181 163,218 174,215 189,180 201,212 226,205 254,277 242,282 244,303 277,322 278,374 245,391 193,413 118,434 43,415 43,289 38,283 38,264',
  STABLES:
    '481,359 508,335 529,333 540,318 560,322 558,306 565,306 565,295 569,295 569,306 574,306 574,323 611,329 632,351 624,356 624,391 565,400 528,405 488,396 488,363',
  BLACKSMITH:
    '347,441 351,416 368,414 369,391 362,391 396,358 417,357 422,343 438,344 439,351 474,339 476,328 485,344 506,378 532,390 531,403 522,404 526,434 498,444 445,449 386,444',
  RESOURCE_SILO:
    '624,413 640,393 638,345 650,334 665,319 684,333 690,347 686,354 686,403 690,413 675,419 638,419',
  MARKETPLACE:
    '655,384 680,378 727,351 753,378 797,383 829,374 857,378 874,388 927,390 925,400 923,430 869,451 814,445 748,430 696,424 658,415'
}

// Keep the clouds and distant mountains above the new waterfront. The rise
// below the upper wall covers its foundations even before the field is built.
const valleyEdge =
  '0,144 86,129 118,108 191,108 232,140 285,155 321,167 398,186 473,202 540,211 568,222 598,242 641,243 677,243 725,234 787,211 837,190 904,190 955,210 1000,201 1000,468 0,468'
const westLane =
  '316,342 398,340 460,316 534,296 588,290 651,283 662,284 654,314 663,321 666,346 645,364 625,376 556,402 529,424 476,430 435,433 381,430 341,396'

function read(directory, name, size) {
  return execFileSync(
    'magick',
    [join(directory, `${name}.png`), '-resize', `${size}!`, '-depth', '8', 'rgba:-'],
    { maxBuffer: 8 * 1024 * 1024 }
  )
}

function drawing(id, width, height) {
  const w = Math.ceil(width / 8) * 8
  const h = Math.ceil(height / 8) * 8
  return { id, width, height, w, h, pixels: Buffer.alloc(w * h * 4) }
}

// The street drawing hides some walls behind other buildings and extends
// beyond the left edge. Continue the exposed bays, masonry and eaves inside
// each full outline. Only the town's stacking order should hide these parts.
const extendFacade = {
  TOWN_HALL(x, y) {
    if (x >= 119 || y < 283 + (x - 43) * 0.15) return
    const bay = ((118 - x) % 38) * 1.1
    const level = y + (118 - x) * 0.23
    if (level < 330) return [130 + bay, 287 + (level - 295) * 1.1]
    return [131 + bay, level - 4 - bay * 0.18]
  },
  TAVERN(x, y) {
    if (x >= 0) return
    if (y < 338 || x >= -8) return [-x, y + x * 0.05]
    return [53 - x * 1.2, y - 10]
  },
  VILLAGE_HALL(x, y) {
    if (x < 0) return [-x * 0.68, y + 6]
  },
  STABLES(x, y) {
    if (x < 530 && y >= 359 + (x - 481) * 0.08) return [567 + (529 - x), y - 5]
  },
  RESOURCE_SILO(x, y) {
    if (x >= 656 && y >= 377 - (x - 656) * 0.48) return [655 - ((x - 656) % 15), y]
  },
  TRAINING_GROUNDS(x, y) {
    if (x < 278 && y >= 314) return [279 + (277 - x), y + (277 - x) * 0.12]
  },
  MONASTERY(x, y) {
    if (x >= 851) return [782 - (x - 851), y + (x - 851) * 0.15]
  }
}

function fillSpan(art, offset, source, row, start, end) {
  const sample = extendFacade[art.id]
  if (!sample) {
    source.copy(art.pixels, offset, 4 * (row * 1000 + start), 4 * (row * 1000 + end))
    return
  }
  for (let x = start; x < end; x++) {
    const [sx, sy] = sample(x, row) ?? [x, row]
    const src = 4 * (Math.round(sy) * 1000 + Math.round(sx))
    art.pixels.writeUInt32LE(source.readUInt32LE(src), offset + 4 * (x - start))
  }
}

// Fill each horizontal interval between pairs of edge crossings.
function trace(id, source, polygon, dest) {
  const points = polygon.split(' ').map((pair) => pair.split(',').map(Number))
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1])
  const x = dest ? 0 : Math.min(...xs),
    y = dest ? 0 : Math.min(...ys)
  const art = dest ?? drawing(id, Math.max(...xs) - x, Math.max(...ys) - y)
  if (!dest) art.outline = points.map(([u, v]) => [u - x, v - y])
  for (let row = Math.min(...ys); row < Math.max(...ys); row++) {
    const cuts = []
    for (let i = 0; i < points.length; i++) {
      const [a, b] = points[i],
        [c, d] = points[(i + 1) % points.length]
      if (b > row !== d > row) cuts.push(Math.round(a + ((row - b) * (c - a)) / (d - b)))
    }
    cuts.sort((a, b) => a - b)
    for (let i = 0; i < cuts.length; i += 2) {
      const offset = 4 * ((row - y) * art.w + cuts[i] - x)
      fillSpan(art, offset, source, row, cuts[i], cuts[i + 1])
    }
  }
  if (!dest) finishLayer(art, y)
  return art
}

// Remove daylight between spires so the live sky can show through. Limit the
// colour key to upper edges to protect blue shields and pennants.
const skyBottom = { GUARDHOUSE: 125, ARCHERS_TOWER: 151, BARRACKS: 115, CASTLE: 114 }

function daylight(id, y, pixels, i) {
  const blue = pixels[i + 2] - pixels[i]
  if (id === 'SHIPYARD') return blue > 16
  return y <= (skyBottom[id] ?? 197) && blue > 17 && pixels[i + 1] > 70
}

function lightStoneAndCloth(pixels, i, cloth) {
  const r = pixels[i],
    g = pixels[i + 1],
    b = pixels[i + 2]
  if (b - r > 8 && g < 102) {
    pixels[i] = Math.min(255, r + 5)
    pixels[i + 1] = Math.min(255, g + 6)
    pixels[i + 2] = Math.min(255, b + (b - r) * 1.5)
  } else if (!cloth && Math.abs(b - r) < 36) {
    const lift = Math.round(Math.min(1, g / 128) * 24)
    pixels[i] = Math.min(255, r + lift)
    pixels[i + 1] = Math.min(255, g + lift)
    pixels[i + 2] = Math.min(255, b + lift + 4)
  }
}

function finishLayer({ id, w, width, height, pixels }, y) {
  const cloth = id === 'TRAINING_GROUNDS'
  if (y > 170 && id !== 'SHIPYARD' && !cloth) return
  for (let v = 0; v < height; v++) {
    for (let u = 0; u < width; u++) {
      const i = (v * w + u) * 4
      if (!cloth && daylight(id, y + v, pixels, i)) pixels[i + 3] = 0
      else if (pixels[i + 3]) lightStoneAndCloth(pixels, i, cloth)
    }
  }
}

// Alternate fortifications and the Brotherhood monument have their own cutouts.
function cutout(directory, id, name, crop, width, height) {
  const art = drawing(id, width, height)
  const data = execFileSync('magick', [
    join(directory, `${name}.png`),
    '-crop',
    crop,
    '+repage',
    '-resize',
    `${width}x${height}!`,
    '-channel',
    'A',
    '-threshold',
    '66%',
    '+channel',
    '-background',
    'none',
    '-extent',
    `${art.w}x${art.h}`,
    '-depth',
    '8',
    'rgba:-'
  ])
  art.pixels.set(data)
  return art
}

export function castleLayers(directory) {
  const complete = read(directory, 'complete', '1000x468')
  const quarter = read(directory, 'quarter', '1000x468')
  const town = read(directory, 'town', '1000x468')
  const land = drawing('LAND', 1000, 468)
  const empty = read(directory, 'empty', '1000x468')
  const valley = read(directory, 'valley', '1000x468')
  land.pixels.set(empty)
  trace(null, valley, valleyEdge, land)
  trace(null, empty, westLane, land)
  const card = drawing('CARD', 192, 90)
  card.pixels.set(read(directory, 'empty', '192x90'))
  const pieces = [
    ...Object.entries(outlines).map(([id, path]) => trace(id, complete, path)),
    ...Object.entries(street).map(([id, path]) => trace(id, quarter, path))
  ]
  pieces.push(
    trace(
      'VILLAGE_HALL',
      town,
      '-36,357 -1,289 25,288 25,273 46,274 46,286 87,286 114,315 162,314 209,356 205,418 88,448 33,454 -30,441 -30,360'
    )
  )
  return [
    land,
    card,
    ...pieces,
    cutout(directory, 'GRIFFIN_BASTION', 'extras', '403x620+83+634', 40, 61),
    cutout(directory, 'FORT', 'stone', '362x225+868+168', 125, 81),
    cutout(directory, 'CITADEL', 'stone', '404x315+429+82', 145, 112),
    cutout(directory, 'BROTHERHOOD_OF_THE_SWORD', 'extras', '311x603+786+0', 50, 97)
  ]
}
