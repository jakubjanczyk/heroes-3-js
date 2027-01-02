import { MAX_MUSIC_VOLUME } from '../../../game/audio/music-volume.js'
import { HERO_SPEEDS } from '../../../game/domain/movement/hero-speeds.js'
import {
  APP_COMMAND_AUTOSAVE_TOGGLE_REQUESTED,
  APP_COMMAND_HERO_SPEED_REQUESTED,
  APP_COMMAND_MAP_SCROLL_SPEED_REQUESTED,
  APP_COMMAND_RESET_SESSION_REQUESTED,
  APP_UI_AUTOSAVE_STATE_CHANGED,
  APP_UI_INTERACTION_MODAL_CONFIRMED,
  APP_UI_MAP_SPEEDS_CHANGED,
  APP_UI_NOTICE_OPENED,
  APP_UI_SYSTEM_OPTIONS_CLOSED,
  APP_UI_SYSTEM_OPTIONS_OPENED
} from '../../events.js'
import { MAP_SCROLL_SPEEDS } from '../../map-scroll-speeds.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_MUSIC_VOLUME_REQUESTED,
  APP_UI_MUSIC_STATE_CHANGED,
  APP_UI_RESTART_REQUESTED,
  APP_UI_SAVED_GAMES_OPENED
} from '../events.js'
import { renderSpeedIcon } from '../presentation/speed-icon.js'

const RESTART_QUESTION = 'Are you sure you want to restart? (Your current game will be lost)'
const RESTART_SUBJECT = 'restart-scenario'

const SPEED_LABELS = {
  walk: 'Walk',
  canter: 'Canter',
  gallop: 'Gallop',
  jump: 'Jump',
  slow: 'Slow',
  medium: 'Medium',
  fast: 'Fast'
}

function musicLabel(enabled) {
  return enabled ? 'Music: On' : 'Music: Off'
}

function volumeLabel(volume) {
  return volume > 0 ? String(volume) : 'Off'
}

function autosaveLabel(enabled) {
  return enabled ? 'Autosave: On' : 'Autosave: Off'
}

export const registerSystemOptionsModule = defineModule(
  ({ emit, env }) => {
    const systemOptionsButton = env.document?.getElementById('system-options-button')
    const gameShell = env.document?.querySelector('.game-shell')
    let music = { volume: 0, canChangeVolume: true }
    let isAutosaveEnabled = true
    let speeds = {}
    let speedRows = []
    let dialog = null
    let musicControl = null
    let autosaveButton = null

    function createButton(label, onClick, key) {
      const button = env.document.createElement('button')
      button.type = 'button'
      button.className = 'system-options__button'
      button.textContent = label
      if (key) {
        button.setAttribute('aria-keyshortcuts', key)
      }
      button.addEventListener('click', (event) => {
        event.stopPropagation()
        onClick()
      })
      return button
    }

    function renderToggleButton(button, label, enabled) {
      if (!button) {
        return
      }

      button.textContent = label
      button.setAttribute('aria-pressed', enabled ? 'true' : 'false')
    }

    function requestVolume(volume) {
      emit(APP_COMMAND_MUSIC_VOLUME_REQUESTED, { volume })
    }

    function createMusicButton() {
      const element = createButton('', () => requestVolume(music.volume > 0 ? 0 : MAX_MUSIC_VOLUME))
      return {
        element,
        render: () => renderToggleButton(element, musicLabel(music.volume > 0), music.volume > 0)
      }
    }

    // The slider lies over the steps with a frame for its thumb. The frame is as wide as a step, so
    // it surrounds the chosen step, and a click on a step picks that step.
    function createVolumeBar() {
      const element = env.document.createElement('label')
      element.className = 'volume-bar'
      const name = env.document.createElement('span')
      name.textContent = 'Music Volume'
      const value = env.document.createElement('span')
      value.className = 'volume-bar__value'
      const slider = env.document.createElement('input')
      Object.assign(slider, { type: 'range', min: 0, max: MAX_MUSIC_VOLUME, step: 1 })
      slider.className = 'volume-bar__slider'
      slider.setAttribute('aria-label', 'Music Volume')
      slider.addEventListener('input', () => requestVolume(Number(slider.value)))
      const steps = Array.from({ length: MAX_MUSIC_VOLUME + 1 }, (_, volume) => {
        const step = env.document.createElement('span')
        step.className = 'volume-bar__step'
        step.style.setProperty('--volume', volume)
        return step
      })
      const bar = env.document.createElement('span')
      bar.className = 'volume-bar__steps'
      bar.append(...steps, slider)
      element.append(name, value, bar)

      function render() {
        value.textContent = volumeLabel(music.volume)
        slider.value = music.volume
        slider.setAttribute('aria-valuetext', volumeLabel(music.volume))
      }

      return { element, render }
    }

    function createSpeedButton(speed, onPick) {
      const button = createButton('', () => onPick(speed))
      button.setAttribute('aria-label', SPEED_LABELS[speed])
      button.title = SPEED_LABELS[speed]
      button.append(renderSpeedIcon(env.document, speed))
      return button
    }

    function createSpeedRow({ name, className, options, readPicked, onPick }) {
      const element = env.document.createElement('div')
      element.className = `speed-row ${className}`
      element.setAttribute('role', 'group')
      element.setAttribute('aria-label', name)
      const title = env.document.createElement('span')
      title.textContent = name
      const picked = env.document.createElement('span')
      const buttons = options.map((speed) => createSpeedButton(speed, onPick))
      const bar = env.document.createElement('div')
      bar.className = 'speed-row__buttons'
      bar.append(...buttons)
      element.append(title, picked, bar)

      function render() {
        picked.textContent = SPEED_LABELS[readPicked()]
        for (const [index, speed] of options.entries()) {
          buttons[index].setAttribute('aria-pressed', String(speed === readPicked()))
        }
      }

      render()
      return { element, render }
    }

    function createSpeedRows() {
      return [
        createSpeedRow({
          name: 'Hero Speed',
          className: 'speed-row--hero',
          options: HERO_SPEEDS,
          readPicked: () => speeds.heroSpeed,
          onPick: (speed) => emit(APP_COMMAND_HERO_SPEED_REQUESTED, { speed })
        }),
        createSpeedRow({
          name: 'Map Scroll Speed',
          className: 'speed-row--map-scroll',
          options: MAP_SCROLL_SPEEDS,
          readPicked: () => speeds.mapScrollSpeed,
          onPick: (speed) => emit(APP_COMMAND_MAP_SCROLL_SPEED_REQUESTED, { speed })
        })
      ]
    }

    function onKeyDown(event) {
      // A modal dialog closes itself on Escape; this covers a dialog shown without showModal.
      if (event.key === 'Escape') {
        closeSystemOptions()
      }
    }

    function openSavedGames(mode) {
      closeSystemOptions()
      emit(APP_UI_SAVED_GAMES_OPENED, { mode })
    }

    function askToRestart() {
      closeSystemOptions()
      emit(APP_UI_NOTICE_OPENED, {
        title: null,
        message: RESTART_QUESTION,
        isQuestion: true,
        subject: { kind: RESTART_SUBJECT }
      })
    }

    function openSystemOptions() {
      if (dialog || !env.document || !gameShell) {
        return
      }

      dialog = env.document.createElement('dialog')
      dialog.className = 'system-options'
      dialog.setAttribute('aria-labelledby', 'system-options-title')

      const title = env.document.createElement('h2')
      title.className = 'system-options__title'
      title.id = 'system-options-title'
      title.textContent = 'System options'

      musicControl = music.canChangeVolume ? createVolumeBar() : createMusicButton()
      musicControl.render()

      autosaveButton = createButton(autosaveLabel(isAutosaveEnabled), () => {
        emit(APP_COMMAND_AUTOSAVE_TOGGLE_REQUESTED, {})
      })
      renderToggleButton(autosaveButton, autosaveLabel(isAutosaveEnabled), isAutosaveEnabled)

      speedRows = createSpeedRows()

      const actions = env.document.createElement('div')
      actions.className = 'system-options__actions'
      actions.append(
        musicControl.element,
        ...speedRows.map(({ element }) => element),
        autosaveButton,
        createButton('Load Game', () => openSavedGames('load'), 'L'),
        createButton('Save Game', () => openSavedGames('save'), 'S'),
        createButton('Restart Scenario', askToRestart, 'R'),
        createButton('Return to game', closeSystemOptions)
      )

      dialog.append(title, actions)
      dialog.addEventListener('close', closeSystemOptions)
      dialog.addEventListener('click', (event) => {
        event.stopPropagation()
      })
      gameShell.append(dialog)
      env.document.addEventListener('keydown', onKeyDown)

      try {
        dialog.showModal()
      } catch {
        dialog.setAttribute('open', '')
      }

      emit(APP_UI_SYSTEM_OPTIONS_OPENED, {})
    }

    function closeSystemOptions() {
      if (!dialog) {
        return
      }

      const closingDialog = dialog
      dialog = null
      musicControl = null
      autosaveButton = null
      speedRows = []
      env.document?.removeEventListener('keydown', onKeyDown)
      if (closingDialog.open) {
        closingDialog.close?.()
      }
      closingDialog.remove()
      emit(APP_UI_SYSTEM_OPTIONS_CLOSED, {})
    }

    return {
      domSubscriptions: [
        {
          target: systemOptionsButton,
          type: 'click',
          handler: (event) => {
            event?.stopPropagation?.()
            openSystemOptions()
          }
        }
      ],
      subscriptions: [
        {
          type: APP_UI_MUSIC_STATE_CHANGED,
          handler: (event) => {
            music = event.detail
            musicControl?.render()
          }
        },
        {
          type: APP_UI_AUTOSAVE_STATE_CHANGED,
          handler: (event) => {
            isAutosaveEnabled = Boolean(event.detail.enabled)
            renderToggleButton(autosaveButton, autosaveLabel(isAutosaveEnabled), isAutosaveEnabled)
          }
        },
        {
          type: APP_UI_MAP_SPEEDS_CHANGED,
          handler: ({ detail }) => {
            speeds = detail
            for (const row of speedRows) {
              row.render()
            }
          }
        },
        { type: APP_UI_RESTART_REQUESTED, handler: askToRestart },
        {
          type: APP_UI_INTERACTION_MODAL_CONFIRMED,
          handler: ({ detail: { choice, subject } }) => {
            if (subject?.kind === RESTART_SUBJECT && choice === 'yes') {
              emit(APP_COMMAND_RESET_SESSION_REQUESTED, {})
            }
          }
        }
      ],
      dispose: closeSystemOptions
    }
  },
  {
    id: 'system-options',
    phase: 'view',
    consumes: [
      APP_UI_MUSIC_STATE_CHANGED,
      APP_UI_AUTOSAVE_STATE_CHANGED,
      APP_UI_MAP_SPEEDS_CHANGED,
      APP_UI_RESTART_REQUESTED,
      APP_UI_INTERACTION_MODAL_CONFIRMED
    ],
    produces: [
      APP_COMMAND_AUTOSAVE_TOGGLE_REQUESTED,
      APP_COMMAND_HERO_SPEED_REQUESTED,
      APP_COMMAND_MAP_SCROLL_SPEED_REQUESTED,
      APP_COMMAND_MUSIC_VOLUME_REQUESTED,
      APP_COMMAND_RESET_SESSION_REQUESTED,
      APP_UI_NOTICE_OPENED,
      APP_UI_SAVED_GAMES_OPENED,
      APP_UI_SYSTEM_OPTIONS_OPENED,
      APP_UI_SYSTEM_OPTIONS_CLOSED
    ]
  }
)
