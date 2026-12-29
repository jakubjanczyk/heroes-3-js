import {
  describeStack,
  getGarrison,
  getGarrisonSeenWithTaverns,
  getHeroArmy,
  getHeroArmyBySize
} from '../../../game/heroes/hero-army.js'
import { describeGuardedBy, getInfoPopupLines } from '../../../game/heroes/info-popup-text.js'
import { getHeroLuck, getHeroMorale } from '../../../game/heroes/morale-and-luck.js'
import { getHeroPrimarySkills } from '../../../game/heroes/primary-skills.js'
import { getHeroSpellPoints } from '../../../game/heroes/spell-points.js'
import {
  drawnMineIncome,
  flaggedObjectOwner,
  garrisonOwner,
  stationedArmy,
  visitableValues
} from '../../../game/heroes/state/map-objects.js'
import { refugeesAt } from '../../../game/heroes/state/refugee-camps.js'
import { builtIn, isViewingPlayersTown, tavernCountOf } from '../../../game/heroes/state/towns.js'
import { universitySkillsOf } from '../../../game/heroes/state/universities.js'
import { capitalize, getEntityName } from '../../../game/heroes/status-bar-text.js'
import { describeTownBox, townBuildingsCatalogue } from '../../../game/heroes/town-buildings.js'
import { seenThroughVisions } from '../../../game/heroes/visions.js'
import { withQuestGiverName } from '../../../game/heroes/visitable-objects/quests.js'
import { visitedText } from '../../../game/heroes/visitable-objects/visits.js'
import { heroOwner, isTileExplored, viewingPlayer } from '../../../game/state/queries.js'
import {
  APP_FACT_WORLD_READY,
  APP_UI_TILE_INFO_DISMISSED,
  APP_UI_TILE_INFO_REQUESTED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import { APP_UI_OBJECT_INFO_DISMISSED, APP_UI_OBJECT_INFO_REQUESTED } from '../events.js'
import { createMapObjects } from '../map-objects.js'
import { addCreatureArt } from '../presentation/creature-art.js'
import { renderGarrisonBox } from '../presentation/garrison-box.js'
import { renderHeroBox } from '../presentation/hero-box.js'
import { renderTownBox } from '../presentation/town-box.js'

const SCREEN_MARGIN_PX = 8
const UNCHARTED_TERRITORY = 'Uncharted Territory'
// Keeps a popup opened by a finger clear of the fingertip.
const FINGER_GAP_PX = 48

function isSafeLink(url) {
  return typeof url === 'string' && url.startsWith('https://')
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

// The right-click popup: shows what is on a tile while the right button (or a finger
// on a long press) is held, and closes on release.
export const registerInfoPopupModule = defineModule(
  ({ env, state }) => {
    const document = env.document
    const host = document.querySelector('.game-shell') ?? document.body
    const mapObjects = createMapObjects(state)

    let definitions = {}
    let popup = null

    function close() {
      popup?.remove()
      popup = null
    }

    // Centred on the mouse; above a finger so the finger does not cover it.
    function place({ clientX, clientY, pointerType }) {
      const { width, height } = popup.getBoundingClientRect()
      const isTouch = pointerType === 'touch'
      let top = isTouch ? clientY - height - FINGER_GAP_PX : clientY - height / 2
      if (isTouch && top < SCREEN_MARGIN_PX) {
        top = clientY + FINGER_GAP_PX
      }
      const left = clientX - width / 2

      const window = env.window
      popup.style.left = `${clamp(left, SCREEN_MARGIN_PX, window.innerWidth - width - SCREEN_MARGIN_PX)}px`
      popup.style.top = `${clamp(top, SCREEN_MARGIN_PX, window.innerHeight - height - SCREEN_MARGIN_PX)}px`
    }

    function universitySkillNamesOf(entity) {
      const skills =
        entity?.kind === 'UNIVERSITY' ? universitySkillsOf(state.get(), entity.id) : null
      return skills?.map((skill) => definitions.secondarySkills?.[skill]?.name ?? skill) ?? null
    }

    function drawnResourceNameOf(entity) {
      const income = entity && drawnMineIncome(state.get(), entity.id)
      return income ? (definitions.resources?.[income.resource]?.name ?? null) : null
    }

    function guardedByTextOf(entity) {
      if (entity?.kind !== 'MINE') {
        return null
      }
      const { army, owner } = stationedArmy(state.get(), entity.id)
      return describeGuardedBy({
        army,
        definitions,
        exactCount: owner === viewingPlayer(state.get())
      })
    }

    function refugeesOf(entity) {
      const refugees = entity && refugeesAt(state.get(), entity.id)
      return refugees?.available
        ? describeStack({ creature: refugees.creature, count: refugees.available }, definitions)
        : null
    }

    function describeOwnHero(entity) {
      return {
        name: getEntityName({ entity, definitions }),
        skills: getHeroPrimarySkills({ entity, definitions }),
        morale: getHeroMorale({ entity, definitions }),
        luck: getHeroLuck({ entity, definitions }),
        spellPoints: getHeroSpellPoints({ entity, definitions }).value,
        army: getHeroArmy({ entity, definitions })
      }
    }

    function describeEnemyHero(entity) {
      return {
        name: getEntityName({ entity, definitions }),
        army: getHeroArmyBySize({ entity, definitions })
      }
    }

    // A hero gets the same box as the info box; another player's hero shows less, unless Visions reach it.
    function fillHeroBox(entity) {
      popup.classList.add('info-popup--hero')
      const box = document.createElement('div')
      const seesAll =
        heroOwner(state.get(), entity.id) === viewingPlayer(state.get()) ||
        seenThroughVisions(state.get(), entity, definitions)
      renderHeroBox(box, document, seesAll ? describeOwnHero(entity) : describeEnemyHero(entity))
      popup.appendChild(box)
    }

    function garrisonSeenWithPlayersTaverns(entity) {
      const taverns = tavernCountOf(state.get(), viewingPlayer(state.get()))
      return getGarrisonSeenWithTaverns({ entity, definitions, taverns })
    }

    function describeTown(entity) {
      const { hall, fort, goldIncome } = describeTownBox({
        catalogue: townBuildingsCatalogue(definitions, entity.type),
        built: builtIn(state.get(), entity.id)
      })
      const name = getEntityName({ entity, definitions })
      if (
        isViewingPlayersTown(state.get(), entity.id) ||
        seenThroughVisions(state.get(), entity, definitions)
      ) {
        return { name, hall, fort, goldIncome, garrison: getGarrison({ entity, definitions }) }
      }
      return { name, fort, garrison: garrisonSeenWithPlayersTaverns(entity) }
    }

    // The player's own town gets the same box as the info box; any other town shows less.
    function fillTownBox(entity) {
      popup.classList.add('info-popup--town')
      const box = document.createElement('div')
      renderTownBox(box, document, describeTown(entity))
      popup.appendChild(box)
    }

    function fillGarrisonBox(entity) {
      popup.classList.add('info-popup--garrison')
      const box = document.createElement('div')
      const isOwn = garrisonOwner(state.get(), entity.id) === viewingPlayer(state.get())
      renderGarrisonBox(box, document, {
        name: getEntityName({ entity, definitions }),
        garrison: isOwn
          ? getGarrison({ entity, definitions })
          : garrisonSeenWithPlayersTaverns(entity)
      })
      popup.appendChild(box)
      fillMetadata(entity.metadata ?? {})
    }

    function fillLine(text) {
      const line = document.createElement('p')
      line.className = 'info-popup__line'
      line.textContent = text
      popup.appendChild(line)
    }

    function fillLines(entity, tile) {
      if (entity?.kind === 'MONSTER') {
        const picture = document.createElement('div')
        picture.className = 'info-popup__picture entity--monster'
        picture.setAttribute('role', 'img')
        picture.setAttribute('aria-label', getEntityName({ entity, definitions }))
        addCreatureArt(document, picture, entity.type)
        popup.appendChild(picture)
      }

      const owner = entity && flaggedObjectOwner(state.get(), entity.id)
      const lines = getInfoPopupLines({
        entity: withQuestGiverName(state.get(), entity, definitions),
        ground: mapObjects.getGroundAt(tile),
        definitions,
        ownerColorName: owner ? capitalize(owner) : null,
        drawnResourceName: drawnResourceNameOf(entity),
        visitedText: visitedText(state.get(), entity, definitions),
        values: entity ? visitableValues(state.get(), entity.id) : {},
        exactCount: seenThroughVisions(state.get(), entity, definitions),
        universitySkillNames: universitySkillNamesOf(entity),
        refugees: refugeesOf(entity),
        guardedByText: guardedByTextOf(entity)
      })
      for (const line of lines) {
        fillLine(line)
      }
      if (entity?.metadata) {
        fillMetadata(entity.metadata)
      }
    }

    function fillPicture(src, alt) {
      const picture = document.createElement('img')
      picture.className = 'info-popup__image'
      picture.src = src
      picture.alt = alt ?? ''
      popup.appendChild(picture)
    }

    function fillLinks(links) {
      const list = document.createElement('div')
      list.className = 'info-popup__links'
      for (const { label, url } of links.filter(({ url }) => isSafeLink(url))) {
        const link = document.createElement('a')
        link.href = url
        link.target = '_blank'
        link.rel = 'noopener noreferrer'
        link.textContent = label
        list.appendChild(link)
      }
      popup.appendChild(list)
    }

    function fillMetadata({ title, description, image, links = [] }) {
      if (image && isSafeLink(image)) {
        fillPicture(image, title)
      }
      for (const text of [title, description].filter(Boolean)) {
        fillLine(text)
      }
      if (links.length > 0) {
        fillLinks(links)
      }
    }

    function fill(entity, tile) {
      if (entity?.kind === 'HERO') {
        fillHeroBox(entity)
      } else if (entity?.kind === 'TOWN') {
        fillTownBox(entity)
      } else if (entity?.kind === 'GARRISON') {
        fillGarrisonBox(entity)
      } else {
        fillLines(entity, tile)
      }
    }

    function show(fillPopup, pointer) {
      close()
      popup = document.createElement('div')
      popup.className = 'info-popup message-box'
      popup.setAttribute('role', 'tooltip')
      fillPopup()
      host.appendChild(popup)
      place(pointer ?? {})
    }

    function openForTile(tile, pointer) {
      show(() => {
        if (isTileExplored(state.get(), viewingPlayer(state.get()), tile)) {
          fill(mapObjects.getEntityAt(tile), tile)
        } else {
          fillLine(UNCHARTED_TERRITORY)
        }
      }, pointer)
    }

    function openForObject(entityId, pointer) {
      const entity = mapObjects.getEntityById(entityId)
      if (entity) {
        show(() => fill(entity, entity.tile), pointer)
      }
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            mapObjects.onWorldReady(event.detail)
            definitions = event.detail.definitions
            close()
          }
        },
        {
          type: APP_UI_TILE_INFO_REQUESTED,
          handler: (event) => {
            openForTile(event.detail.tile, event.detail.pointer)
          }
        },
        {
          type: APP_UI_OBJECT_INFO_REQUESTED,
          handler: (event) => {
            openForObject(event.detail.entityId, event.detail.pointer)
          }
        },
        { type: APP_UI_TILE_INFO_DISMISSED, handler: close },
        { type: APP_UI_OBJECT_INFO_DISMISSED, handler: close }
      ],
      dispose: close
    }
  },
  {
    id: 'info-popup',
    phase: 'view',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_UI_TILE_INFO_REQUESTED,
      APP_UI_TILE_INFO_DISMISSED,
      APP_UI_OBJECT_INFO_REQUESTED,
      APP_UI_OBJECT_INFO_DISMISSED
    ],
    produces: []
  }
)
