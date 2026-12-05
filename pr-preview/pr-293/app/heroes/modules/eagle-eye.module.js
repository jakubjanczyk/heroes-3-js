import { eagleEyeMessage, spellsLearnedByEagleEye } from '../../../game/heroes/eagle-eye.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import { heroOwner, viewingPlayer } from '../../../game/state/queries.js'
import {
  APP_FACT_BATTLE_ENDED,
  APP_FACT_BATTLE_SPELL_CAST,
  APP_FACT_BATTLE_STARTED,
  APP_FACT_HERO_SPELLS_LEARNED,
  APP_FACT_WORLD_READY,
  APP_UI_NOTICE_OPENED,
  APP_UI_RESTORE_COMPLETED,
  APP_UI_RESTORE_STARTED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import { noticesWithPictures } from '../presentation/notice-windows.js'

const otherSide = { attacker: 'defender', defender: 'attacker' }

export const registerEagleEyeModule = defineModule(
  ({ emit, config, state }) => {
    const random =
      typeof config?.eagleEyeRandom === 'function' ? config.eagleEyeRandom : Math.random
    let definitions = {}
    let isRestoring = false
    let heroIds = {}
    let casts = []

    const spellName = (spellId) => definitions.spells?.[spellId]?.name ?? spellId

    function showLearned(hero, learned) {
      const names = learned.map(spellName)
      const message = eagleEyeMessage({ heroName: hero.name, spellNames: names })
      const pictures = names.map((name) => ({ label: name, caption: [name], isSpellScroll: true }))
      for (const notice of noticesWithPictures(message, pictures)) {
        emit(APP_UI_NOTICE_OPENED, notice)
      }
    }

    function learnFromLoser(winner) {
      const hero = heroById(state.get(), heroIds[winner])
      const loserId = heroIds[otherSide[winner]]
      if (!hero || !loserId) {
        return
      }
      const learned = spellsLearnedByEagleEye({
        hero,
        castSpellIds: casts.filter((cast) => cast.heroId === loserId).map((cast) => cast.spellId),
        spells: definitions.spells,
        random
      })
      if (learned.length === 0) {
        return
      }
      emit(APP_FACT_HERO_SPELLS_LEARNED, { heroId: hero.id, spells: learned })
      if (heroOwner(state.get(), hero.id) === viewingPlayer(state.get())) {
        showLearned(hero, learned)
      }
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            definitions = event.detail.definitions ?? {}
          }
        },
        { type: APP_UI_RESTORE_STARTED, handler: () => (isRestoring = true) },
        { type: APP_UI_RESTORE_COMPLETED, handler: () => (isRestoring = false) },
        // The first side may cast before this hears that the battle started, so the casts are
        // cleared when a battle ends.
        {
          type: APP_FACT_BATTLE_STARTED,
          handler: (event) => {
            heroIds = {
              attacker: event.detail.heroId,
              defender: event.detail.defender?.heroId
            }
          }
        },
        {
          type: APP_FACT_BATTLE_SPELL_CAST,
          handler: (event) => casts.push(event.detail)
        },
        {
          type: APP_FACT_BATTLE_ENDED,
          handler: (event) => {
            if (!isRestoring) {
              learnFromLoser(event.detail.winner)
            }
            casts = []
          }
        }
      ]
    }
  },
  {
    id: 'eagle-eye',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_UI_RESTORE_STARTED,
      APP_UI_RESTORE_COMPLETED,
      APP_FACT_BATTLE_STARTED,
      APP_FACT_BATTLE_SPELL_CAST,
      APP_FACT_BATTLE_ENDED
    ],
    produces: [APP_FACT_HERO_SPELLS_LEARNED, APP_UI_NOTICE_OPENED]
  }
)
