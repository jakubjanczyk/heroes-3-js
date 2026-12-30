import { savedGameKey } from '../../../engine/saved-games.js'
import { calendarDateOfTurn, formatCalendarDate } from '../../../game/heroes/calendar.js'
import {
  APP_COMMAND_GAME_DELETE_REQUESTED,
  APP_COMMAND_GAME_FILE_LOAD_REQUESTED,
  APP_COMMAND_GAME_FILE_OPEN_REQUESTED,
  APP_COMMAND_GAME_FILE_SAVE_REQUESTED,
  APP_COMMAND_GAME_LOAD_REQUESTED,
  APP_COMMAND_GAME_SAVE_REQUESTED,
  APP_COMMAND_SAVED_GAMES_LIST_REQUESTED,
  APP_UI_ADVENTURE_MAP_COVERED,
  APP_UI_ADVENTURE_MAP_UNCOVERED,
  APP_UI_GAME_DELETE_FAILED,
  APP_UI_GAME_FILE_OPEN_FAILED,
  APP_UI_GAME_FILE_OPENED,
  APP_UI_GAME_FILE_SAVED,
  APP_UI_GAME_LOAD_FAILED,
  APP_UI_GAME_SAVE_FAILED,
  APP_UI_GAME_SAVED,
  APP_UI_INTERACTION_MODAL_CONFIRMED,
  APP_UI_NOTICE_OPENED,
  APP_UI_SAVED_GAMES_LIST_FAILED,
  APP_UI_SAVED_GAMES_LISTED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import { savedGameFileName } from '../../saved-game-file.js'
import { APP_UI_SAVED_GAMES_OPENED } from '../events.js'

const NAME_WITHOUT_SAVES = 'NEWGAME'
const AUTOSAVE_NAME = 'AUTOSAVE'
const OVERWRITE_SUBJECT = 'overwrite-saved-game'
const LOAD_SUBJECT = 'load-saved-game'
const LOAD_FILE_SUBJECT = 'load-saved-game-file'
const DELETE_SUBJECT = 'delete-saved-game'
const LOAD_QUESTION = 'Are you sure you want to load a new game? (Your current game will be lost)'

const MODES = {
  save: { title: 'Save the Current Game', submit: 'Save', places: 'Save to:' },
  load: { title: 'Load a Saved Game', submit: 'Load', places: 'Load from:' }
}

const inGameDate = ({ turnNumber }) => formatCalendarDate(calendarDateOfTurn(turnNumber))

function savingTime({ savedAt }) {
  const date = new Date(savedAt)
  const day = date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  const time = date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  return `${day}, ${time}`
}

export const registerSavedGamesViewModule = defineModule(
  ({ emit, env }) => {
    const document = env.document
    const gameShell = document?.querySelector('.game-shell')
    let backdrop = null
    let mode = null
    let games = []
    let isListed = false
    let hasTypedName = false
    let name = ''
    let isInFile = false
    let chosenFile = null
    let fileGame = null

    const part = (selector) => backdrop.querySelector(selector)
    const detail = (id) => part(`[data-saved-games="${id}"]`)
    const pickedGame = () => games.find((game) => savedGameKey(game.name) === savedGameKey(name))

    function renderGame(game) {
      const row = document.createElement('li')
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'saved-games__game'
      button.dataset.name = game.name
      button.setAttribute('aria-label', `${game.name} ${inGameDate(game)}`)
      const title = document.createElement('span')
      title.className = 'saved-games__game-name'
      title.textContent = game.name
      const date = document.createElement('span')
      date.className = 'saved-games__game-date'
      date.textContent = inGameDate(game)
      button.append(title, date)
      row.append(button)
      return row
    }

    function renderPicked() {
      const picked = pickedGame()
      for (const button of backdrop.querySelectorAll('.saved-games__game')) {
        button.setAttribute('aria-pressed', String(button.dataset.name === picked?.name))
      }
      const shown = isInFile ? fileGame : picked
      detail('scenario').textContent = shown?.scenarioName ?? ''
      detail('date').textContent = shown ? inGameDate(shown) : ''
      detail('saved-at').textContent = shown ? savingTime(shown) : ''
      detail('file').textContent = fileText()
      const canSubmit = mode === 'save' ? name.trim() !== '' : Boolean(shown)
      part('[type="submit"]').disabled = !canSubmit || !(isInFile || isListed)
      detail('delete').disabled = !picked
    }

    function fileText() {
      if (mode === 'load') {
        return fileGame?.name ?? ''
      }
      return name.trim() ? `The file will be called ${savedGameFileName(name.trim())}` : ''
    }

    function renderPlace() {
      const isSavingToFile = isInFile && mode === 'save'
      part('.saved-games__list').hidden = isInFile
      part('.saved-games__file').hidden = !isInFile
      part('.saved-games__file').classList.toggle('saved-games__file--alone', isSavingToFile)
      part('.saved-games__card').hidden = isSavingToFile
      detail('choose-file').hidden = mode === 'save'
      detail('delete').hidden = isInFile
      renderPicked()
    }

    function chooseFile(file) {
      chosenFile = file
      fileGame = null
      renderPicked()
      emit(APP_COMMAND_GAME_FILE_OPEN_REQUESTED, { file })
    }

    function showFileGame({ file, game }) {
      if (backdrop && file === chosenFile) {
        fileGame = game
        renderPicked()
      }
    }

    function refuseFile({ file }) {
      if (backdrop && file === chosenFile) {
        tell('File Corrupted')
      }
    }

    function pick(pickedName) {
      name = pickedName
      part('.saved-games__name-field').value = name
      renderPicked()
    }

    function initialPickedName() {
      if (mode === 'save') {
        const namedSave = games.find(
          (game) => savedGameKey(game.name) !== savedGameKey(AUTOSAVE_NAME)
        )
        return namedSave?.name ?? NAME_WITHOUT_SAVES
      }
      return games[0]?.name ?? NAME_WITHOUT_SAVES
    }

    function showGames(listedGames) {
      if (!backdrop) {
        return
      }
      games = listedGames
      isListed = true
      part('.saved-games__list').replaceChildren(...games.map(renderGame))
      pick(hasTypedName ? name : initialPickedName())
      // Redrawing the list drops the focus from a row, and the keys work only inside the screen.
      if (!document.activeElement?.matches('.saved-games input')) {
        part('.saved-games').focus()
      }
    }

    function removeScreen() {
      backdrop?.remove()
      backdrop = null
    }

    function close() {
      if (backdrop) {
        removeScreen()
        emit(APP_UI_ADVENTURE_MAP_UNCOVERED, {})
      }
    }

    function open(openedMode) {
      if (!gameShell || backdrop) {
        return
      }
      // Sent before there is a screen, which closes on hearing it from another one.
      emit(APP_UI_ADVENTURE_MAP_COVERED, {})
      mode = openedMode
      games = []
      isListed = false
      hasTypedName = false
      name = ''
      isInFile = false
      chosenFile = null
      fileGame = null
      backdrop = document
        .getElementById('saved-games-template')
        .content.firstElementChild.cloneNode(true)
      part('.saved-games__title').textContent = MODES[mode].title
      part('[type="submit"]').textContent = MODES[mode].submit
      detail('places').textContent = MODES[mode].places
      part('.saved-games__name').hidden = mode === 'load'
      renderPlace()
      gameShell.append(backdrop)
      part('.saved-games').focus()
      emit(APP_COMMAND_SAVED_GAMES_LIST_REQUESTED, {})
    }

    function ask(message, kind, askedName = name.trim()) {
      emit(APP_UI_NOTICE_OPENED, {
        title: null,
        message,
        isQuestion: true,
        subject: { kind, name: askedName }
      })
    }

    function submit() {
      if (mode === 'load') {
        ask(LOAD_QUESTION, isInFile ? LOAD_FILE_SUBJECT : LOAD_SUBJECT)
      } else if (isInFile) {
        emit(APP_COMMAND_GAME_FILE_SAVE_REQUESTED, { name: name.trim() })
      } else if (pickedGame()) {
        ask(`${name.trim()} exists.  Overwrite?`, OVERWRITE_SUBJECT)
      } else {
        emit(APP_COMMAND_GAME_SAVE_REQUESTED, { name: name.trim() })
      }
    }

    function askToDelete() {
      const { name: savedName } = pickedGame()
      ask(`Are you sure you want to delete ${savedName}?`, DELETE_SUBJECT, savedName)
    }

    function onAnswered({ choice, subject }) {
      if (!backdrop || choice !== 'yes') {
        return
      }
      if (subject?.kind === OVERWRITE_SUBJECT) {
        emit(APP_COMMAND_GAME_SAVE_REQUESTED, { name: subject.name })
      } else if (subject?.kind === LOAD_SUBJECT) {
        emit(APP_COMMAND_GAME_LOAD_REQUESTED, { name: subject.name })
      } else if (subject?.kind === LOAD_FILE_SUBJECT) {
        emit(APP_COMMAND_GAME_FILE_LOAD_REQUESTED, { game: fileGame })
      } else if (subject?.kind === DELETE_SUBJECT) {
        hasTypedName = false
        emit(APP_COMMAND_GAME_DELETE_REQUESTED, { name: subject.name })
      }
    }

    function tell(message) {
      emit(APP_UI_NOTICE_OPENED, { title: null, message })
    }

    function onSubmit(event) {
      if (backdrop?.contains(event.target)) {
        event.preventDefault()
        submit()
      }
    }

    function onInput(event) {
      if (backdrop && event.target === part('.saved-games__name-field')) {
        name = event.target.value
        hasTypedName = true
        renderPicked()
      }
    }

    function onChange(event) {
      if (!backdrop?.contains(event.target)) {
        return
      }
      if (event.target.name === 'saved-games-place') {
        isInFile = event.target.value === 'file'
        renderPlace()
      } else if (event.target.type === 'file' && event.target.files.length > 0) {
        const [file] = event.target.files
        // Left in the field, the same file chosen again would send no change.
        event.target.value = ''
        chooseFile(file)
      }
    }

    function onClick(event) {
      if (!backdrop?.contains(event.target)) {
        return
      }
      event.stopPropagation()
      if (event.target.closest('[data-saved-games="back"]')) {
        close()
        return
      }
      if (event.target.closest('[data-saved-games="delete"]')) {
        askToDelete()
        return
      }
      if (event.target.closest('[data-saved-games="choose-file"]')) {
        part('[type="file"]').click()
        return
      }
      const game = event.target.closest('.saved-games__game')
      if (game) {
        pick(game.dataset.name)
      }
    }

    function onKeyDown(event) {
      const isForMessageOnTop = Boolean(event.target.closest('dialog[open]'))
      if (!backdrop || isForMessageOnTop) {
        return
      }
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        close()
      } else if (event.key === 'Delete' && event.ctrlKey && !isInFile && pickedGame()) {
        event.preventDefault()
        askToDelete()
      }
    }

    return {
      subscriptions: [
        { type: APP_UI_SAVED_GAMES_OPENED, handler: (event) => open(event.detail.mode) },
        { type: APP_UI_SAVED_GAMES_LISTED, handler: (event) => showGames(event.detail.games) },
        {
          type: APP_UI_SAVED_GAMES_LIST_FAILED,
          handler: () => tell('Could not read the saved games.')
        },
        { type: APP_UI_INTERACTION_MODAL_CONFIRMED, handler: (event) => onAnswered(event.detail) },
        {
          type: APP_UI_GAME_SAVED,
          handler: (event) => {
            close()
            tell(`${event.detail.name} saved successfully.`)
          }
        },
        { type: APP_UI_GAME_FILE_SAVED, handler: close },
        { type: APP_UI_GAME_FILE_OPENED, handler: (event) => showFileGame(event.detail) },
        { type: APP_UI_GAME_FILE_OPEN_FAILED, handler: (event) => refuseFile(event.detail) },
        {
          type: APP_UI_GAME_SAVE_FAILED,
          handler: (event) => tell(`Could not save game as "${event.detail.name}".`)
        },
        {
          type: APP_UI_GAME_LOAD_FAILED,
          handler: (event) => tell(`Could not load game "${event.detail.name}".`)
        },
        {
          type: APP_UI_GAME_DELETE_FAILED,
          handler: (event) => tell(`Could not delete game "${event.detail.name}".`)
        },
        { type: APP_UI_ADVENTURE_MAP_COVERED, handler: removeScreen }
      ],
      domSubscriptions: [
        { target: gameShell, type: 'submit', handler: onSubmit },
        { target: gameShell, type: 'input', handler: onInput },
        { target: gameShell, type: 'change', handler: onChange },
        { target: gameShell, type: 'click', handler: onClick },
        { target: gameShell, type: 'keydown', handler: onKeyDown }
      ],
      dispose: removeScreen
    }
  },
  {
    id: 'saved-games-view',
    phase: 'view',
    consumes: [
      APP_UI_SAVED_GAMES_OPENED,
      APP_UI_SAVED_GAMES_LISTED,
      APP_UI_SAVED_GAMES_LIST_FAILED,
      APP_UI_INTERACTION_MODAL_CONFIRMED,
      APP_UI_GAME_SAVED,
      APP_UI_GAME_SAVE_FAILED,
      APP_UI_GAME_FILE_OPEN_FAILED,
      APP_UI_GAME_FILE_OPENED,
      APP_UI_GAME_FILE_SAVED,
      APP_UI_GAME_LOAD_FAILED,
      APP_UI_GAME_DELETE_FAILED,
      APP_UI_ADVENTURE_MAP_COVERED
    ],
    produces: [
      APP_COMMAND_SAVED_GAMES_LIST_REQUESTED,
      APP_COMMAND_GAME_SAVE_REQUESTED,
      APP_COMMAND_GAME_FILE_LOAD_REQUESTED,
      APP_COMMAND_GAME_FILE_OPEN_REQUESTED,
      APP_COMMAND_GAME_FILE_SAVE_REQUESTED,
      APP_COMMAND_GAME_LOAD_REQUESTED,
      APP_COMMAND_GAME_DELETE_REQUESTED,
      APP_UI_ADVENTURE_MAP_COVERED,
      APP_UI_ADVENTURE_MAP_UNCOVERED,
      APP_UI_NOTICE_OPENED
    ]
  }
)
