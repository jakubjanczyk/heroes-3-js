import { DEFAULT_HERO_SPEED, HERO_SPEEDS } from '../../game/domain/movement/hero-speeds.js'
import {
  APP_COMMAND_HERO_SPEED_REQUESTED,
  APP_COMMAND_MAP_SCROLL_SPEED_REQUESTED,
  APP_FACT_WORLD_READY,
  APP_UI_MAP_SPEEDS_CHANGED
} from '../events.js'
import { DEFAULT_MAP_SCROLL_SPEED, MAP_SCROLL_SPEEDS } from '../map-scroll-speeds.js'
import { readPreference, writePreference } from '../preferences.js'
import { defineModule } from './shared/module-runtime.js'

const HERO_SPEED_STORAGE_KEY = 'heroes-3-js.hero-speed'
const MAP_SCROLL_SPEED_STORAGE_KEY = 'heroes-3-js.map-scroll-speed'

export const registerMapSpeedsModule = defineModule(
  ({ emit, env }) => {
    const storage = env.window?.localStorage

    function readSpeed(key, speeds, defaultSpeed) {
      const speed = readPreference(storage, key)
      return speeds.includes(speed) ? speed : defaultSpeed
    }

    let heroSpeed = readSpeed(HERO_SPEED_STORAGE_KEY, HERO_SPEEDS, DEFAULT_HERO_SPEED)
    let mapScrollSpeed = readSpeed(
      MAP_SCROLL_SPEED_STORAGE_KEY,
      MAP_SCROLL_SPEEDS,
      DEFAULT_MAP_SCROLL_SPEED
    )

    function showSpeeds() {
      emit(APP_UI_MAP_SPEEDS_CHANGED, { heroSpeed, mapScrollSpeed })
    }

    return {
      subscriptions: [
        { type: APP_FACT_WORLD_READY, handler: showSpeeds },
        {
          type: APP_COMMAND_HERO_SPEED_REQUESTED,
          handler: ({ detail: { speed } }) => {
            heroSpeed = speed
            writePreference(storage, HERO_SPEED_STORAGE_KEY, speed)
            showSpeeds()
          }
        },
        {
          type: APP_COMMAND_MAP_SCROLL_SPEED_REQUESTED,
          handler: ({ detail: { speed } }) => {
            mapScrollSpeed = speed
            writePreference(storage, MAP_SCROLL_SPEED_STORAGE_KEY, speed)
            showSpeeds()
          }
        }
      ]
    }
  },
  {
    id: 'map-speeds',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_COMMAND_HERO_SPEED_REQUESTED,
      APP_COMMAND_MAP_SCROLL_SPEED_REQUESTED
    ],
    produces: [APP_UI_MAP_SPEEDS_CHANGED]
  }
)
