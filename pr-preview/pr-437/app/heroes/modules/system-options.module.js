import { MAX_MUSIC_VOLUME } from '../../../game/audio/music-volume.js'
import {
  APP_COMMAND_AUTOSAVE_TOGGLE_REQUESTED,
  APP_COMMAND_RESET_SESSION_REQUESTED,
  APP_UI_AUTOSAVE_STATE_CHANGED,
  APP_UI_SYSTEM_OPTIONS_CLOSED,
  APP_UI_SYSTEM_OPTIONS_OPENED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_MUSIC_VOLUME_REQUESTED,
  APP_UI_MUSIC_STATE_CHANGED,
  APP_UI_SAVED_GAMES_OPENED
} from '../events.js'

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
    let dialog = null
    let musicControl = null
    let autosaveButton = null

    function createButton(label, onClick) {
      const button = env.document.createElement('button')
      button.type = 'button'
      button.className = 'system-options__button'
      button.textContent = label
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

    // The slider lies unseen over the steps, and its thumb is as wide as a step, so a click on a
    // step picks that step.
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
        for (const [volume, step] of steps.entries()) {
          step.classList.toggle('is-lit', volume > 0 && volume <= music.volume)
        }
      }

      return { element, render }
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

      const actions = env.document.createElement('div')
      actions.className = 'system-options__actions'
      actions.append(
        musicControl.element,
        autosaveButton,
        createButton('Load Game', () => openSavedGames('load')),
        createButton('Save Game', () => openSavedGames('save')),
        createButton('Reset', () => {
          emit(APP_COMMAND_RESET_SESSION_REQUESTED, {})
        }),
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
        }
      ],
      dispose: closeSystemOptions
    }
  },
  {
    id: 'system-options',
    phase: 'view',
    consumes: [APP_UI_MUSIC_STATE_CHANGED, APP_UI_AUTOSAVE_STATE_CHANGED],
    produces: [
      APP_COMMAND_AUTOSAVE_TOGGLE_REQUESTED,
      APP_COMMAND_MUSIC_VOLUME_REQUESTED,
      APP_COMMAND_RESET_SESSION_REQUESTED,
      APP_UI_SAVED_GAMES_OPENED,
      APP_UI_SYSTEM_OPTIONS_OPENED,
      APP_UI_SYSTEM_OPTIONS_CLOSED
    ]
  }
)
