import { describeCreatureWindow } from '../../../game/heroes/creature-window.js'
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
  APP_COMMAND_HERO_BACKPACK_SCROLL_REQUESTED,
  APP_COMMAND_HERO_SELECT_REQUESTED,
  APP_FACT_ENTITY_REMOVED,
  APP_FACT_HERO_ARMY_CHANGED,
  APP_FACT_HERO_ARTIFACTS_CHANGED,
  APP_FACT_WORLD_READY,
  APP_UI_ADVENTURE_MAP_COVERED,
  APP_UI_ADVENTURE_MAP_UNCOVERED,
  APP_UI_ADVENTURE_SPELL_PICKED,
  APP_UI_HERO_SCREEN_OPEN_REQUESTED,
  APP_UI_NOTICE_OPENED,
  APP_UI_SPELL_BOOK_OPEN_REQUESTED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import { renderArtifactPopup, renderDescriptionPopup } from '../presentation/artifacts.js'
import { renderCreatureWindow, showCreatureWindowUnder } from '../presentation/creature-window.js'
import { fillArmySlots } from '../presentation/hero-box.js'
import {
  describeHeroPartMessage,
  explainedPartAt,
  heroTitle,
  renderHeroPartPopup
} from '../presentation/hero-explanations.js'
import { createHoldPopup } from '../presentation/hold-popup.js'
import {
  FIRST_ARTIFACT_LIST,
  fillArtifactLists,
  showArtifactList
} from '../presentation/kingdom-overview-artifacts.js'
import { showMoraleOrLuck } from '../presentation/morale-and-luck.js'
import {
  renderSecondarySkillIcon,
  secondarySkillStatusText
} from '../presentation/secondary-skill-icon.js'
import { showSpecialtyPicture } from '../presentation/specialty-picture.js'

const PLACES_SHOWN = 4
const DEFAULT_HERO_NAME = 'Hero'
const DEFAULT_LONG_PRESS_MS = 500

function statusSourceAt(target) {
  return target?.closest?.('[data-status]') ?? null
}

export const registerKingdomOverviewViewModule = defineModule(
  ({ emit, env, config, state }) => {
    const document = env.document
    const gameShell = document?.querySelector('.game-shell')
    const button = document?.getElementById('kingdom-overview-button')
    let definitions = {}
    let overview = null
    let popup = null
    const pickedArtifactLists = new Map()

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
      box.dataset.explains = 'specialty'
      box.dataset.status = 'View Special Ability Info'
      const picture = box.querySelector('.specialty-picture')
      showSpecialtyPicture(picture, document, hero, definitions)
      if (picture.hidden) {
        picture.replaceWith(renderLabelledIcon(name))
      }
    }

    function showSecondarySkills(row, hero) {
      const places = row.querySelectorAll('.kingdom-overview__secondary-skills > li')
      for (const [index, skill] of (hero.secondarySkills ?? []).entries()) {
        const described = describeSecondarySkill(skill, definitions)
        const { name, levelName } = described
        const place = places[index]
        place.dataset.explains = 'secondarySkill'
        place.dataset.skillIndex = String(index)
        place.dataset.status = secondarySkillStatusText(described)
        place.append(renderLabelledIcon(name), renderValue(levelName))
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
      row.dataset.heroId = heroId
      portrait.setAttribute('aria-label', name)
      portrait.dataset.status = heroTitle(hero, definitions)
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
      fillArtifactLists(document, row, hero, definitions)
      showArtifactList(row, pickedArtifactLists.get(heroId) ?? FIRST_ARTIFACT_LIST)
      return row
    }

    function heroOfRowAt(target) {
      const { heroId } = target.closest('.kingdom-overview__row').dataset
      return heroById(state.get(), heroId)
    }

    function renderCreaturePopup(slot) {
      const hero = heroOfRowAt(slot)
      const stack = hero.army[[...slot.parentElement.children].indexOf(slot)]
      return renderCreatureWindow(document, describeCreatureWindow({ ...stack, hero, definitions }))
    }

    function closePopup() {
      popup?.remove()
      popup = null
    }

    function renderPopupFor(source) {
      if (explainedPartAt(source)) {
        return renderHeroPartPopup(document, source, heroOfRowAt(source), definitions)
      }
      if (source.dataset.artifact) {
        return renderArtifactPopup(document, source.dataset.artifact, definitions)
      }
      if (source.dataset.help) {
        return renderDescriptionPopup(document, { description: source.dataset.help })
      }
      return source.querySelector('.army-slot__creature') && renderCreaturePopup(source)
    }

    function openPopup(target) {
      closePopup()
      const source = target.closest('[data-explains], [data-artifact], [data-help], .army-slot')
      popup = source && renderPopupFor(source)
      if (!popup) {
        return false
      }
      showCreatureWindowUnder(gameShell, source, popup)
      return true
    }

    const holdPopup = createHoldPopup({
      window: env.window,
      longPressMs: config?.longPressMs ?? DEFAULT_LONG_PRESS_MS,
      open: openPopup,
      close: closePopup
    })

    function showStatus(text) {
      const statusBar = overview?.querySelector('.kingdom-overview__status-bar')
      if (statusBar) {
        statusBar.textContent = text
      }
    }

    function onMouseOver(event) {
      showStatus(statusSourceAt(event.target)?.dataset.status ?? '')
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
      overview.addEventListener('mouseover', onMouseOver)
      overview.addEventListener('mouseleave', () => showStatus(''))
      for (const { type, handler, options } of holdPopup.subscriptionsOn(overview)) {
        overview.addEventListener(type, handler, options)
      }
      gameShell.append(overview)
      overview.focus()
      emit(APP_UI_ADVENTURE_MAP_COVERED, {})
    }

    function removeOverview() {
      holdPopup.release()
      overview?.remove()
      overview = null
      pickedArtifactLists.clear()
    }

    function close() {
      if (overview) {
        removeOverview()
        emit(APP_UI_ADVENTURE_MAP_UNCOVERED, {})
      }
    }

    function selectHero(heroId) {
      emit(APP_COMMAND_HERO_SELECT_REQUESTED, { heroId })
      const tile = heroTile(state.get(), heroId)
      if (tile) {
        emit(APP_COMMAND_CAMERA_CENTER_ON_TILE, { tile })
      }
    }

    function pickArtifactList(button) {
      const row = button.closest('.kingdom-overview__row')
      const listName = button.dataset.showsArtifacts
      pickedArtifactLists.set(row.dataset.heroId, listName)
      showArtifactList(row, listName)
    }

    // The scroll draws the rows anew, so the focus goes back to the arrow for the next Enter.
    function scrollBackpack(arrow) {
      const { direction } = arrow.dataset
      const { heroId } = arrow.closest('.kingdom-overview__row').dataset
      emit(APP_COMMAND_HERO_BACKPACK_SCROLL_REQUESTED, { heroId, direction })
      overview.querySelector(`[data-hero-id="${heroId}"] [data-direction="${direction}"]`)?.focus()
    }

    const clickActions = {
      '.kingdom-overview__close': close,
      '.kingdom-overview__portrait': (portrait) => {
        selectHero(heroOfRowAt(portrait).id)
        emit(APP_UI_HERO_SCREEN_OPEN_REQUESTED, {})
      },
      '[data-shows-artifacts]': pickArtifactList,
      '.kingdom-overview__backpack-arrow': scrollBackpack,
      '.kingdom-overview__spell-book-button': (spellBook) => {
        const { id: heroId } = heroOfRowAt(spellBook)
        selectHero(heroId)
        emit(APP_UI_SPELL_BOOK_OPEN_REQUESTED, { heroId })
      },
      '[data-explains]': (part) =>
        emit(APP_UI_NOTICE_OPENED, describeHeroPartMessage(part, heroOfRowAt(part), definitions))
    }

    function onClick(event) {
      if (!overview?.contains(event.target)) {
        return
      }
      event.stopPropagation()
      for (const [selector, act] of Object.entries(clickActions)) {
        const clicked = event.target.closest(selector)
        if (clicked) {
          act(clicked)
          return
        }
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
        { target: gameShell, type: 'click', handler: onClick },
        ...holdPopup.windowSubscriptions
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
      APP_COMMAND_HERO_BACKPACK_SCROLL_REQUESTED,
      APP_COMMAND_HERO_SELECT_REQUESTED,
      APP_UI_ADVENTURE_MAP_COVERED,
      APP_UI_ADVENTURE_MAP_UNCOVERED,
      APP_UI_HERO_SCREEN_OPEN_REQUESTED,
      APP_UI_NOTICE_OPENED,
      APP_UI_SPELL_BOOK_OPEN_REQUESTED
    ]
  }
)
