import { canDismissStack } from '../../../game/heroes/army-exchange.js'
import { artifactDefinition } from '../../../game/heroes/artifacts.js'
import { combinationQuestionAt } from '../../../game/heroes/combination-artifacts.js'
import { describeCreatureWindow } from '../../../game/heroes/creature-window.js'
import { getHeroArmy } from '../../../game/heroes/hero-army.js'
import { canDismissHero } from '../../../game/heroes/hero-dismissal.js'
import { describeExperience, levelForExperience } from '../../../game/heroes/hero-experience.js'
import { specialtyOf, specialtyResourceOf } from '../../../game/heroes/hero-specialty.js'
import { getHeroLuck, getHeroMorale } from '../../../game/heroes/morale-and-luck.js'
import {
  describePrimarySkill,
  getHeroPrimarySkills,
  PRIMARY_SKILLS
} from '../../../game/heroes/primary-skills.js'
import { describeSecondarySkill } from '../../../game/heroes/secondary-skills.js'
import { hasSpellBook } from '../../../game/heroes/spell-book.js'
import { describeSpellPoints, getHeroSpellPoints } from '../../../game/heroes/spell-points.js'
import { upgradeOfStack } from '../../../game/heroes/state/armies.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import { playerQuests } from '../../../game/heroes/visitable-objects/quests.js'
import {
  heroIdsOf,
  heroTile,
  selectedHeroIdOf,
  viewingPlayer
} from '../../../game/state/queries.js'
import {
  APP_COMMAND_CAMERA_CENTER_ON_TILE,
  APP_COMMAND_HERO_ARTIFACT_COMBINATION_REQUESTED,
  APP_COMMAND_HERO_ARTIFACT_PUT_BACK_REQUESTED,
  APP_COMMAND_HERO_ARTIFACT_PUT_REQUESTED,
  APP_COMMAND_HERO_ARTIFACT_TAKE_REQUESTED,
  APP_COMMAND_HERO_BACKPACK_SCROLL_REQUESTED,
  APP_COMMAND_HERO_DISMISS_REQUESTED,
  APP_COMMAND_HERO_SELECT_REQUESTED,
  APP_COMMAND_HERO_STACK_MOVE_REQUESTED,
  APP_COMMAND_HERO_STACK_SPLIT_REQUESTED,
  APP_COMMAND_STACK_DISMISS_REQUESTED,
  APP_COMMAND_STACK_UPGRADE_REQUESTED,
  APP_FACT_ENTITY_REMOVED,
  APP_FACT_HERO_ARMY_CHANGED,
  APP_FACT_HERO_ARTIFACTS_CHANGED,
  APP_FACT_HERO_SELECTED,
  APP_FACT_WORLD_READY,
  APP_UI_ADVENTURE_MAP_COVERED,
  APP_UI_ADVENTURE_MAP_UNCOVERED,
  APP_UI_ADVENTURE_SPELL_PICKED,
  APP_UI_HERO_SCREEN_OPEN_REQUESTED,
  APP_UI_NOTICE_OPENED,
  APP_UI_QUEST_LOG_OPEN_REQUESTED,
  APP_UI_QUEST_LOG_PLACE_PICKED,
  APP_UI_SELECTED_HERO_CLICKED,
  APP_UI_SPELL_BOOK_OPEN_REQUESTED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import { createArmyRearranging } from '../presentation/army-rearranging.js'
import {
  createHeldArtifactPicture,
  placeOfArtifactFrame,
  renderArtifactPicture,
  renderDescriptionPopup,
  showArtifactFrames
} from '../presentation/artifacts.js'
import {
  openCreatureDialog,
  renderCreatureWindow,
  showCreatureWindowUnder
} from '../presentation/creature-window.js'
import { renderArmyStack } from '../presentation/hero-box.js'
import { renderMoraleOrLuckPopup, showMoraleOrLuck } from '../presentation/morale-and-luck.js'
import { renderPrimarySkillPopupPicture } from '../presentation/primary-skill-icons.js'
import { getResourceSpriteStyle } from '../presentation/resource-sprites.js'
import {
  renderSecondarySkillIcon,
  secondarySkillStatusText
} from '../presentation/secondary-skill-icon.js'

const DEFAULT_HERO_NAME = 'Hero'
const SELECT_TEXT = { hero: 'Select %s' }
const SPLIT_TEXT = 'Split %s'
const DISMISS_HELP = 'Click to dismiss this hero'
const ARTIFACT_PICTURE = 'hero-screen__artifact-picture'

function statusSourceAt(target) {
  return target?.closest?.('[data-status]') ?? null
}

function armySlotAt(target) {
  return target?.closest?.('.hero-screen__army > .army-slot') ?? null
}

function secondarySkillAt(target) {
  return target?.closest?.('.hero-screen__secondary-skill[data-skill-index]') ?? null
}

function moraleOrLuckAt(target) {
  return target?.closest?.('[data-morale-luck]') ?? null
}

function artifactFrameAt(target) {
  return (
    target?.closest?.('[data-artifact-slot]') ??
    target?.closest?.('.hero-screen__backpack-slots > li') ??
    null
  )
}

function artifactAt(target) {
  return target?.closest?.('[data-artifact]') ?? null
}

function spellPointsAt(target) {
  return target?.closest?.('[data-spell-points]') ?? null
}

function occupiedArmySlotAt(target) {
  const slot = armySlotAt(target)
  return slot?.querySelector('.army-slot__creature') ? slot : null
}

function dismissButtonAt(target) {
  return target?.closest?.('.hero-screen__dismiss') ?? null
}

function primarySkillAt(target) {
  return target?.closest?.('.hero-screen__primary-skill') ?? null
}

function experienceAt(target) {
  return target?.closest?.('.hero-screen__experience') ?? null
}

function specialtyAt(target) {
  return target?.closest?.('.hero-screen__specialty') ?? null
}

function popupSourceAt(target) {
  return (
    occupiedArmySlotAt(target) ??
    specialtyAt(target) ??
    primarySkillAt(target) ??
    experienceAt(target) ??
    secondarySkillAt(target) ??
    moraleOrLuckAt(target) ??
    spellPointsAt(target) ??
    artifactAt(target) ??
    dismissButtonAt(target)
  )
}

function heroInListAt(target) {
  return target?.closest?.('.hero-screen__hero[data-hero-id]') ?? null
}

function renderSecondarySkill(slot, document, skill) {
  const level = document.createElement('span')
  level.className = 'hero-screen__secondary-skill-level'
  level.textContent = skill.levelName
  const name = document.createElement('span')
  name.className = 'hero-screen__secondary-skill-name'
  name.textContent = skill.name
  slot.replaceChildren(renderSecondarySkillIcon(document, skill), level, ' ', name)
  slot.dataset.status = secondarySkillStatusText(skill)
}

export const registerHeroScreenViewModule = defineModule(
  ({ emit, env, state }) => {
    const document = env.document
    const gameShell = document?.querySelector('.game-shell')
    let heroScreen = null
    let rearranging = null
    let popup = null
    let creatureDialog = null
    const heldPicture = createHeldArtifactPicture({
      document,
      className: `${ARTIFACT_PICTURE} hero-screen__held-artifact`
    })
    let definitions = {}
    let entities = []
    let isMapCovered = false
    // Whether this screen covered the map, so closing it uncovers only what it covered: over the
    // town screen, the map stays covered.
    let coversMap = false
    let shownHeroId = null

    function selectedHero() {
      return heroById(state.get(), selectedHeroIdOf(state.get(), viewingPlayer(state.get())))
    }

    function fillHeroScreen() {
      const hero = selectedHero()
      shownHeroId = hero?.id ?? null
      const heroName = hero?.name ?? DEFAULT_HERO_NAME
      const heroClass = definitions?.heroClasses?.[hero?.heroClass]
      const portrait = heroScreen.querySelector('.hero-screen__portrait')
      portrait.setAttribute('aria-label', heroName)
      portrait.textContent = heroName.charAt(0)
      const heroTitle = heroClass ? `${heroName} the ${heroClass.name}` : heroName
      portrait.dataset.status = heroTitle
      showDismissButton(hero, heroTitle)
      showQuestLogButton()
      showHeroList(hero?.id)
      heroScreen.querySelector('.hero-screen__name').textContent = heroName
      heroScreen.querySelector('.hero-screen__level').textContent =
        `Level ${levelForExperience(hero?.experience ?? 0)} ${heroClass?.name ?? ''}`.trim()

      showPrimarySkills(hero)
      heroScreen.querySelector('.hero-screen__experience .hero-screen__box-value').textContent =
        String(hero?.experience ?? 0)
      showSpecialty(hero)

      showSecondarySkills(hero)
      showArtifacts(hero)
      showSpellPoints(hero)
      showSpellBook(hero)
      showArmy()
    }

    function showDismissButton(hero, heroTitle) {
      const button = heroScreen.querySelector('.hero-screen__dismiss')
      button.disabled = !canDismissHero(state.get(), hero?.id)
      if (button.disabled) {
        delete button.dataset.status
      } else {
        button.dataset.status = `Dismiss ${heroTitle}`
      }
    }

    function showQuestLogButton() {
      const button = heroScreen.querySelector('.hero-screen__quest-log')
      button.disabled = playerQuests(state.get(), entities, definitions).length === 0
      if (button.disabled) {
        delete button.dataset.status
      } else {
        button.dataset.status = 'View Quest Log'
      }
    }

    function renderHeroInList(heroId, shownHeroId) {
      const name = heroById(state.get(), heroId)?.name ?? DEFAULT_HERO_NAME
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'hero-screen__hero'
      button.dataset.heroId = heroId
      button.setAttribute('aria-label', name)
      if (heroId === shownHeroId) {
        button.setAttribute('aria-current', 'true')
      }
      button.textContent = name.charAt(0)
      return button
    }

    function showHeroList(shownHeroId) {
      const heroIds = heroIdsOf(state.get(), viewingPlayer(state.get()))
      heroScreen.querySelectorAll('.hero-screen__heroes > li').forEach((place, index) => {
        const heroId = heroIds[index]
        place.replaceChildren(...(heroId ? [renderHeroInList(heroId, shownHeroId)] : []))
      })
    }

    function switchToHero(heroId) {
      if (heroId === selectedHero()?.id) {
        return
      }
      closePopup()
      closeStackDialog()
      if (selectedHero()?.artifacts?.held) {
        emit(APP_COMMAND_HERO_ARTIFACT_PUT_BACK_REQUESTED, {})
      }
      emit(APP_COMMAND_HERO_SELECT_REQUESTED, { heroId })
      const tile = heroTile(state.get(), heroId)
      if (tile) {
        emit(APP_COMMAND_CAMERA_CENTER_ON_TILE, { tile })
      }
    }

    function showSpellBook(hero) {
      const frame = heroScreen.querySelector('.hero-screen__spell-book')
      frame.replaceChildren()
      if (hasSpellBook(hero)) {
        const picture = document.createElement('div')
        picture.className = `${ARTIFACT_PICTURE} hero-screen__spell-book-picture`
        picture.setAttribute('role', 'img')
        picture.setAttribute('aria-label', 'Spell Book')
        frame.append(picture)
      }
    }

    function showSpellPoints(hero) {
      const { value, max } = getHeroSpellPoints({ entity: hero, definitions })
      heroScreen.querySelector('.hero-screen__spell-points .hero-screen__box-value').textContent =
        `${value}/${max}`
    }

    function showPrimarySkills(hero) {
      for (const { key, value } of getHeroPrimarySkills({ entity: hero, definitions })) {
        heroScreen.querySelector(`[data-skill="${key}"] .hero-screen__skill-value`).textContent =
          String(value)
      }
    }

    function showArtifacts(hero) {
      const held = hero?.artifacts?.held
      showArtifactFrames({
        slotFrames: heroScreen.querySelectorAll('[data-artifact-slot]'),
        backpackFrames: heroScreen.querySelectorAll('.hero-screen__backpack-slots > li'),
        artifacts: hero?.artifacts,
        held,
        definitions,
        renderPicture: (artifact) => renderArtifactPicture(document, artifact, ARTIFACT_PICTURE)
      })
      heldPicture.show(
        heroScreen.querySelector('.hero-screen__window'),
        artifactDefinition(held, definitions)
      )
    }

    function clickArtifactFrame(frame) {
      const place = placeOfArtifactFrame(frame)
      emit(
        selectedHero()?.artifacts?.held
          ? APP_COMMAND_HERO_ARTIFACT_PUT_REQUESTED
          : APP_COMMAND_HERO_ARTIFACT_TAKE_REQUESTED,
        { place }
      )
    }

    const describeMoraleOrLuck = {
      morale: (hero) => getHeroMorale({ entity: hero, definitions }),
      luck: (hero) => getHeroLuck({ entity: hero, definitions })
    }

    function showMoraleAndLuck() {
      const hero = selectedHero()
      for (const kind of ['morale', 'luck']) {
        showMoraleOrLuck(
          heroScreen.querySelector(`.hero-screen__${kind}`),
          document,
          kind,
          describeMoraleOrLuck[kind](hero)
        )
      }
    }

    function describedSkills(hero) {
      return (hero?.secondarySkills ?? []).map((skill) =>
        describeSecondarySkill(skill, definitions)
      )
    }

    function showSecondarySkills(hero) {
      const skills = describedSkills(hero)
      heroScreen.querySelectorAll('.hero-screen__secondary-skill').forEach((slot, index) => {
        if (skills[index]) {
          slot.dataset.skillIndex = String(index)
          renderSecondarySkill(slot, document, skills[index])
          return
        }
        delete slot.dataset.skillIndex
        delete slot.dataset.status
        slot.replaceChildren()
      })
    }

    function renderPrimarySkillPopup(key) {
      const { name } = PRIMARY_SKILLS.find((skill) => skill.key === key)
      const { title, description } = describePrimarySkill(key)
      return renderDescriptionPopup(document, {
        title,
        description,
        picture: renderPrimarySkillPopupPicture(document, key, name)
      })
    }

    function describeBox(source) {
      if (specialtyAt(source)) {
        return describeSpecialty(selectedHero())
      }
      if (experienceAt(source)) {
        return describeExperience(selectedHero()?.experience ?? 0)
      }
      return null
    }

    function renderPopupFor(source) {
      if (armySlotAt(source)) {
        const hero = selectedHero()
        const slots = [...source.parentElement.children]
        const stack = hero?.army?.[slots.indexOf(source)]
        return renderCreatureWindow(
          document,
          describeCreatureWindow({ ...stack, hero, definitions })
        )
      }
      if (primarySkillAt(source)) {
        return renderPrimarySkillPopup(source.dataset.skill)
      }
      const boxDescription = describeBox(source)
      if (boxDescription) {
        return renderDescriptionPopup(document, boxDescription)
      }
      const kind = source.dataset.moraleLuck
      if (kind) {
        return renderMoraleOrLuckPopup(document, describeMoraleOrLuck[kind](selectedHero()))
      }
      if (spellPointsAt(source)) {
        const hero = selectedHero()
        return renderDescriptionPopup(
          document,
          describeSpellPoints({
            name: hero?.name ?? DEFAULT_HERO_NAME,
            ...getHeroSpellPoints({ entity: hero, definitions })
          })
        )
      }
      const artifact = artifactDefinition(source.dataset.artifact, definitions)
      if (artifact) {
        return renderDescriptionPopup(document, {
          title: artifact.name,
          description: artifact.description
        })
      }
      const skill = describedSkills(selectedHero())[Number(source.dataset.skillIndex)]
      return renderDescriptionPopup(document, skill)
    }

    // Right-clicking an artifact that can be assembled or taken apart asks instead.
    function askAboutCombination(source) {
      if (!source.dataset.artifact) {
        return false
      }
      const hero = selectedHero()
      const place = placeOfArtifactFrame(source)
      if (!combinationQuestionAt(hero?.artifacts, place, definitions)) {
        return false
      }
      emit(APP_COMMAND_HERO_ARTIFACT_COMBINATION_REQUESTED, { heroId: hero.id, place })
      return true
    }

    function openPopup(source) {
      closePopup()
      if (askAboutCombination(source)) {
        return
      }
      popup = dismissButtonAt(source)
        ? renderDescriptionPopup(document, { description: DISMISS_HELP })
        : renderPopupFor(source)
      if (armySlotAt(source)) {
        showCreatureWindowUnder(gameShell, source, popup)
        return
      }
      gameShell.append(popup)

      const sourceBox = source.getBoundingClientRect()
      const { width } = popup.getBoundingClientRect()
      popup.style.left = `${Math.max(0, sourceBox.left + sourceBox.width / 2 - width / 2)}px`
      popup.style.top = `${sourceBox.bottom}px`
    }

    function closePopup() {
      popup?.remove()
      popup = null
    }

    function upgradeButtonOf(request) {
      const upgrade = upgradeOfStack(state.get(), request, definitions)
      return (
        upgrade && {
          name: upgrade.name,
          onUpgrade: () => emit(APP_COMMAND_STACK_UPGRADE_REQUESTED, request)
        }
      )
    }

    function openStackDialog({ slot }) {
      const hero = selectedHero()
      const stack = hero?.army?.[slot]
      if (!stack) {
        return
      }
      creatureDialog = openCreatureDialog({
        document,
        container: gameShell,
        view: describeCreatureWindow({ ...stack, hero, definitions }),
        onDismiss: canDismissStack(hero.army, { isHero: true })
          ? () => emit(APP_COMMAND_STACK_DISMISS_REQUESTED, { heroId: hero.id, slot })
          : null,
        upgrade: upgradeButtonOf({ heroId: hero.id, slot }),
        onClose: () => heroScreen?.focus()
      })
    }

    function closeStackDialog() {
      creatureDialog?.close()
      creatureDialog = null
    }

    function showArmy() {
      const army = getHeroArmy({ entity: selectedHero(), definitions })
      heroScreen.querySelectorAll('.hero-screen__army .army-slot').forEach((slot, index) => {
        const stack = army[index]
        slot.replaceChildren(...(stack ? [renderArmyStack(document, stack)] : []))
      })
      rearranging.showArmies({ hero: army })
      showMoraleAndLuck()
    }

    function openHeroScreen() {
      if (!gameShell || heroScreen) {
        return
      }

      heroScreen = document
        .getElementById('hero-screen-template')
        .content.firstElementChild.cloneNode(true)
      rearranging = createArmyRearranging({
        document,
        container: heroScreen,
        slotLists: heroScreen.querySelectorAll('.hero-screen__army'),
        splitButton: heroScreen.querySelector('.hero-screen__split'),
        splitText: SPLIT_TEXT,
        selectText: SELECT_TEXT,
        showStatus,
        onMove: (move) => emit(APP_COMMAND_HERO_STACK_MOVE_REQUESTED, move),
        onSplit: (split) => emit(APP_COMMAND_HERO_STACK_SPLIT_REQUESTED, split),
        onView: openStackDialog
      })
      fillHeroScreen()
      gameShell.append(heroScreen)
      // The dialog takes the focus, so Enter closes it rather than pressing the button that opened it.
      heroScreen.focus()
      if (!isMapCovered) {
        coversMap = true
        emit(APP_UI_ADVENTURE_MAP_COVERED, {})
      }
    }

    function closeHeroScreen() {
      if (!heroScreen) {
        return
      }

      closePopup()
      closeStackDialog()
      if (selectedHero()?.artifacts?.held) {
        emit(APP_COMMAND_HERO_ARTIFACT_PUT_BACK_REQUESTED, {})
      }
      heroScreen.remove()
      heroScreen = null
      heldPicture.forget()
      rearranging = null
      if (coversMap) {
        coversMap = false
        emit(APP_UI_ADVENTURE_MAP_UNCOVERED, {})
      }
    }

    function specialtyCreatureName(hero) {
      const creature = specialtyOf(hero, definitions)?.creature
      return creature ? (definitions?.monsters?.[creature]?.name ?? null) : null
    }

    function specialtySkillName(hero) {
      const skill = specialtyOf(hero, definitions)?.secondarySkill
      return skill ? (definitions?.secondarySkills?.[skill]?.name ?? null) : null
    }

    function renderSkillPicture(skillName) {
      const picture = renderSecondarySkillIcon(document, { name: skillName })
      picture.setAttribute('role', 'img')
      picture.setAttribute('aria-label', skillName)
      return picture
    }

    function specialtyPopupPicture(hero) {
      const creatureName = specialtyCreatureName(hero)
      if (creatureName) {
        const picture = document.createElement('div')
        picture.className = 'army-slot info-popup__creature'
        picture.append(renderArmyStack(document, { name: creatureName }))
        return picture
      }
      const skillName = specialtySkillName(hero)
      return skillName ? renderSkillPicture(skillName) : undefined
    }

    function describeSpecialty(hero) {
      const specialty = specialtyOf(hero, definitions)
      const picture = specialtyPopupPicture(hero)
      return {
        title: specialty?.name,
        description: specialty?.description ?? '',
        ...(picture ? { picture } : {})
      }
    }

    function showSpecialtyCreature(picture, hero) {
      const creatureName = specialtyCreatureName(hero)
      picture.replaceChildren()
      if (creatureName) {
        picture.append(renderArmyStack(document, { name: creatureName }))
        picture.firstChild.removeAttribute('role')
      }
      return creatureName
    }

    function showSpecialtySkill(picture, hero) {
      const skillName = specialtySkillName(hero)
      if (skillName) {
        const icon = renderSecondarySkillIcon(document, { name: skillName })
        picture.append(icon)
      }
      return skillName
    }

    function showSpecialty(hero) {
      heroScreen.querySelector('.hero-screen__specialty .hero-screen__box-value').textContent =
        specialtyOf(hero, definitions)?.name ?? ''
      const picture = heroScreen.querySelector('.hero-screen__specialty-picture')
      const creatureName = showSpecialtyCreature(picture, hero)
      const skillName = creatureName ? null : showSpecialtySkill(picture, hero)
      picture.classList.toggle('hero-screen__specialty-picture--creature', Boolean(creatureName))
      picture.classList.toggle('hero-screen__specialty-picture--skill', Boolean(skillName))
      if (creatureName || skillName) {
        picture.hidden = false
        picture.setAttribute('aria-label', creatureName ?? skillName)
        picture.style.backgroundImage = ''
        return
      }
      const resource = specialtyResourceOf(hero, definitions)
      picture.hidden = !resource
      picture.setAttribute('aria-label', definitions?.resources?.[resource]?.name ?? resource ?? '')
      const image = resource ? getResourceSpriteStyle(resource).backgroundImage : null
      picture.style.backgroundImage = image ? `url("${image}")` : ''
    }

    function showSpecialtyMessage() {
      const specialty = specialtyOf(selectedHero(), definitions)
      if (specialty) {
        emit(APP_UI_NOTICE_OPENED, { title: null, message: specialty.description })
      }
    }

    function clickControl(target) {
      if (target.closest('.hero-screen__spell-book')) {
        emit(APP_UI_SPELL_BOOK_OPEN_REQUESTED, { heroId: selectedHero()?.id })
        return true
      }

      if (target.closest('.hero-screen__quest-log')) {
        emit(APP_UI_QUEST_LOG_OPEN_REQUESTED, { showsPlaces: coversMap })
        return true
      }

      const heroInList = heroInListAt(target)
      if (heroInList) {
        switchToHero(heroInList.dataset.heroId)
        return true
      }

      if (specialtyAt(target)) {
        showSpecialtyMessage()
        return true
      }

      if (dismissButtonAt(target)) {
        emit(APP_COMMAND_HERO_DISMISS_REQUESTED, { heroId: selectedHero()?.id })
        return true
      }

      if (target.closest('.hero-screen__split')) {
        rearranging.toggleSplitMode()
        return true
      }

      const backpackArrow = target.closest('.hero-screen__backpack-arrow')
      if (backpackArrow) {
        emit(APP_COMMAND_HERO_BACKPACK_SCROLL_REQUESTED, {
          direction: backpackArrow.dataset.direction
        })
        return true
      }
      return false
    }

    function showStatus(text) {
      heroScreen.querySelector('.hero-screen__status-bar').textContent = text
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            definitions = event.detail.definitions
            entities = event.detail.scenario.entities
          }
        },
        {
          type: APP_FACT_HERO_ARMY_CHANGED,
          handler: () => {
            if (heroScreen) {
              closeStackDialog()
              showArmy()
            }
          }
        },
        {
          type: APP_FACT_HERO_ARTIFACTS_CHANGED,
          handler: () => {
            if (heroScreen) {
              const hero = selectedHero()
              showArtifacts(hero)
              showPrimarySkills(hero)
              showSpellPoints(hero)
              showSpellBook(hero)
            }
          }
        },
        {
          type: APP_FACT_ENTITY_REMOVED,
          handler: ({ detail: { entityId } }) => {
            if (heroScreen && entityId === shownHeroId) {
              closeHeroScreen()
            }
          }
        },
        {
          type: APP_FACT_HERO_SELECTED,
          handler: () => {
            if (heroScreen) {
              fillHeroScreen()
            }
          }
        },
        {
          type: APP_UI_ADVENTURE_MAP_COVERED,
          handler: () => {
            isMapCovered = true
          }
        },
        {
          type: APP_UI_ADVENTURE_MAP_UNCOVERED,
          handler: () => {
            isMapCovered = false
          }
        },
        { type: APP_UI_SELECTED_HERO_CLICKED, handler: openHeroScreen },
        { type: APP_UI_HERO_SCREEN_OPEN_REQUESTED, handler: openHeroScreen },
        { type: APP_UI_ADVENTURE_SPELL_PICKED, handler: closeHeroScreen },
        { type: APP_UI_QUEST_LOG_PLACE_PICKED, handler: closeHeroScreen }
      ],
      domSubscriptions: [
        {
          target: gameShell,
          type: 'click',
          handler: (event) => {
            if (!heroScreen?.contains(event.target)) {
              return
            }

            event.stopPropagation()
            if (event.target.closest('.hero-screen__close')) {
              closeHeroScreen()
              return
            }

            if (clickControl(event.target)) {
              return
            }

            const artifactFrame = artifactFrameAt(event.target)
            if (artifactFrame) {
              clickArtifactFrame(artifactFrame)
              return
            }

            const armySlot = armySlotAt(event.target)
            if (armySlot) {
              rearranging.clickSlot(armySlot, event)
            }
          }
        },
        {
          target: gameShell,
          type: 'pointermove',
          handler: (event) => {
            heldPicture.follow(event)
          }
        },
        {
          target: gameShell,
          type: 'pointerdown',
          handler: (event) => {
            const source = popupSourceAt(event.target)
            if (heroScreen?.contains(source) && event.button === 2) {
              openPopup(source)
            }
          }
        },
        {
          target: gameShell,
          type: 'contextmenu',
          handler: (event) => {
            if (heroScreen?.contains(popupSourceAt(event.target))) {
              event.preventDefault()
            }
          }
        },
        { target: env.window, type: 'pointerup', handler: closePopup },
        { target: env.window, type: 'pointercancel', handler: closePopup },
        {
          target: gameShell,
          type: 'mouseover',
          handler: (event) => {
            if (!heroScreen?.contains(event.target)) {
              return
            }

            const slot = armySlotAt(event.target)
            if (slot) {
              rearranging.hoverSlot(slot)
              return
            }
            showStatus(statusSourceAt(event.target)?.dataset.status ?? '')
          }
        },
        {
          target: gameShell,
          type: 'mouseout',
          handler: (event) => {
            const slot = armySlotAt(event.target)
            if (heroScreen?.contains(slot) && armySlotAt(event.relatedTarget) !== slot) {
              rearranging.leaveSlot()
            }
            const source = statusSourceAt(event.target)
            if (heroScreen?.contains(source) && statusSourceAt(event.relatedTarget) !== source) {
              showStatus('')
            }
          }
        }
      ],
      dispose: () => {
        closePopup()
        closeStackDialog()
        heroScreen?.remove()
        heroScreen = null
        heldPicture.forget()
        rearranging = null
      }
    }
  },
  {
    id: 'hero-screen-view',
    phase: 'view',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_FACT_ENTITY_REMOVED,
      APP_FACT_HERO_ARMY_CHANGED,
      APP_FACT_HERO_ARTIFACTS_CHANGED,
      APP_FACT_HERO_SELECTED,
      APP_UI_ADVENTURE_MAP_COVERED,
      APP_UI_ADVENTURE_MAP_UNCOVERED,
      APP_UI_ADVENTURE_SPELL_PICKED,
      APP_UI_QUEST_LOG_PLACE_PICKED,
      APP_UI_SELECTED_HERO_CLICKED,
      APP_UI_HERO_SCREEN_OPEN_REQUESTED
    ],
    produces: [
      APP_UI_QUEST_LOG_OPEN_REQUESTED,
      APP_COMMAND_CAMERA_CENTER_ON_TILE,
      APP_COMMAND_HERO_ARTIFACT_COMBINATION_REQUESTED,
      APP_COMMAND_HERO_ARTIFACT_TAKE_REQUESTED,
      APP_COMMAND_HERO_ARTIFACT_PUT_REQUESTED,
      APP_COMMAND_HERO_ARTIFACT_PUT_BACK_REQUESTED,
      APP_COMMAND_HERO_BACKPACK_SCROLL_REQUESTED,
      APP_COMMAND_HERO_DISMISS_REQUESTED,
      APP_COMMAND_HERO_SELECT_REQUESTED,
      APP_COMMAND_HERO_STACK_MOVE_REQUESTED,
      APP_COMMAND_HERO_STACK_SPLIT_REQUESTED,
      APP_COMMAND_STACK_DISMISS_REQUESTED,
      APP_COMMAND_STACK_UPGRADE_REQUESTED,
      APP_UI_ADVENTURE_MAP_COVERED,
      APP_UI_ADVENTURE_MAP_UNCOVERED,
      APP_UI_SPELL_BOOK_OPEN_REQUESTED,
      APP_UI_NOTICE_OPENED
    ]
  }
)
