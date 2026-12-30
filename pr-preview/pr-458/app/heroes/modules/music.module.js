import { loadMusicTracks } from '../../../game/audio/load-music-tracks.js'
import { createMusicPlayer } from '../../../game/audio/music-player.js'
import { MAX_MUSIC_VOLUME } from '../../../game/audio/music-volume.js'
import { townTile } from '../../../game/heroes/state/towns.js'
import {
  heroTile,
  isOtherPlayersTurn,
  selectedHeroIdOf,
  viewingPlayer
} from '../../../game/state/queries.js'
import {
  APP_FACT_HERO_MOVED,
  APP_FACT_HERO_SELECTED,
  APP_FACT_PLAYER_TURN_ENDED,
  APP_FACT_TURN_ENDED,
  APP_FACT_WORLD_READY,
  APP_UI_HERO_SELECTED,
  APP_UI_RESTORE_COMPLETED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import { readPreference, writePreference } from '../../preferences.js'
import {
  APP_COMMAND_MUSIC_VOLUME_REQUESTED,
  APP_FACT_BATTLE_ENDED,
  APP_FACT_TOWN_LEFT,
  APP_UI_BATTLE_UPDATED,
  APP_UI_MUSIC_STATE_CHANGED,
  APP_UI_TOWN_SELECTED,
  APP_UI_TOWN_UPDATED
} from '../events.js'

const VOLUME_STORAGE_KEY = 'heroes-3-js.music-volume'

const CHANGES_THE_THEME = [
  APP_FACT_HERO_MOVED,
  APP_FACT_HERO_SELECTED,
  APP_FACT_PLAYER_TURN_ENDED,
  APP_FACT_TURN_ENDED,
  APP_UI_RESTORE_COMPLETED
]

export const registerMusicModule = defineModule(
  ({ emit, env, config, state, isReplaying }) => {
    const storage = env.window?.localStorage
    let volume = Number(readPreference(storage, VOLUME_STORAGE_KEY)) || 0
    // A page may only play sound once the player has clicked, tapped or pressed a key on it.
    let isWaitingForPlayer = volume > 0
    let music = null
    let map = null
    let isBattleShown = false
    let openTownType = null
    let selectedTownId = null

    const musicPlayer = createMusicPlayer({
      createAudio: () => (typeof env.AudioCtor === 'function' ? new env.AudioCtor() : null),
      random: config.musicRandom,
      onBlocked: () => {
        isWaitingForPlayer = true
      }
    })

    function showMusicState() {
      emit(APP_UI_MUSIC_STATE_CHANGED, {
        volume,
        canChangeVolume: musicPlayer.canChangeVolume
      })
    }

    function changeVolume(newVolume) {
      volume = newVolume
      writePreference(storage, VOLUME_STORAGE_KEY, volume)
      showMusicState()
    }

    async function chooseVolume(newVolume) {
      changeVolume(newVolume)
      isWaitingForPlayer = false
      const isAllowed = await musicPlayer.setVolume(volume / MAX_MUSIC_VOLUME)
      if (!isAllowed) {
        isWaitingForPlayer = false
        changeVolume(0)
      }
    }

    function resumeMusic() {
      if (isWaitingForPlayer) {
        isWaitingForPlayer = false
        void musicPlayer.setVolume(volume / MAX_MUSIC_VOLUME)
      }
    }

    function selectedTile() {
      const current = state.get()
      return selectedTownId
        ? townTile(current, selectedTownId)
        : heroTile(current, selectedHeroIdOf(current, viewingPlayer(current)))
    }

    function mapTracks() {
      const tile = selectedTile()
      return tile ? music.terrain?.[map.getTerrainType(tile)?.name] : null
    }

    function tracksDue() {
      if (isBattleShown) {
        return music.battle
      }
      if (openTownType) {
        return music.town?.[openTownType]
      }
      return isOtherPlayersTurn(state.get()) ? music.computerTurn : mapTracks()
    }

    function playWhatIsDue() {
      if (!music || !map || isReplaying()) {
        return
      }

      const tracks = tracksDue()
      if (tracks?.length > 0) {
        musicPlayer.play(tracks, { fromStart: isBattleShown })
      }
    }

    const playAfter = (change) => (event) => {
      change(event.detail)
      playWhatIsDue()
    }

    async function loadMusic() {
      music =
        config.musicTracks ??
        (await loadMusicTracks({ fetch: env.fetch, manifestUrl: config.musicManifestUrl }))
      playWhatIsDue()
    }

    return {
      domSubscriptions: ['pointerup', 'keydown'].map((type) => ({
        target: env.window,
        type,
        handler: resumeMusic,
        options: { capture: true }
      })),
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: playAfter((world) => {
            map = world.map
            isBattleShown = false
            openTownType = null
            selectedTownId = null
            showMusicState()
            if (!music) {
              void loadMusic()
            }
          })
        },
        ...CHANGES_THE_THEME.map((type) => ({ type, handler: playWhatIsDue })),
        { type: APP_UI_BATTLE_UPDATED, handler: playAfter(() => (isBattleShown = true)) },
        { type: APP_FACT_BATTLE_ENDED, handler: playAfter(() => (isBattleShown = false)) },
        {
          type: APP_UI_TOWN_UPDATED,
          handler: playAfter(({ townType }) => (openTownType = townType))
        },
        { type: APP_FACT_TOWN_LEFT, handler: playAfter(() => (openTownType = null)) },
        {
          type: APP_UI_TOWN_SELECTED,
          handler: playAfter(({ entityId }) => (selectedTownId = entityId))
        },
        { type: APP_UI_HERO_SELECTED, handler: playAfter(() => (selectedTownId = null)) },
        {
          type: APP_COMMAND_MUSIC_VOLUME_REQUESTED,
          handler: (event) => void chooseVolume(event.detail.volume)
        }
      ],
      dispose: musicPlayer.destroy
    }
  },
  {
    id: 'music',
    phase: 'view',
    consumes: [
      APP_FACT_WORLD_READY,
      ...CHANGES_THE_THEME,
      APP_UI_BATTLE_UPDATED,
      APP_FACT_BATTLE_ENDED,
      APP_UI_TOWN_UPDATED,
      APP_FACT_TOWN_LEFT,
      APP_UI_TOWN_SELECTED,
      APP_UI_HERO_SELECTED,
      APP_COMMAND_MUSIC_VOLUME_REQUESTED
    ],
    produces: [APP_UI_MUSIC_STATE_CHANGED]
  }
)
