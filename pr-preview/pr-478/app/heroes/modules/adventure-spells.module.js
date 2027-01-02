import { createEntityBehaviors } from '../../../game/domain/entity-behaviors.js'
import { resolveMovementRules } from '../../../game/domain/movement/movement-rules.js'
import {
  ANTI_MAGIC_AURA_TEXT,
  aimedSpellAt,
  aimsAtTile,
  canCastOnMap,
  crossesTheMap,
  crossingOf,
  decideAiming,
  decideScuttleBoat,
  decideSummonBoat,
  decideTownPortal,
  decideTownPortalTo,
  refusalAtSea
} from '../../../game/heroes/adventure-spells.js'
import { nextBoatId } from '../../../game/heroes/boats.js'
import { getTownName } from '../../../game/heroes/entity-behaviors/town.js'
import { isTown } from '../../../game/heroes/entity-kinds.js'
import { knownSpells, spellCost } from '../../../game/heroes/spell-book.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import { isMagicBlockedAt } from '../../../game/heroes/state/map-objects.js'
import { townIdsOf } from '../../../game/heroes/state/towns.js'
import { visionsOf } from '../../../game/heroes/visions.js'
import {
  heroMovementPoints,
  heroOwner,
  heroTile,
  viewingPlayer
} from '../../../game/state/queries.js'
import { createHeroRoutes } from '../../../game/systems/hero-routes.js'
import {
  APP_COMMAND_HERO_TELEPORT_REQUESTED,
  APP_COMMAND_MAP_TILE_AIMED,
  APP_FACT_BOAT_SUMMONED,
  APP_FACT_ENTITIES_ADDED,
  APP_FACT_ENTITY_REMOVED,
  APP_FACT_HERO_MOVED,
  APP_FACT_MOVEMENT_POINTS_CHANGED,
  APP_FACT_PREVIEW_CLEARED,
  APP_FACT_WORLD_READY,
  APP_UI_MAP_AIMING_ENDED,
  APP_UI_MAP_AIMING_STARTED,
  APP_UI_NOTICE_OPENED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_HERO_ADVENTURE_SPELL_CAST_REQUESTED,
  APP_FACT_HERO_ADVENTURE_SPELL_CAST,
  APP_FACT_TOWN_VISITED,
  APP_UI_TOWN_PORTAL_TOWNS_OFFERED
} from '../events.js'

export const registerAdventureSpellsModule = defineModule(
  ({ emit, emitAll, state, config }) => {
    const heroRoutes = createHeroRoutes({
      entityBehaviors: createEntityBehaviors(config?.content?.entityBehaviors),
      movementRules: resolveMovementRules(config?.content?.movementRules),
      getState: state.get
    })
    const summonBoatRandom =
      typeof config?.summonBoatRandom === 'function' ? config.summonBoatRandom : Math.random
    const scuttleBoatRandom =
      typeof config?.scuttleBoatRandom === 'function' ? config.scuttleBoatRandom : Math.random
    let definitions = {}
    let townsById = new Map()
    let map = null
    let aim = null

    function townsOf(heroId) {
      return townIdsOf(state.get(), heroOwner(state.get(), heroId))
        .map((townId) => townsById.get(townId))
        .filter(Boolean)
    }

    function teleport(hero, spellId, { destination, movementPoints }) {
      spendCast(hero, spellId, movementPoints)
      emitAll([
        {
          type: APP_FACT_HERO_MOVED,
          detail: {
            heroId: hero.id,
            from: heroTile(state.get(), hero.id),
            to: destination.tile,
            teleported: true
          }
        },
        {
          type: APP_FACT_TOWN_VISITED,
          detail: {
            heroId: hero.id,
            entityId: destination.id,
            entityType: destination.type,
            tile: destination.tile
          }
        }
      ])
    }

    function castableSpell(heroId, spellId) {
      const hero = heroById(state.get(), heroId)
      const spell = definitions.spells?.[spellId]
      if (!knownSpells(hero, definitions).includes(spellId) || !canCastOnMap(spell)) {
        return null
      }
      return spellCost(hero, spell, definitions) > hero.spellPoints ? null : { hero, spell }
    }

    function spendCast(hero, spellId, movementPoints, effect = {}) {
      const { value, max } = heroMovementPoints(state.get(), hero.id)
      emitAll([
        {
          type: APP_FACT_HERO_ADVENTURE_SPELL_CAST,
          detail: {
            heroId: hero.id,
            spellId,
            cost: spellCost(hero, definitions.spells[spellId], definitions),
            ...effect
          }
        },
        ...(movementPoints > 0
          ? [
              {
                type: APP_FACT_MOVEMENT_POINTS_CHANGED,
                detail: { heroId: hero.id, value: Math.max(0, value - movementPoints), max }
              }
            ]
          : [])
      ])
    }

    function startAiming(hero, spellId, spell) {
      const { failure } = decideAiming({
        state: state.get(),
        hero,
        spell,
        definitions,
        spellId
      })
      if (failure) {
        emit(APP_UI_NOTICE_OPENED, { title: null, message: failure })
        return
      }
      aim = { heroId: hero.id, spellId }
      emit(APP_UI_MAP_AIMING_STARTED, aim)
    }

    function castAt(tile) {
      const { hero, spell } = (aim && castableSpell(aim.heroId, aim.spellId)) ?? {}
      if (!hero) {
        return
      }
      const outcome = aimedSpellAt({
        state: state.get(),
        hero,
        spell,
        definitions,
        map,
        isTaken: heroRoutes.isTaken,
        tile
      })
      if (!outcome) {
        return
      }
      const { spellId } = aim
      aim = null
      emit(APP_UI_MAP_AIMING_ENDED, {})
      spendCast(hero, spellId, outcome.movementPoints)
      if (outcome.failure) {
        emit(APP_UI_NOTICE_OPENED, { title: null, message: outcome.failure })
      } else if (outcome.boatId) {
        scuttleBoat(hero, spell, outcome.boatId)
      } else {
        emit(APP_COMMAND_HERO_TELEPORT_REQUESTED, { heroId: hero.id, tile: outcome.destination })
      }
    }

    function scuttleBoat(hero, spell, boatId) {
      const { failure } = decideScuttleBoat({ hero, spell, definitions, random: scuttleBoatRandom })
      if (failure) {
        emit(APP_UI_NOTICE_OPENED, { title: null, message: failure })
        return
      }
      emit(APP_FACT_ENTITY_REMOVED, { entityId: boatId })
      // A planned route may lead to the boat that just sank.
      emit(APP_FACT_PREVIEW_CLEARED, { heroId: hero.id })
    }

    function castLastingSpell(hero, spellId, spell) {
      if (crossesTheMap(spell)) {
        spendCast(hero, spellId, 0, crossingOf(hero, spell, definitions))
        // A shorter route may lead there now.
        emit(APP_FACT_PREVIEW_CLEARED, { heroId: hero.id })
      } else {
        spendCast(hero, spellId, 0, { visions: visionsOf(hero, spell, definitions) })
      }
    }

    function castSummonBoat(hero, spellId, spell) {
      const outcome = decideSummonBoat({
        state: state.get(),
        hero,
        spell,
        definitions,
        map,
        isFree: heroRoutes.isClear,
        random: summonBoatRandom
      })
      if (!outcome.failure || outcome.isSpent) {
        spendCast(hero, spellId, 0)
      }
      if (outcome.failure) {
        if (heroOwner(state.get(), hero.id) === viewingPlayer(state.get())) {
          emit(APP_UI_NOTICE_OPENED, { title: null, message: outcome.failure })
        }
        return
      }
      summonBoat(hero.id, outcome)
      // A planned route may lead to the boat that just left.
      emit(APP_FACT_PREVIEW_CLEARED, { heroId: hero.id })
    }

    function summonBoat(heroId, { boatId, tile }) {
      const newBoat = boatId
        ? null
        : { id: nextBoatId(state.get(), heroId), kind: 'BOAT', type: 'BOAT', tile }
      emitAll([
        ...(newBoat ? [{ type: APP_FACT_ENTITIES_ADDED, detail: { entities: [newBoat] } }] : []),
        {
          type: APP_FACT_BOAT_SUMMONED,
          detail: { heroId, boatId: boatId ?? newBoat.id, tile }
        }
      ])
    }

    function castTownPortal(hero, spellId, spell, townId) {
      const decide = townId ? decideTownPortalTo : decideTownPortal
      const outcome = decide({
        state: state.get(),
        hero,
        spell,
        definitions,
        towns: townsOf(hero.id),
        townId
      })
      if (outcome.failure) {
        emit(APP_UI_NOTICE_OPENED, { title: null, message: outcome.failure })
      } else if (outcome.choices) {
        emit(APP_UI_TOWN_PORTAL_TOWNS_OFFERED, {
          heroId: hero.id,
          spellId,
          towns: outcome.choices.map(({ id, name }) => ({ id, name }))
        })
      } else if (outcome.destination) {
        teleport(hero, spellId, outcome)
      }
    }

    function cast({ heroId, spellId, townId }) {
      const { hero, spell } = castableSpell(heroId, spellId) ?? {}
      if (!hero) {
        return
      }
      const refusal = isMagicBlockedAt(state.get(), heroTile(state.get(), heroId))
        ? ANTI_MAGIC_AURA_TEXT
        : refusalAtSea(state.get(), heroId, spell)
      if (refusal) {
        emit(APP_UI_NOTICE_OPENED, { title: null, message: refusal })
        return
      }
      if (aimsAtTile(spell)) {
        startAiming(hero, spellId, spell)
      } else if (crossesTheMap(spell) || spell.visions) {
        castLastingSpell(hero, spellId, spell)
      } else if (spell.summonBoat) {
        castSummonBoat(hero, spellId, spell)
      } else {
        castTownPortal(hero, spellId, spell, townId)
      }
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            definitions = event.detail.definitions
            map = event.detail.map
            aim = null
            heroRoutes.onWorldReady(event.detail)
            townsById = new Map(
              event.detail.scenario.entities.filter(isTown).map((town) => [
                town.id,
                {
                  id: town.id,
                  type: town.type,
                  tile: town.tile,
                  name: getTownName({ entity: town, definitions })
                }
              ])
            )
          }
        },
        {
          type: APP_COMMAND_HERO_ADVENTURE_SPELL_CAST_REQUESTED,
          handler: (event) => cast(event.detail)
        },
        {
          type: APP_COMMAND_MAP_TILE_AIMED,
          handler: (event) => castAt(event.detail.tile)
        },
        {
          type: APP_UI_MAP_AIMING_ENDED,
          handler: () => {
            aim = null
          }
        }
      ]
    }
  },
  {
    id: 'adventure-spells',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_COMMAND_HERO_ADVENTURE_SPELL_CAST_REQUESTED,
      APP_COMMAND_MAP_TILE_AIMED,
      APP_UI_MAP_AIMING_ENDED
    ],
    produces: [
      APP_COMMAND_HERO_TELEPORT_REQUESTED,
      APP_UI_MAP_AIMING_STARTED,
      APP_UI_MAP_AIMING_ENDED,
      APP_FACT_HERO_ADVENTURE_SPELL_CAST,
      APP_FACT_MOVEMENT_POINTS_CHANGED,
      APP_FACT_PREVIEW_CLEARED,
      APP_FACT_BOAT_SUMMONED,
      APP_FACT_ENTITIES_ADDED,
      APP_FACT_ENTITY_REMOVED,
      APP_FACT_HERO_MOVED,
      APP_FACT_TOWN_VISITED,
      APP_UI_NOTICE_OPENED,
      APP_UI_TOWN_PORTAL_TOWNS_OFFERED
    ]
  }
)
