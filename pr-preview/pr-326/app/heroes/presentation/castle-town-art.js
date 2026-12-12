import { rect } from './town-art-shapes.js'

// Through the Mage Guild's window: a purple sky over green hills.
function guildWindow() {
  return [
    `<defs><linearGradient id="castle-window-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a2bd8"/><stop offset="0.67" stop-color="#c64ae6"/><stop offset="1" stop-color="#e07af0"/></linearGradient></defs>`,
    rect(0, 0, 138, 104, 'url(#castle-window-sky)'),
    rect(0, 103, 138, 95, '#4c7e26'),
    '<ellipse cx="41" cy="198" rx="62" ry="40" fill="#3c6e22"/>',
    '<ellipse cx="110" cy="198" rx="55" ry="35" fill="#5e9a30"/>'
  ].join('')
}

export const CASTLE_TOWN_ART = {
  backdropName: 'The Castle by the sea',
  buildings: {},
  guildWindow: { name: "View of the Castle's land", art: guildWindow }
}
