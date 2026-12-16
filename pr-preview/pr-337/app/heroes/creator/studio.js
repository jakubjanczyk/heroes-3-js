import { roost, roostPalette } from '../presentation/griffin-roost.js'
import { pixelStrip, stripBackground } from '../presentation/pixel-strip.js'
import { generate } from './generate.js'
import { parseRecipe, ranges } from './recipe.js'

const presets = [
  {
    version: 1,
    prefix: 'Frost',
    coat: '#5487bb',
    wings: '#456adf',
    crest: '#edf5ff',
    pattern: 2,
    health: 36,
    attack: 10,
    defense: 9
  },
  {
    version: 1,
    prefix: 'Ember',
    coat: '#db5123',
    wings: '#a02927',
    crest: '#ffbb55',
    pattern: 3,
    health: 25,
    attack: 13,
    defense: 6
  },
  {
    version: 1,
    prefix: 'Grove',
    coat: '#b98646',
    wings: '#289889',
    crest: '#99d887',
    pattern: 1,
    health: 32,
    attack: 7,
    defense: 12
  }
]
const byId = (id) => document.getElementById(id)
const form = document.querySelector('form')
const scene = document.querySelector('section')
const library = byId('library')
const storageKey = `griffin-studio-v1:${location.pathname}`
const status = byId('status')
const artKeys = ['coat', 'wings', 'crest', 'pattern']
const previewUrls = []
let lastArt
let request = 0
let timer

function read() {
  const data = Object.fromEntries(new FormData(form))
  for (const key of Object.keys(ranges)) data[key] = Number(data[key])
  return parseRecipe(JSON.stringify({ ...data, version: 1 }))
}

const castle = byId('castle')
const requestedStyle = new URLSearchParams(location.search).get('castle')
if ([...castle.options].some((option) => option.value === requestedStyle))
  castle.value = requestedStyle

function withCastle(path) {
  const url = new URL(path, location.href)
  if (castle.value !== 'day') url.searchParams.set('castle', castle.value)
  return url
}

function updateCastle() {
  byId('standard').href = withCastle('../../../').href
  byId('link').hidden = true
}

castle.onchange = updateCastle
updateCastle()

function shareUrl(recipe) {
  const url = withCastle('./')
  url.searchParams.set('griffin', JSON.stringify(recipe))
  return url
}

function load(recipe) {
  for (const [key, value] of Object.entries(recipe)) {
    const input = form.elements.namedItem(key)
    if (input) input.value = value
  }
  refresh()
}

function updateStats() {
  for (const key of ['health', 'attack', 'defense']) {
    byId(`${key}Out`).value = form.elements.namedItem(key).value
  }
}

async function preview(recipe, id, key) {
  try {
    const art = await generate(recipe)
    if (request !== id) return
    for (const url of previewUrls) URL.revokeObjectURL(url)
    previewUrls.length = 0
    for (const name of ['battle', 'portrait', 'body', 'wings'])
      scene.style.setProperty(`--${name}`, stripBackground(document, art[name], previewUrls))
    lastArt = key
    status.textContent = ''
    byId('play').disabled = false
  } catch (error) {
    if (request === id) status.textContent = error.message
  }
}

function refresh() {
  updateStats()
  const recipe = read()
  if (library.value !== JSON.stringify(recipe)) library.selectedIndex = 0
  byId('link').hidden = true
  for (const name of ['save', 'share', 'play']) byId(name).disabled = !recipe
  clearTimeout(timer)
  request++
  if (!recipe) {
    status.textContent = 'Use 1–12 letters. Royal is reserved for the upgrade.'
    return
  }
  byId('title').textContent = `${recipe.prefix} Griffin`
  status.textContent = ''
  const key = artKeys.map((name) => recipe[name]).join()
  if (key === lastArt) return
  byId('play').disabled = true
  status.textContent = 'Preparing previews…'
  timer = setTimeout(() => preview(recipe, request, key), 90)
}

function designs() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey))
    if (Array.isArray(stored)) return stored.map(parseRecipe).filter(Boolean)
  } catch {
    return []
  }
  return []
}

function populate(saved) {
  library.length = 1
  for (const [index, item] of saved.entries()) {
    library.add(new Option(`${saved.length - index}. ${item.prefix} Griffin`, JSON.stringify(item)))
  }
}

function save() {
  const item = read()
  const value = JSON.stringify(item)
  const saved = designs().filter((other) => JSON.stringify(other) !== value)
  const records = [item, ...saved]
  try {
    localStorage.setItem(storageKey, JSON.stringify(records.map((other) => JSON.stringify(other))))
    populate(records)
    library.selectedIndex = 1
    status.textContent = 'Saved in this browser.'
  } catch {
    status.textContent = 'Storage unavailable. Copy the link to keep this design.'
  }
}

async function share() {
  const value = shareUrl(read()).href
  try {
    await navigator.clipboard.writeText(value)
    status.textContent = 'Design link copied.'
  } catch {
    const link = byId('link')
    link.hidden = false
    link.value = value
    link.select()
    status.textContent = 'Copy this design link.'
  }
}

function addStat(key) {
  const label = document.createElement('label')
  label.textContent = key[0].toUpperCase() + key.slice(1)
  const input = document.createElement('input')
  input.type = 'range'
  input.name = key
  const [min, max] = ranges[key]
  input.min = min
  input.max = max
  const output = document.createElement('output')
  output.id = `${key}Out`
  label.append(input, output)
  byId('stats').append(label)
}

for (const key of ['health', 'attack', 'defense']) addStat(key)
for (const preset of presets) {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = preset.prefix
  button.onclick = () => load(preset)
  byId('presets').append(button)
}
form.oninput = refresh
form.onsubmit = (event) => {
  event.preventDefault()
  const recipe = read()
  if (!recipe || byId('play').disabled) return
  const url = new URL('../../../', location.href)
  url.search = shareUrl(recipe).search
  location.assign(url)
}
byId('save').onclick = save
byId('share').onclick = share
library.onchange = () => {
  const recipe = parseRecipe(library.value)
  if (recipe) load(recipe)
}
function pause(value) {
  document.body.classList.toggle('paused', value)
  byId('pause').textContent = value ? 'Animate' : 'Pause'
}
byId('pause').onclick = () => pause(!document.body.classList.contains('paused'))
pause(matchMedia('(prefers-reduced-motion: reduce)').matches)
scene.style.setProperty('--roost', stripBackground(document, pixelStrip(roostPalette, 132, roost)))
populate(designs())
const shared = new URLSearchParams(location.search).get('griffin')
const recipe = parseRecipe(shared)
load(recipe ?? presets[0])
if (shared !== null && !recipe) {
  byId('title').textContent = 'Invalid design link'
  clearTimeout(timer)
  for (const id of ['play', 'save', 'share']) byId(id).disabled = true
  status.textContent = 'Choose a starting design or check the link.'
}
