import { archedOpening, OUTLINE, polygon, rect } from './town-art-shapes.js'

const STONE = '#6e6c70'
const STONE_SHADE = '#4a484e'
const DARK_STONE = '#2e2c32'
const PALE_STONE = '#a8a49c'
const BONE = '#d8d0b8'
const ROOF = '#3a3640'
const RED_ROOF = '#6a2a26'
const GLOW = '#e89a3a'
const RED_GLOW = '#e0302a'
const GRAVE = '#8a8a8c'
const EARTH = '#2a2622'

function ellipse(cx, cy, rx, ry, fill, extra = '') {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`
}

function spire(x, y, width, height, fill = ROOF) {
  return polygon(
    `${x},${y + height} ${x + width / 2},${y} ${x + width},${y + height}`,
    fill,
    OUTLINE
  )
}

function tower(x, y, width, height, spireHeight = width * 1.4) {
  return [
    rect(x, y, width, height, STONE, OUTLINE),
    rect(x + width * 0.65, y, width * 0.35, height, STONE_SHADE),
    archedOpening(x + width / 2 - 3, y + 10, 6, 12),
    spire(x - 2, y - spireHeight, width + 4, spireHeight)
  ].join('')
}

function windows(x, y, count, gap, fill = GLOW) {
  return Array.from({ length: count }, (_, index) =>
    archedOpening(x + index * gap, y, 6, 12, fill)
  ).join('')
}

function tombstone(x, y, size = 1) {
  return `<path d="M${x} ${y}v-${8 * size}a${3 * size} ${3 * size} 0 0 1 ${6 * size} 0v${8 * size}z" fill="${GRAVE}" ${OUTLINE}/>`
}

function cross(x, y, size = 1) {
  return `<path d="M${x - size} ${y}v-${12 * size}h-${3 * size}v-${2 * size}h${3 * size}v-${3 * size}h${2 * size}v${3 * size}h${3 * size}v${2 * size}h-${3 * size}v${12 * size}z" fill="${GRAVE}"/>`
}

function graves(spots) {
  return spots
    .map(([x, y, size], index) => (index % 3 === 2 ? cross(x, y, size) : tombstone(x, y, size)))
    .join('')
}

function skull(cx, cy, radius) {
  return [
    ellipse(cx, cy, radius, radius * 0.9, BONE, OUTLINE),
    rect(cx - radius * 0.5, cy + radius * 0.6, radius, radius * 0.5, BONE),
    ellipse(cx - radius * 0.38, cy, radius * 0.24, radius * 0.28, DARK_STONE),
    ellipse(cx + radius * 0.38, cy, radius * 0.24, radius * 0.28, DARK_STONE)
  ].join('')
}

function keep(level) {
  const parts = [
    rect(0, 70, 110, 60, STONE, OUTLINE),
    archedOpening(44, 96, 20, 34),
    tower(4, 40, 22, 90),
    tower(84, 40, 22, 90)
  ]
  if (level >= 2) parts.push(tower(40, 20, 28, 60, 30))
  if (level >= 3) {
    parts.push(rect(110, 30, 80, 100, STONE, OUTLINE), windows(120, 50, 4, 16))
    parts.push(tower(130, -10, 34, 50, 40), tower(176, 10, 24, 120))
  }
  return parts.join('')
}

function hallOfDarkness(upgraded) {
  const height = upgraded ? 170 : 150
  return [
    rect(6, 200 - height, 80, height, DARK_STONE, OUTLINE),
    archedOpening(26, 220 - height, 40, 70, '#3c3a52'),
    tower(0, 210 - height, 18, height - 10),
    tower(74, 210 - height, 18, height - 10),
    upgraded ? spire(30, 160 - height, 32, 60) : ''
  ].join('')
}

function tombOfSouls(upgraded) {
  const height = upgraded ? 190 : 170
  return [
    rect(0, 190 - height, 60, height, STONE, OUTLINE),
    rect(40, 190 - height, 20, height, STONE_SHADE),
    archedOpening(10, 210 - height, 16, 50, '#5a5a6a'),
    archedOpening(32, 210 - height, 16, 50, '#5a5a6a'),
    polygon(
      `0,${190 - height} 20,${176 - height} 40,${186 - height} 60,${172 - height} 60,${190 - height}`,
      STONE_SHADE
    )
  ].join('')
}

function cursedTemple(upgraded) {
  const width = upgraded ? 150 : 130
  const columns = Array.from({ length: 6 }, (_, index) =>
    rect(12 + index * ((width - 30) / 5), 28, 6, 40, PALE_STONE, OUTLINE)
  )
  return [
    polygon(`0,28 ${width / 2},4 ${width},28`, STONE_SHADE, OUTLINE),
    rect(4, 26, width - 8, 6, PALE_STONE),
    ...columns,
    rect(0, 68, width, 8, PALE_STONE, OUTLINE),
    skull(-6, 56, 6),
    skull(width + 6, 56, 6)
  ].join('')
}

function unearthedGraves() {
  return [
    ellipse(20, 90, 14, 5, EARTH),
    ellipse(60, 94, 16, 5, EARTH),
    ellipse(110, 92, 14, 5, EARTH),
    graves([
      [6, 86, 1],
      [74, 90, 1],
      [124, 88, 1]
    ])
  ].join('')
}

function mausoleum(upgraded) {
  const steps = upgraded ? 5 : 4
  const parts = Array.from({ length: steps }, (_, index) => {
    const width = 70 - index * 12
    return [
      rect(6 + index * 6, 110 - index * 20, width, 20, STONE, OUTLINE),
      windows(30 + index * 6, 114 - index * 20, 1, 0)
    ].join('')
  })
  return [...parts, skull(41, 110 - steps * 20 - 6, upgraded ? 14 : 11)].join('')
}

function necromancyAmplifier() {
  return [
    rect(30, 20, 26, 60, STONE, OUTLINE),
    rect(36, 26, 14, 48, RED_GLOW, 'opacity="0.85"'),
    `<path d="M28 20a15 15 0 0 1 30 0z" fill="${PALE_STONE}" ${OUTLINE}/>`
  ].join('')
}

function mageGuild(level) {
  const storeys = Array.from({ length: level }, (_, index) => {
    const width = 76 - index * 10
    const y = 120 - (index + 1) * 18
    return [
      rect(36 + index * 5, y, width, 18, STONE, OUTLINE),
      windows(44 + index * 5, y + 4, Math.max(1, 4 - index), 16, '#5a5a6a')
    ].join('')
  })
  const top = 120 - level * 18
  return [
    ...storeys,
    `<path d="M${54 + level * 2} ${top}a${12 - level} ${12 - level} 0 0 1 ${24 - level * 2} 0z" fill="${PALE_STONE}" ${OUTLINE}/>`
  ].join('')
}

function cathedral(width, height, spireHeight) {
  return [
    rect(30, 140 - height, width, height, DARK_STONE, OUTLINE),
    rect(30 + width * 0.7, 140 - height, width * 0.3, height, '#1e1c22'),
    archedOpening(30 + width / 2 - 8, 110, 16, 30, GLOW),
    windows(40, 150 - height, Math.floor(width / 20), 20, '#7a6a8a'),
    tower(30 + width / 2 - 10, 140 - height - spireHeight, 20, spireHeight, spireHeight * 0.8)
  ].join('')
}

function tavern() {
  return [
    rect(50, 10, 64, 32, STONE, OUTLINE),
    polygon('46,12 82,0 118,12', ROOF, OUTLINE),
    windows(58, 20, 3, 18, '#8a6ac8')
  ].join('')
}

function blacksmith() {
  return [
    rect(20, 20, 60, 24, DARK_STONE, OUTLINE),
    rect(28, 10, 44, 16, RED_GLOW, 'opacity="0.9"'),
    rect(18, 6, 6, 38, DARK_STONE),
    rect(76, 6, 6, 38, DARK_STONE)
  ].join('')
}

function marketplace() {
  return [
    archedOpening(30, 4, 22, 28, STONE),
    archedOpening(35, 12, 12, 20),
    rect(60, 14, 30, 18, PALE_STONE, OUTLINE),
    `<path d="M58 14a17 12 0 0 1 34 0z" fill="${STONE}" ${OUTLINE}/>`
  ].join('')
}

function resourceSilo() {
  return [
    rect(60, 6, 12, 44, STONE, OUTLINE),
    rect(80, 10, 12, 40, STONE, OUTLINE),
    polygon('58,6 66,-4 74,6', ROOF)
  ].join('')
}

function skeletonTransformer() {
  return [
    rect(0, 10, 70, 20, DARK_STONE, OUTLINE),
    ellipse(35, 10, 26, 6, STONE, OUTLINE),
    skull(35, 6, 6)
  ].join('')
}

function graveyard(upgraded) {
  const spots = [
    [14, 70, 1],
    [30, 66, 1.2],
    [48, 72, 1],
    [64, 64, 1.1],
    [82, 70, 1],
    [98, 66, 1.2]
  ]
  return [
    rect(6, 72, 110, 4, '#2a282c'),
    graves(upgraded ? [...spots, [22, 56, 0.9], [56, 54, 0.9], [90, 56, 0.9]] : spots),
    rect(40, 40, 30, 14, '#5a4030', OUTLINE)
  ].join('')
}

function estate(upgraded) {
  const width = upgraded ? 130 : 110
  return [
    rect(30, 20, width, 30, PALE_STONE, OUTLINE),
    `<path d="M24 22q${width / 2 + 6} -22 ${width + 12} 0z" fill="${RED_ROOF}" ${OUTLINE}/>`,
    windows(40, 30, Math.floor(width / 24), 24),
    upgraded
      ? `<path d="M60 4q20 -12 40 0z" fill="${RED_ROOF}" ${OUTLINE}/>${rect(64, 4, 32, 18, PALE_STONE, OUTLINE)}`
      : ''
  ].join('')
}

function dragonVault(upgraded) {
  const ribs = Array.from(
    { length: upgraded ? 5 : 4 },
    (_, index) =>
      `<path d="M${30 + index * 18} 40q8 -24 16 0" fill="none" stroke="${BONE}" stroke-width="3"/>`
  )
  return [
    polygon('0,110 20,20 70,0 130,30 140,110', '#5a4a40', OUTLINE),
    rect(40, 40, 70, 50, DARK_STONE, OUTLINE),
    archedOpening(60, 52, 30, 38, '#120e10'),
    ...ribs,
    skull(75, 30, upgraded ? 10 : 8)
  ].join('')
}

function coverOfDarkness() {
  return `<g fill="#2a2830" opacity="0.75">${[
    [140, 70, 24],
    [130, 48, 26],
    [150, 28, 30],
    [180, 16, 34]
  ]
    .map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>`)
    .join('')}</g>`
}

function shipyard() {
  return [
    `<path d="M0 60 L180 20 L180 34 L0 76 Z" fill="#3a3238" ${OUTLINE}/>`,
    Array.from({ length: 6 }, (_, index) =>
      rect(10 + index * 30, 48 - index * 7, 4, 22, '#4a4048')
    ).join('')
  ].join('')
}

const BUILDING_ART = {
  VILLAGE_HALL: () => cathedral(80, 60, 30),
  TOWN_HALL: () => cathedral(90, 80, 40),
  CITY_HALL: () => cathedral(100, 90, 60),
  CAPITOL: () => cathedral(110, 100, 70),
  FORT: () => keep(1),
  CITADEL: () => keep(2),
  CASTLE: () => keep(3),
  TAVERN: tavern,
  BLACKSMITH: blacksmith,
  MARKETPLACE: marketplace,
  RESOURCE_SILO: resourceSilo,
  MAGE_GUILD_1: () => mageGuild(1),
  MAGE_GUILD_2: () => mageGuild(2),
  MAGE_GUILD_3: () => mageGuild(3),
  MAGE_GUILD_4: () => mageGuild(4),
  MAGE_GUILD_5: () => mageGuild(5),
  SHIPYARD: shipyard,
  COVER_OF_DARKNESS: coverOfDarkness,
  NECROMANCY_AMPLIFIER: necromancyAmplifier,
  SKELETON_TRANSFORMER: skeletonTransformer,
  UNEARTHED_GRAVES: unearthedGraves,
  CURSED_TEMPLE: () => cursedTemple(false),
  UPG_CURSED_TEMPLE: () => cursedTemple(true),
  GRAVEYARD: () => graveyard(false),
  UPG_GRAVEYARD: () => graveyard(true),
  TOMB_OF_SOULS: () => tombOfSouls(false),
  UPG_TOMB_OF_SOULS: () => tombOfSouls(true),
  ESTATE: () => estate(false),
  UPG_ESTATE: () => estate(true),
  MAUSOLEUM: () => mausoleum(false),
  UPG_MAUSOLEUM: () => mausoleum(true),
  HALL_OF_DARKNESS: () => hallOfDarkness(false),
  UPG_HALL_OF_DARKNESS: () => hallOfDarkness(true),
  DRAGON_VAULT: () => dragonVault(false),
  UPG_DRAGON_VAULT: () => dragonVault(true)
}

function stoneHouse(x, y, width) {
  return [
    rect(x, y, width, width * 0.6, STONE_SHADE, OUTLINE),
    polygon(
      `${x - 2},${y} ${x + width / 2},${y - width * 0.4} ${x + width + 2},${y}`,
      ROOF,
      OUTLINE
    )
  ].join('')
}

function houseGroup(houses) {
  return houses.map(([x, y, width]) => stoneHouse(x, y, width)).join('')
}

// The village grows with the hall: a group of houses comes with the Town Hall, another with the
// City Hall and a third with the Capitol, each placed on the picture as the buildings are.
const HOUSES = [
  {
    hallsShowingThem: ['TOWN_HALL', 'CITY_HALL', 'CAPITOL'],
    x: 0,
    y: 241,
    art: () =>
      houseGroup([
        [70, 30, 24],
        [100, 36, 20]
      ])
  },
  {
    hallsShowingThem: ['CITY_HALL', 'CAPITOL'],
    x: 321,
    y: 255,
    art: () =>
      houseGroup([
        [4, 20, 22],
        [32, 26, 18]
      ])
  },
  {
    hallsShowingThem: ['CAPITOL'],
    x: 475,
    y: 257,
    art: () =>
      houseGroup([
        [6, 24, 20],
        [32, 20, 24]
      ])
  }
]

const GRAVEYARD_SPOTS = Array.from({ length: 60 }, (_, index) => [
  (index * 137) % 800,
  290 + ((index * 53) % 90),
  1 + ((index * 7) % 5) / 10
])

// A night sky over dark mountains, a crag on the right, and graves across the whole foreground.
// It reaches past the 800x374 picture, as the Castle's does.
function backdrop() {
  return [
    `<defs><linearGradient id="necropolis-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14161e"/><stop offset="1" stop-color="#3a3e4c"/></linearGradient></defs>`,
    rect(-800, -600, 2400, 1000, 'url(#necropolis-sky)'),
    `<g fill="#4a4e5c" opacity="0.6"><ellipse cx="160" cy="30" rx="140" ry="26"/><ellipse cx="520" cy="16" rx="180" ry="22"/></g>`,
    polygon(
      '-800,160 -200,120 80,70 200,110 330,80 460,120 560,96 640,130 1600,150 1600,400 -800,400',
      '#22242c'
    ),
    polygon('600,170 660,60 700,0 760,-20 860,30 1600,60 1600,280 620,260', '#4a4038', OUTLINE),
    polygon('-800,220 100,170 300,150 500,180 700,200 1600,220 1600,1000 -800,1000', '#302c28'),
    polygon('640,330 800,300 1600,300 1600,1000 640,1000', '#1c2028'),
    graves(GRAVEYARD_SPOTS)
  ].join('')
}

function guildWindow() {
  return [
    rect(0, 0, 138, 198, '#1c1e28'),
    polygon('0,100 40,70 80,96 138,60 138,130 0,130', '#22242c'),
    polygon('90,130 112,40 138,30 138,130', '#4a4038'),
    rect(0, 126, 138, 72, '#302c28'),
    graves([
      [14, 160, 1.2],
      [44, 170, 1],
      [74, 156, 1.3],
      [104, 176, 1.1],
      [124, 150, 1]
    ])
  ].join('')
}

export const NECROPOLIS_TOWN_ART = {
  backdropName: "Necropolis's graveyard at night",
  backdrop,
  buildings: BUILDING_ART,
  houses: HOUSES,
  guildWindow: { name: "View of Necropolis's graveyard", art: guildWindow }
}
