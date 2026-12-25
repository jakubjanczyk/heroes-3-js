import { getHeroArmy } from '../../../game/heroes/hero-army.js'
import { shortExperience } from '../../../game/heroes/hero-experience.js'
import { specialtyOf } from '../../../game/heroes/hero-specialty.js'
import { getHeroLuck, getHeroMorale } from '../../../game/heroes/morale-and-luck.js'
import { getHeroPrimarySkills } from '../../../game/heroes/primary-skills.js'
import { describeSecondarySkill } from '../../../game/heroes/secondary-skills.js'
import { getHeroSpellPoints } from '../../../game/heroes/spell-points.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import { heroIdsOf, heroTile, viewingPlayer } from '../../../game/state/queries.js'
import {
  APP_COMMAND_CAMERA_CENTER_ON_TILE,
  APP_COMMAND_HERO_SELECT_REQUESTED,
  APP_FACT_ENTITY_REMOVED,
  APP_FACT_HERO_ARMY_CHANGED,
  APP_FACT_HERO_ARTIFACTS_CHANGED,
  APP_FACT_WORLD_READY,
  APP_UI_ADVENTURE_MAP_COVERED,
  APP_UI_ADVENTURE_MAP_UNCOVERED,
  APP_UI_ADVENTURE_SPELL_PICKED,
  APP_UI_HERO_SCREEN_OPEN_REQUESTED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import { fillArmySlots } from '../presentation/hero-box.js'
import { showMoraleOrLuck } from '../presentation/morale-and-luck.js'
import { renderSecondarySkillIcon } from '../presentation/secondary-skill-icon.js'
import { showSpecialtyPicture } from '../presentation/specialty-picture.js'

const PLACES_SHOWN = 4
const DEFAULT_HERO_NAME = 'Hero'

export const registerKingdomOverviewViewModule = defineModule(
  ({ emit, env, state }) => {
    const document = env.document
    const gameShell = document?.querySelector('.game-shell')
    const button = document?.getElementById('kingdom-overview-button')
    let definitions = {}
    let overview = null

    function renderLabelledIcon(name) {
      const icon = renderSecondarySkillIcon(document, { name })
      icon.setAttribute('role', 'img')
      icon.setAttribute('aria-label', name)
      return icon
    }

    function renderValue(text) {
      const value = document.createElement('span')
      value.className = 'kingdom-overview__value'
      value.textContent = text
      return value
    }

    function showSpecialty(row, hero) {
      const name = specialtyOf(hero, definitions)?.name
      if (!name) {
        return
      }
      const box = row.querySelector('.kingdom-overview__specialty')
      box.title = name
      const picture = box.querySelector('.specialty-picture')
      showSpecialtyPicture(picture, document, hero, definitions)
      if (picture.hidden) {
        picture.replaceWith(renderLabelledIcon(name))
      }
    }

    function showSecondarySkills(row, hero) {
      const places = row.querySelectorAll('.kingdom-overview__secondary-skills > li')
      for (const [index, skill] of (hero.secondarySkills ?? []).entries()) {
        const { name, levelName, title } = describeSecondarySkill(skill, definitions)
        places[index].title = title
        places[index].append(renderLabelledIcon(name), renderValue(levelName))
      }
    }

    function showPrimarySkills(row, hero) {
      for (const { key, value } of getHeroPrimarySkills({ entity: hero, definitions })) {
        row.querySelector(`[data-skill="${key}"] .kingdom-overview__value`).textContent =
          String(value)
      }
    }

    function showMoraleAndLuck(row, hero) {
      const morale = getHeroMorale({ entity: hero, definitions })
      const luck = getHeroLuck({ entity: hero, definitions })
      showMoraleOrLuck(row.querySelector('.kingdom-overview__morale'), document, 'morale', morale)
      showMoraleOrLuck(row.querySelector('.kingdom-overview__luck'), document, 'luck', luck)
    }

    function renderHero(heroId) {
      const hero = heroById(state.get(), heroId)
      const name = hero.name ?? DEFAULT_HERO_NAME
      const row = document
        .getElementById('kingdom-overview-hero-template')
        .content.firstElementChild.cloneNode(true)
      const portrait = row.querySelector('.kingdom-overview__portrait')
      portrait.dataset.heroId = heroId
      portrait.setAttribute('aria-label', name)
      portrait.textContent = name.charAt(0)
      row.querySelector('.kingdom-overview__name').textContent = name
      const { value, max } = getHeroSpellPoints({ entity: hero, definitions })
      row.querySelector('.kingdom-overview__spell-points').textContent = `${value}/${max}`
      row.querySelector('.kingdom-overview__experience').textContent = shortExperience(
        hero.experience ?? 0
      )
      showPrimarySkills(row, hero)
      showMoraleAndLuck(row, hero)
      showSpecialty(row, hero)
      showSecondarySkills(row, hero)
      fillArmySlots(document, row, getHeroArmy({ entity: hero, definitions }))
      return row
    }

    function renderEmptyPlace() {
      const place = document.createElement('li')
      place.className = 'kingdom-overview__row kingdom-overview__row--empty'
      return place
    }

    function showHeroes() {
      if (!overview) {
        return
      }
      const heroes = heroIdsOf(state.get(), viewingPlayer(state.get())).map(renderHero)
      const emptyPlaces = Array.from(
        { length: Math.max(0, PLACES_SHOWN - heroes.length) },
        renderEmptyPlace
      )
      overview.querySelector('.kingdom-overview__rows').replaceChildren(...heroes, ...emptyPlaces)
    }

    function open() {
      if (!gameShell || overview) {
        return
      }
      overview = document
        .getElementById('kingdom-overview-template')
        .content.firstElementChild.cloneNode(true)
      showHeroes()
      gameShell.append(overview)
      overview.focus()
      emit(APP_UI_ADVENTURE_MAP_COVERED, {})
    }

    function removeOverview() {
      overview?.remove()
      overview = null
    }

    function close() {
      if (overview) {
        removeOverview()
        emit(APP_UI_ADVENTURE_MAP_UNCOVERED, {})
      }
    }

    function openHero(heroId) {
      emit(APP_COMMAND_HERO_SELECT_REQUESTED, { heroId })
      const tile = heroTile(state.get(), heroId)
      if (tile) {
        emit(APP_COMMAND_CAMERA_CENTER_ON_TILE, { tile })
      }
      emit(APP_UI_HERO_SCREEN_OPEN_REQUESTED, {})
    }

    function onClick(event) {
      if (!overview?.contains(event.target)) {
        return
      }
      event.stopPropagation()
      if (event.target.closest('.kingdom-overview__close')) {
        close()
        return
      }
      const portrait = event.target.closest('.kingdom-overview__portrait')
      if (portrait) {
        openHero(portrait.dataset.heroId)
      }
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            definitions = event.detail.definitions
          }
        },
        { type: APP_FACT_HERO_ARMY_CHANGED, handler: showHeroes },
        { type: APP_FACT_HERO_ARTIFACTS_CHANGED, handler: showHeroes },
        { type: APP_FACT_ENTITY_REMOVED, handler: showHeroes },
        { type: APP_UI_ADVENTURE_SPELL_PICKED, handler: close }
      ],
      domSubscriptions: [
        {
          target: button,
          type: 'click',
          handler: (event) => {
            event.stopPropagation()
            open()
          }
        },
        { target: gameShell, type: 'click', handler: onClick }
      ],
      dispose: removeOverview
    }
  },
  {
    id: 'kingdom-overview-view',
    phase: 'view',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_FACT_ENTITY_REMOVED,
      APP_FACT_HERO_ARMY_CHANGED,
      APP_FACT_HERO_ARTIFACTS_CHANGED,
      APP_UI_ADVENTURE_SPELL_PICKED
    ],
    produces: [
      APP_COMMAND_CAMERA_CENTER_ON_TILE,
      APP_COMMAND_HERO_SELECT_REQUESTED,
      APP_UI_ADVENTURE_MAP_COVERED,
      APP_UI_ADVENTURE_MAP_UNCOVERED,
      APP_UI_HERO_SCREEN_OPEN_REQUESTED
    ]
  }
)
