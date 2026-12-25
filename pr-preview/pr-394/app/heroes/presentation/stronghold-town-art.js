import { archedOpening, OUTLINE, polygon, rect, smoke } from './town-art-shapes.js'

const CLIFF = '#9a5a36'
const CLIFF_SHADE = '#6e3c22'
const DARK_CLIFF = '#4a2818'
const OPENING = '#2a1a12'
const SAND = '#c89a5a'
const DUST = '#a87a44'
const LOG = '#7a5230'
const LOG_SHADE = '#553820'
const HIDE = '#c8a070'
const HIDE_SHADE = '#a07848'
const STONE = '#8a8072'
const STONE_SHADE = '#5e564c'
const BONE = '#e0d6bc'
const FIRE = '#f08a2a'
const BANNER = '#b02a20'
const STRAW = '#d8b860'

function ellipse(cx, cy, rx, ry, fill, extra = '') {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`
}

function stakes(x, y, width, height) {
  return Array.from({ length: Math.floor(width / 7) }, (_, index) => {
    const left = x + index * 7
    return polygon(
      `${left},${y} ${left},${y - height} ${left + 3},${y - height - 6} ${left + 6},${y - height} ${left + 6},${y}`,
      LOG,
      OUTLINE
    )
  }).join('')
}

function hideHut(x, y, size) {
  return [
    polygon(`${x},${y} ${x + size},${y - size * 1.1} ${x + size * 2},${y}`, HIDE, OUTLINE),
    polygon(
      `${x + size},${y - size * 1.1} ${x + size * 2},${y} ${x + size * 1.3},${y}`,
      HIDE_SHADE
    ),
    archedOpening(x + size * 0.75, y - size * 0.5, size * 0.5, size * 0.5, OPENING)
  ].join('')
}

function tent(width, height, banners) {
  return [
    polygon(`0,${height} ${width / 2},0 ${width},${height}`, HIDE, OUTLINE),
    polygon(`${width / 2},0 ${width},${height} ${width * 0.62},${height}`, HIDE_SHADE),
    archedOpening(width / 2 - 10, height - 26, 20, 26, OPENING),
    ...Array.from({ length: banners }, (_, index) => {
      const x = width * 0.2 + index * width * 0.3
      return [
        rect(x, -20 + index * 6, 2, 34, LOG),
        polygon(
          `${x + 2},${-20 + index * 6} ${x + 16},${-14 + index * 6} ${x + 2},${-8 + index * 6}`,
          BANNER
        )
      ].join('')
    })
  ].join('')
}

function hall(width, height) {
  return [
    rect(0, 100 - height * 0.4, width, height * 0.4, LOG, OUTLINE),
    polygon(
      `-6,${100 - height * 0.4} ${width / 2},${100 - height} ${width + 6},${100 - height * 0.4}`,
      HIDE,
      OUTLINE
    ),
    archedOpening(width / 2 - 12, 74, 24, 26, OPENING),
    rect(width * 0.2, 100 - height - 14, 3, 20, LOG),
    polygon(
      `${width * 0.2 + 3},${100 - height - 14} ${width * 0.2 + 18},${100 - height - 8} ${width * 0.2 + 3},${100 - height - 2}`,
      BANNER
    )
  ].join('')
}

function fortress(level) {
  const parts = [
    rect(10, 60, 150, 70, STONE, OUTLINE),
    rect(110, 60, 50, 70, STONE_SHADE),
    archedOpening(66, 90, 34, 40, OPENING),
    stakes(0, 130, 40, 30),
    stakes(130, 130, 40, 30)
  ]
  if (level >= 2) {
    parts.push(
      rect(20, 20, 30, 60, STONE, OUTLINE),
      rect(120, 20, 30, 60, STONE, OUTLINE),
      polygon('16,20 35,0 54,20', LOG_SHADE, OUTLINE),
      polygon('116,20 135,0 154,20', LOG_SHADE, OUTLINE)
    )
  }
  if (level >= 3) {
    parts.push(
      rect(70, 0, 30, 70, STONE, OUTLINE),
      polygon('64,0 85,-24 106,0', LOG_SHADE, OUTLINE),
      smoke(84, -26)
    )
  }
  return parts.join('')
}

function mageGuild(level) {
  const height = 60 + level * 30
  const top = 210 - height
  return [
    polygon(`0,210 8,${top} 50,${top} 58,210`, STONE, OUTLINE),
    polygon(`36,${top} 50,${top} 58,210 42,210`, STONE_SHADE),
    ...Array.from({ length: level }, (_, index) => rect(4, top + 24 + index * 30, 50, 3, LOG)),
    ...Array.from({ length: level }, (_, index) =>
      archedOpening(22, top + 6 + index * 30, 10, 14, FIRE)
    ),
    polygon(`2,${top} 29,${top - 26} 56,${top}`, HIDE_SHADE, OUTLINE)
  ].join('')
}

function goblinBarracks(upgraded) {
  const huts = upgraded
    ? [
        [0, 70, 14],
        [30, 74, 16],
        [64, 70, 14],
        [16, 46, 12],
        [52, 44, 12]
      ]
    : [
        [0, 50, 14],
        [32, 54, 16],
        [66, 50, 12]
      ]
  return huts.map(([x, y, size]) => hideHut(x, y, size)).join('')
}

function messHall() {
  return [
    rect(10, 30, 70, 22, LOG, OUTLINE),
    polygon('4,30 45,14 86,30', STRAW, OUTLINE),
    smoke(60, 10)
  ].join('')
}

function wolfPen(upgraded) {
  const width = upgraded ? 110 : 90
  const wolves = upgraded ? [20, 50, 80] : [24, 56]
  return [
    ellipse(width / 2, 60, width / 2, 12, DUST),
    stakes(0, 64, width, upgraded ? 40 : 22),
    ...wolves.map((x) =>
      polygon(
        `${x},56 ${x + 4},48 ${x + 16},48 ${x + 20},42 ${x + 22},50 ${x + 16},56`,
        '#6a6460',
        OUTLINE
      )
    )
  ].join('')
}

function orcTower(upgraded) {
  const height = upgraded ? 130 : 56
  return [
    polygon(`0,${height} 10,0 50,0 60,${height}`, LOG, OUTLINE),
    polygon(`36,0 50,0 60,${height} 44,${height}`, LOG_SHADE),
    rect(-4, 0, 68, 8, LOG_SHADE, OUTLINE),
    stakes(-4, 0, 68, 10),
    archedOpening(22, height - 22, 16, 22, OPENING)
  ].join('')
}

function ogreFort(upgraded) {
  const top = upgraded ? 0 : 60
  return [
    polygon(`0,110 6,${top + 20} 110,${top + 14} 120,110`, STONE, OUTLINE),
    polygon(`80,${top + 16} 110,${top + 14} 120,110 86,110`, STONE_SHADE),
    stakes(4, top + 22, 106, 12),
    archedOpening(44, 76, 30, 34, OPENING)
  ].join('')
}

function cliffNest(upgraded) {
  const nest = upgraded ? 50 : 38
  return [
    polygon('0,190 20,80 40,40 70,50 90,120 100,190', CLIFF, OUTLINE),
    polygon('70,50 90,120 100,190 70,190', CLIFF_SHADE),
    ellipse(50, 40, nest, 14, LOG, OUTLINE),
    ellipse(50, 34, nest * 0.7, 6, LOG_SHADE)
  ].join('')
}

function cyclopsCave(upgraded) {
  const top = upgraded ? 0 : 60
  return [
    polygon(`0,130 20,${top + 10} 80,${top} 140,${top + 20} 160,130`, CLIFF, OUTLINE),
    `<path d="M44 130V${top + 74}a32 30 0 0 1 64 0V130z" fill="${OPENING}"/>`,
    ellipse(76, top + 50, 8, 5, '#f0e070')
  ].join('')
}

function behemothLair(upgraded) {
  return [
    polygon('0,0 196,0 196,150 120,130 60,160 0,120', upgraded ? DARK_CLIFF : CLIFF_SHADE, OUTLINE),
    `<path d="M60 150V96a40 34 0 0 1 80 0V150z" fill="${OPENING}"/>`,
    ...[50, 90, 150].map((x) => ellipse(x, 150, 10, 3, BONE)),
    upgraded ? polygon('80,96 90,70 100,96', BONE) + polygon('110,96 120,70 130,96', BONE) : ''
  ].join('')
}

function hallOfValhalla() {
  return [
    polygon('0,100 20,40 160,40 180,100', CLIFF, OUTLINE),
    rect(40, 10, 100, 34, LOG, OUTLINE),
    polygon('34,10 90,-14 146,10', STONE_SHADE, OUTLINE),
    `<path d="M34 10c-14-8-18-22-10-32" fill="none" stroke="${BONE}" stroke-width="4"/>`,
    `<path d="M146 10c14-8 18-22 10-32" fill="none" stroke="${BONE}" stroke-width="4"/>`,
    archedOpening(80, 20, 20, 24, FIRE)
  ].join('')
}

function tavern() {
  return [
    rect(0, 20, 80, 36, LOG, OUTLINE),
    polygon('-4,20 40,0 84,20', STRAW, OUTLINE),
    archedOpening(34, 30, 14, 26, FIRE)
  ].join('')
}

function marketplace() {
  return [
    ...[0, 40, 80].map((x) =>
      [
        rect(x + 2, 10, 3, 30, LOG),
        rect(x + 31, 10, 3, 30, LOG),
        polygon(`${x - 2},12 ${x + 18},0 ${x + 38},12`, HIDE, OUTLINE)
      ].join('')
    ),
    ...[10, 50, 90].map((x) => ellipse(x + 8, 36, 8, 4, STRAW))
  ].join('')
}

function resourceSilo() {
  return [
    ...[0, 12, 24].map((y, index) => rect(index * 6, 40 - y, 50 - index * 12, 10, LOG, OUTLINE)),
    polygon('50,50 66,30 82,50', STONE, OUTLINE)
  ].join('')
}

function blacksmith() {
  return [
    rect(0, 20, 60, 36, STONE, OUTLINE),
    polygon('-4,20 30,4 64,20', LOG_SHADE, OUTLINE),
    archedOpening(10, 30, 22, 26, FIRE),
    smoke(44, 0)
  ].join('')
}

function ballistaYard() {
  return [
    rect(0, 40, 50, 14, LOG, OUTLINE),
    rect(8, 26, 34, 6, LOG_SHADE, OUTLINE),
    `<path d="M4 18q21 18 42 0" fill="none" stroke="${LOG_SHADE}" stroke-width="3"/>`,
    rect(24, 26, 3, 14, LOG)
  ].join('')
}

function escapeTunnel() {
  return [
    ellipse(30, 40, 30, 10, DUST),
    `<path d="M10 40V20a20 16 0 0 1 40 0V40z" fill="${OPENING}"/>`,
    rect(8, 14, 4, 26, LOG),
    rect(48, 14, 4, 26, LOG),
    rect(6, 10, 48, 5, LOG_SHADE)
  ].join('')
}

const BUILDING_ART = {
  VILLAGE_HALL: () => tent(90, 70, 1),
  TOWN_HALL: () => tent(110, 104, 2),
  CITY_HALL: () => hall(130, 128),
  CAPITOL: () => hall(160, 180),
  FORT: () => fortress(1),
  CITADEL: () => fortress(2),
  CASTLE: () => fortress(3),
  TAVERN: tavern,
  MARKETPLACE: marketplace,
  RESOURCE_SILO: resourceSilo,
  BLACKSMITH: blacksmith,
  BALLISTA_YARD: ballistaYard,
  FREELANCERS_GUILD: () => tent(70, 50, 2),
  ESCAPE_TUNNEL: escapeTunnel,
  MAGE_GUILD_1: () => mageGuild(1),
  MAGE_GUILD_2: () => mageGuild(2),
  MAGE_GUILD_3: () => mageGuild(3),
  HALL_OF_VALHALLA: hallOfValhalla,
  GOBLIN_BARRACKS: () => goblinBarracks(false),
  UPG_GOBLIN_BARRACKS: () => goblinBarracks(true),
  MESS_HALL: messHall,
  WOLF_PEN: () => wolfPen(false),
  UPG_WOLF_PEN: () => wolfPen(true),
  ORC_TOWER: () => orcTower(false),
  UPG_ORC_TOWER: () => orcTower(true),
  OGRE_FORT: () => ogreFort(false),
  UPG_OGRE_FORT: () => ogreFort(true),
  CLIFF_NEST: () => cliffNest(false),
  UPG_CLIFF_NEST: () => cliffNest(true),
  CYCLOPS_CAVE: () => cyclopsCave(false),
  UPG_CYCLOPS_CAVE: () => cyclopsCave(true),
  BEHEMOTH_LAIR: () => behemothLair(false),
  UPG_BEHEMOTH_LAIR: () => behemothLair(true)
}

const BOULDERS = [
  [60, 340, 26],
  [300, 360, 18],
  [560, 350, 22],
  [740, 330, 30]
]

// A rocky canyon under a hazy sky; it reaches past the 800x374 picture, as the Castle's does.
function backdrop() {
  return [
    `<defs><linearGradient id="stronghold-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0a860"/><stop offset="1" stop-color="#f4d898"/></linearGradient></defs>`,
    rect(-800, -600, 2400, 1600, 'url(#stronghold-sky)'),
    polygon(
      '-800,200 -800,40 0,60 120,0 220,90 330,60 420,120 520,70 600,0 800,30 1600,40 1600,200',
      CLIFF_SHADE
    ),
    polygon('-800,240 -800,150 100,170 240,130 400,180 560,140 700,160 1600,140 1600,240', CLIFF),
    polygon('-800,1000 -800,260 200,250 500,270 1600,250 1600,1000', SAND),
    ellipse(400, 330, 420, 30, DUST, 'opacity="0.6"'),
    ...BOULDERS.map(([x, y, size]) => ellipse(x, y, size, size * 0.6, CLIFF_SHADE, OUTLINE))
  ].join('')
}

function guildWindow() {
  return [
    rect(0, 0, 138, 198, '#f0c880'),
    polygon('0,120 0,50 30,30 60,70 100,20 138,40 138,120', CLIFF_SHADE),
    polygon('0,150 0,110 50,100 100,120 138,104 138,150', CLIFF),
    rect(0, 150, 138, 48, SAND),
    hideHut(20, 180, 14),
    hideHut(84, 186, 12)
  ].join('')
}

export const STRONGHOLD_TOWN_ART = {
  backdropName: "Stronghold's rocky canyon",
  backdrop,
  buildings: BUILDING_ART,
  guildWindow: { name: "View of Stronghold's canyon", art: guildWindow }
}
