import { PUZZLE_COLUMNS } from '../../../game/heroes/puzzle-map.js'
import { viewingPlayer } from '../../../game/state/queries.js'
import {
  APP_FACT_WORLD_READY,
  APP_UI_ADVENTURE_MAP_COVERED,
  APP_UI_ADVENTURE_MAP_UNCOVERED,
  APP_UI_INTERACTION_MODAL_CLOSED,
  APP_UI_RESTORE_COMPLETED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import { ensureStyle } from '../../ui/lazy-style.js'
import {
  APP_COMMAND_PUZZLE_MAP_OPEN_REQUESTED,
  APP_FACT_MAP_OBJECT_VISITED,
  APP_UI_PUZZLE_MAP_UPDATED
} from '../events.js'
import { PUZZLE_PIECE_PATHS } from '../presentation/puzzle-pieces.js'

const PIECES_FADE_MS = 1500
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg'

export const registerPuzzleMapViewModule = defineModule(
  ({ emit, env, state, screen }) => {
    const document = env.document
    const gameShell = document?.querySelector('.game-shell')
    let backdrop = null
    let isWaitingForMessage = false
    let coversMap = false
    let fadeTimer = null

    function terrainTile(terrain) {
      const tile = document.createElement('div')
      tile.className = 'puzzle-map__tile'
      if (terrain) {
        tile.classList.add(`terrain-tile--${terrain}`)
      }
      return tile
    }

    function renderTerrain({ terrains, cross }) {
      const terrain = backdrop.querySelector('.puzzle-map__terrain')
      terrain.replaceChildren(...terrains.map(terrainTile))
      if (cross) {
        const mark = document.createElement('span')
        mark.className = 'puzzle-map__cross'
        mark.setAttribute('role', 'img')
        mark.setAttribute('aria-label', 'The Grail is buried here')
        terrain.children[cross.row * PUZZLE_COLUMNS + cross.column].append(mark)
      }
    }

    function renderPieces({ uncoveredPieces }) {
      const uncovered = new Set(uncoveredPieces)
      const pieces = PUZZLE_PIECE_PATHS.map((path, index) => {
        const piece = document.createElementNS(SVG_NAMESPACE, 'path')
        piece.setAttribute('d', path)
        piece.classList.add('puzzle-map__piece')
        piece.classList.toggle('puzzle-map__piece--fading', uncovered.has(index))
        return piece
      })
      backdrop.querySelector('.puzzle-map__pieces').replaceChildren(...pieces)
      fadeTimer = setTimeout(() => {
        for (const piece of backdrop.querySelectorAll('.puzzle-map__piece--fading')) {
          piece.remove()
        }
      }, PIECES_FADE_MS)
    }

    function remove() {
      clearTimeout(fadeTimer)
      backdrop?.remove()
      backdrop = null
    }

    function close() {
      remove()
      if (coversMap) {
        coversMap = false
        emit(APP_UI_ADVENTURE_MAP_UNCOVERED, {})
      }
    }

    function forget() {
      remove()
      isWaitingForMessage = false
      coversMap = false
    }

    function onClick(event) {
      event.stopPropagation()
      if (event.target.closest('[data-puzzle-map-action="okay"]')) {
        close()
      }
    }

    function open(puzzle) {
      remove()
      if (!gameShell) {
        return
      }
      ensureStyle(document, './game/ui/puzzle-map.css')
      backdrop = document
        .getElementById('puzzle-map-template')
        .content.firstElementChild.cloneNode(true)
      backdrop.addEventListener('click', onClick)
      renderTerrain(puzzle)
      renderPieces(puzzle)
      gameShell.append(backdrop)
      backdrop.querySelector('.puzzle-map').focus()
      if (!screen.isMapCovered()) {
        coversMap = true
        emit(APP_UI_ADVENTURE_MAP_COVERED, {})
      }
    }

    function noteVisit({ entityType, player, turnedAway }) {
      if (entityType === 'OBELISK' && !turnedAway && player === viewingPlayer(state.get())) {
        isWaitingForMessage = true
      }
    }

    function openAfterMessage() {
      if (!isWaitingForMessage) {
        return
      }
      isWaitingForMessage = false
      emit(APP_COMMAND_PUZZLE_MAP_OPEN_REQUESTED, {})
    }

    return {
      subscriptions: [
        { type: APP_FACT_WORLD_READY, handler: forget },
        { type: APP_FACT_MAP_OBJECT_VISITED, handler: (event) => noteVisit(event.detail) },
        // Loading a game replays its visits, whose puzzle map was shown when they happened.
        { type: APP_UI_RESTORE_COMPLETED, handler: forget },
        { type: APP_UI_INTERACTION_MODAL_CLOSED, handler: openAfterMessage },
        { type: APP_UI_PUZZLE_MAP_UPDATED, handler: (event) => open(event.detail) }
      ],
      dispose: forget
    }
  },
  {
    id: 'puzzle-map-view',
    phase: 'view',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_FACT_MAP_OBJECT_VISITED,
      APP_UI_RESTORE_COMPLETED,
      APP_UI_INTERACTION_MODAL_CLOSED,
      APP_UI_PUZZLE_MAP_UPDATED
    ],
    produces: [
      APP_COMMAND_PUZZLE_MAP_OPEN_REQUESTED,
      APP_UI_ADVENTURE_MAP_COVERED,
      APP_UI_ADVENTURE_MAP_UNCOVERED
    ]
  }
)
