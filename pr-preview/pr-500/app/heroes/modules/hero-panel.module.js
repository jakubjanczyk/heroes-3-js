import { sameTile } from '../../../engine/tile-utils.js'
import { isTown } from '../../../game/heroes/entity-kinds.js'
import { getHeroSpellPoints } from '../../../game/heroes/spell-points.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import {
  heroIdsOf,
  heroMovementPoints,
  heroTile,
  isHeroAsleep,
  nextHeroIdOf,
  selectedHeroIdOf,
  viewingPlayer
} from '../../../game/state/queries.js'
import {
  APP_COMMAND_CAMERA_CENTER_ON_TILE,
  APP_COMMAND_HERO_SELECT_REQUESTED,
  APP_COMMAND_HERO_SLEEP_REQUESTED,
  APP_COMMAND_HERO_WAKE_REQUESTED,
  APP_FACT_ENTITY_REMOVED,
  APP_FACT_HERO_FREED,
  APP_FACT_HERO_HIRED,
  APP_FACT_HERO_SELECTED,
  APP_FACT_HERO_SLEPT,
  APP_FACT_HERO_WOKE,
  APP_FACT_MOVEMENT_POINTS_CHANGED,
  APP_FACT_TURN_ENDED,
  APP_FACT_WORLD_READY,
  APP_UI_CENTER_ON_SELECTION_REQUESTED,
  APP_UI_HERO_SELECTED,
  APP_UI_RESTORE_COMPLETED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_FACT_ARTIFACT_PICKED_UP,
  APP_FACT_BATTLE_SPELL_CAST,
  APP_FACT_BLACK_MARKET_ARTIFACT_BOUGHT,
  APP_FACT_HERO_ADVENTURE_SPELL_CAST,
  APP_FACT_HERO_ARTIFACTS_CHANGED,
  APP_FACT_HERO_BONUS_OBJECT_VISITED,
  APP_FACT_HERO_LEVELED_UP,
  APP_FACT_HERO_PRIMARY_SKILLS_GAINED,
  APP_FACT_HERO_SECONDARY_SKILL_LEARNED,
  APP_FACT_HERO_SPELL_POINTS_RESTORED,
  APP_FACT_QUEST_COMPLETED,
  APP_FACT_TOWN_LEFT,
  APP_FACT_TREASURE_CHEST_OPENED,
  APP_UI_FIRST_TOWN_REQUESTED,
  APP_UI_HERO_SCREEN_OPEN_REQUESTED,
  APP_UI_TOWN_SELECTED
} from '../events.js'
import { showHeroPortrait } from '../presentation/hero-portrait.js'

const DEFAULT_HERO_NAME = 'Hero'

// The hero list with each hero's movement and spell points bars, and the Next hero and Sleep hero buttons. The selection is
// announced again on a new day and on leaving a town the selected hero is in, even when the hero
// already was selected, so the info box shows the hero again.
export const registerHeroPanelModule = defineModule(
  ({ emit, env, state }) => {
    const heroList = env.document?.getElementById('hero-list')
    const nextHeroButton = env.document?.getElementById('next-hero-button')
    const sleepHeroButton = env.document?.getElementById('sleep-hero-button')
    let heroIds = []
    const itemsByHeroId = new Map()
    let isHeroSelected = true
    let townTilesById = new Map()
    let definitions = {}

    function selectedHeroId() {
      return selectedHeroIdOf(state.get(), viewingPlayer(state.get()))
    }

    function selectHero() {
      if (!selectedHeroId()) {
        emit(APP_UI_FIRST_TOWN_REQUESTED, {})
        return
      }
      isHeroSelected = true
      renderSelection()
      emit(APP_UI_HERO_SELECTED, { heroId: selectedHeroId() })
    }

    function centerOnHero(heroId) {
      const tile = heroTile(state.get(), heroId)
      if (tile) {
        emit(APP_COMMAND_CAMERA_CENTER_ON_TILE, { tile })
      }
    }

    function selectAndCenterOnHero() {
      selectHero()
      centerOnHero(selectedHeroId())
    }

    function selectOtherHero(heroId) {
      emit(APP_COMMAND_HERO_SELECT_REQUESTED, { heroId })
      centerOnHero(heroId)
    }

    function nextHeroId() {
      return nextHeroIdOf(state.get(), viewingPlayer(state.get()), selectedHeroId())
    }

    function selectNextHero() {
      const heroId = nextHeroId()
      if (heroId && heroId !== selectedHeroId()) {
        selectOtherHero(heroId)
        return
      }
      selectAndCenterOnHero()
    }

    function clickPortrait(heroId) {
      if (heroId !== selectedHeroId()) {
        selectOtherHero(heroId)
        return
      }

      if (isHeroSelected) {
        emit(APP_UI_HERO_SCREEN_OPEN_REQUESTED, {})
        return
      }
      selectAndCenterOnHero()
    }

    function renderBar(className, label) {
      const bar = env.document.createElement('div')
      bar.className = className
      bar.setAttribute('role', 'progressbar')
      bar.setAttribute('aria-label', label)
      bar.setAttribute('aria-valuemin', '0')
      return bar
    }

    function renderHeroItem(heroId) {
      const name = heroById(state.get(), heroId)?.name ?? DEFAULT_HERO_NAME
      const item = env.document.createElement('li')
      item.className = 'hero-list__item'

      const portrait = env.document.createElement('button')
      portrait.type = 'button'
      portrait.className = 'hero-list__portrait'
      portrait.dataset.entityId = heroId
      portrait.setAttribute('aria-label', name)
      showHeroPortrait(portrait, name)
      portrait.addEventListener('click', (event) => {
        event.stopPropagation()
        clickPortrait(heroId)
      })

      const movementBar = renderBar('hero-list__movement', 'Movement points')

      const spellPointsBar = renderBar('hero-list__spell-points', 'Spell points')

      item.append(movementBar, portrait, spellPointsBar)
      itemsByHeroId.set(heroId, { portrait, movementBar, spellPointsBar })
      return item
    }

    function removeHero() {
      heroIds = heroIdsOf(state.get(), viewingPlayer(state.get()))
      renderHeroes()
      if (isHeroSelected) {
        selectAndCenterOnHero()
      }
    }

    function renderHeroes() {
      if (!heroList || !env.document) {
        return
      }

      itemsByHeroId.clear()
      heroList.replaceChildren(...heroIds.map(renderHeroItem))
      renderMovementPoints()
      renderSpellPoints()
      renderSelection()
      renderSleep()
    }

    function renderSelection() {
      const selected = isHeroSelected ? selectedHeroId() : null
      for (const [heroId, { portrait }] of itemsByHeroId) {
        if (heroId === selected) {
          portrait.setAttribute('aria-current', 'true')
        } else {
          portrait.removeAttribute('aria-current')
        }
      }
      renderNextHeroButton()
      renderSleepHeroButton()
    }

    function renderSleep() {
      for (const [heroId, { portrait }] of itemsByHeroId) {
        const isAsleep = isHeroAsleep(state.get(), heroId)
        if (isAsleep) {
          portrait.setAttribute('aria-describedby', 'hero-asleep-description')
        } else {
          portrait.removeAttribute('aria-describedby')
        }
      }
      renderNextHeroButton()
      renderSleepHeroButton()
    }

    function renderSleepHeroButton() {
      if (!sleepHeroButton) {
        return
      }
      const heroId = isHeroSelected ? selectedHeroId() : null
      const isAsleep = heroId !== null && isHeroAsleep(state.get(), heroId)
      const label = isAsleep ? 'Wake hero' : 'Sleep hero'
      sleepHeroButton.disabled = heroId === null
      sleepHeroButton.dataset.heroAsleep = String(isAsleep)
      sleepHeroButton.setAttribute('aria-label', label)
      sleepHeroButton.setAttribute('aria-keyshortcuts', isAsleep ? 'W' : 'Z')
    }

    function toggleSleep() {
      const heroId = selectedHeroId()
      emit(
        isHeroAsleep(state.get(), heroId)
          ? APP_COMMAND_HERO_WAKE_REQUESTED
          : APP_COMMAND_HERO_SLEEP_REQUESTED,
        { heroId }
      )
    }

    function renderMovementPoints() {
      for (const [heroId, { movementBar }] of itemsByHeroId) {
        const movementPoints = heroMovementPoints(state.get(), heroId)
        if (movementPoints) {
          fillBar(movementBar, movementPoints, '--movement-fill')
        }
      }
      renderNextHeroButton()
    }

    function fillBar(bar, { value, max }, fillProperty) {
      const nextValue = String(value)
      const nextMax = String(max)
      if (
        bar.getAttribute('aria-valuenow') === nextValue &&
        bar.getAttribute('aria-valuemax') === nextMax
      ) {
        return
      }
      bar.setAttribute('aria-valuenow', nextValue)
      bar.setAttribute('aria-valuemax', nextMax)
      bar.style.setProperty(fillProperty, `${max > 0 ? Math.min(100, (value / max) * 100) : 0}%`)
    }

    // A share of the hero's maximum for now; the game's own bar grows by a fixed amount instead.
    function renderSpellPoints() {
      for (const [heroId, { spellPointsBar }] of itemsByHeroId) {
        const hero = heroById(state.get(), heroId)
        fillBar(
          spellPointsBar,
          getHeroSpellPoints({ entity: hero, definitions }),
          '--spell-points-fill'
        )
      }
    }

    function renderNextHeroButton() {
      if (nextHeroButton) {
        nextHeroButton.disabled = nextHeroId() === null
      }
    }

    return {
      domSubscriptions: [
        {
          target: nextHeroButton,
          type: 'click',
          handler: (event) => {
            event?.stopPropagation?.()
            selectNextHero()
          }
        },
        {
          target: sleepHeroButton,
          type: 'click',
          handler: (event) => {
            event?.stopPropagation?.()
            toggleSleep()
          }
        }
      ],
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            const { entities } = event.detail.scenario
            definitions = event.detail.definitions
            heroIds = heroIdsOf(state.get(), viewingPlayer(state.get()))
            townTilesById = new Map(entities.filter(isTown).map((town) => [town.id, town.tile]))
            isHeroSelected = true
            renderHeroes()
          }
        },
        ...[APP_FACT_HERO_HIRED, APP_FACT_HERO_FREED].map((type) => ({
          type,
          handler: () => {
            heroIds = heroIdsOf(state.get(), viewingPlayer(state.get()))
            renderHeroes()
          }
        })),
        {
          type: APP_FACT_HERO_HIRED,
          handler: (event) => {
            if (event.detail.player === viewingPlayer(state.get())) {
              selectHero()
            }
          }
        },
        {
          type: APP_FACT_ENTITY_REMOVED,
          handler: (event) => {
            if (heroIds.includes(event.detail.entityId)) {
              removeHero()
            }
          }
        },
        {
          type: APP_FACT_HERO_SELECTED,
          handler: selectHero
        },
        { type: APP_UI_RESTORE_COMPLETED, handler: selectHero },
        {
          type: APP_UI_HERO_SCREEN_OPEN_REQUESTED,
          handler: () => {
            if (!isHeroSelected) {
              selectHero()
            }
          }
        },
        {
          type: APP_UI_CENTER_ON_SELECTION_REQUESTED,
          handler: () => {
            if (isHeroSelected) {
              centerOnHero(selectedHeroId())
            }
          }
        },
        {
          type: APP_UI_TOWN_SELECTED,
          handler: () => {
            isHeroSelected = false
            renderSelection()
          }
        },
        {
          type: APP_FACT_TURN_ENDED,
          handler: () => {
            renderMovementPoints()
            renderSpellPoints()
            selectAndCenterOnHero()
          }
        },
        ...[
          APP_FACT_ARTIFACT_PICKED_UP,
          APP_FACT_BLACK_MARKET_ARTIFACT_BOUGHT,
          APP_FACT_BATTLE_SPELL_CAST,
          APP_FACT_HERO_ADVENTURE_SPELL_CAST,
          APP_FACT_HERO_SPELL_POINTS_RESTORED,
          APP_FACT_HERO_ARTIFACTS_CHANGED,
          APP_FACT_HERO_BONUS_OBJECT_VISITED,
          APP_FACT_HERO_LEVELED_UP,
          APP_FACT_HERO_PRIMARY_SKILLS_GAINED,
          APP_FACT_HERO_SECONDARY_SKILL_LEARNED,
          APP_FACT_QUEST_COMPLETED,
          APP_FACT_TREASURE_CHEST_OPENED
        ].map((type) => ({ type, handler: renderSpellPoints })),
        {
          type: APP_FACT_TOWN_LEFT,
          handler: (event) => {
            const tile = heroTile(state.get(), selectedHeroId())
            const townTile = townTilesById.get(event.detail.entityId)
            if (tile && townTile && sameTile(tile, townTile)) {
              selectHero()
            }
          }
        },
        {
          type: APP_FACT_MOVEMENT_POINTS_CHANGED,
          handler: renderMovementPoints
        },
        {
          type: APP_FACT_HERO_SLEPT,
          handler: () => {
            renderSleep()
            centerOnHero(selectedHeroId())
          }
        },
        { type: APP_FACT_HERO_WOKE, handler: renderSleep }
      ]
    }
  },
  {
    id: 'hero-panel',
    phase: 'view',
    consumes: [
      APP_FACT_QUEST_COMPLETED,
      APP_FACT_WORLD_READY,
      APP_FACT_ARTIFACT_PICKED_UP,
      APP_FACT_BLACK_MARKET_ARTIFACT_BOUGHT,
      APP_FACT_BATTLE_SPELL_CAST,
      APP_FACT_HERO_ADVENTURE_SPELL_CAST,
      APP_FACT_HERO_SPELL_POINTS_RESTORED,
      APP_FACT_HERO_ARTIFACTS_CHANGED,
      APP_FACT_HERO_LEVELED_UP,
      APP_FACT_HERO_BONUS_OBJECT_VISITED,
      APP_FACT_HERO_PRIMARY_SKILLS_GAINED,
      APP_FACT_HERO_SECONDARY_SKILL_LEARNED,
      APP_FACT_TREASURE_CHEST_OPENED,
      APP_FACT_ENTITY_REMOVED,
      APP_FACT_HERO_HIRED,
      APP_FACT_HERO_FREED,
      APP_FACT_HERO_SELECTED,
      APP_FACT_MOVEMENT_POINTS_CHANGED,
      APP_UI_HERO_SCREEN_OPEN_REQUESTED,
      APP_UI_CENTER_ON_SELECTION_REQUESTED,
      APP_UI_RESTORE_COMPLETED,
      APP_UI_TOWN_SELECTED,
      APP_FACT_TURN_ENDED,
      APP_FACT_TOWN_LEFT,
      APP_FACT_HERO_SLEPT,
      APP_FACT_HERO_WOKE
    ],
    produces: [
      APP_COMMAND_CAMERA_CENTER_ON_TILE,
      APP_COMMAND_HERO_SELECT_REQUESTED,
      APP_COMMAND_HERO_SLEEP_REQUESTED,
      APP_COMMAND_HERO_WAKE_REQUESTED,
      APP_UI_FIRST_TOWN_REQUESTED,
      APP_UI_HERO_SELECTED,
      APP_UI_HERO_SCREEN_OPEN_REQUESTED
    ]
  }
)
