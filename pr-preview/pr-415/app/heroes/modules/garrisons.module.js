import { isGarrison } from '../../../game/domain/entity-queries.js'
import { canDismissStack, moveStack, splitStack } from '../../../game/heroes/army-exchange.js'
import { describeCreatureWindows } from '../../../game/heroes/creature-window.js'
import { getGarrison, getHeroArmy } from '../../../game/heroes/hero-army.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import { garrisonCreatures, stationedArmy } from '../../../game/heroes/state/map-objects.js'
import { hasCreatures } from '../../../game/heroes/town-garrison.js'
import { heroOwner, viewingPlayer } from '../../../game/state/queries.js'
import {
  APP_COMMAND_GARRISON_LEAVE_REQUESTED,
  APP_COMMAND_GARRISON_STACK_MOVE_REQUESTED,
  APP_COMMAND_GARRISON_STACK_SPLIT_REQUESTED,
  APP_FACT_GARRISON_CAPTURED,
  APP_FACT_GARRISON_CREATURES_CHANGED,
  APP_FACT_HERO_ARMY_CHANGED,
  APP_FACT_HERO_MOVED,
  APP_FACT_MINE_GARRISON_CHANGED,
  APP_FACT_MOVE_FINISHED,
  APP_FACT_WORLD_READY,
  APP_UI_GARRISON_OPEN_REQUESTED,
  APP_UI_GARRISON_UPDATED,
  APP_UI_RESTORE_COMPLETED,
  APP_UI_RESTORE_STARTED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import { stationedArmyChanged } from '../stationed-army-fact.js'

export const registerGarrisonsModule = defineModule(
  ({ emit, emitAll, state }) => {
    let definitions = {}
    let garrisons = []
    let visit = null
    let isRestoring = false

    function garrisonAt(tile) {
      return garrisons.find((entity) => entity.tile.x === tile.x && entity.tile.y === tile.y)
    }

    function captureEmptyGarrisonAt(tile, heroId) {
      const garrison = garrisonAt(tile)
      if (!garrison) {
        return
      }
      const current = state.get()
      const owner = heroOwner(current, heroId)
      const isEmpty = !hasCreatures(garrisonCreatures(current, garrison.id))
      if (owner && isEmpty && current.garrisons[garrison.id].owner !== owner) {
        emit(APP_FACT_GARRISON_CAPTURED, { entityId: garrison.id, owner })
      }
    }

    function isViewingPlayersVisit({ heroId, entityId }) {
      const current = state.get()
      const player = viewingPlayer(current)
      return (
        heroOwner(current, heroId) === player && stationedArmy(current, entityId).owner === player
      )
    }

    function showVisit() {
      const { heroId, entityId } = visit
      const current = state.get()
      const hero = heroById(current, heroId)
      const { kind, army: creatures, owner, creaturesStay } = stationedArmy(current, entityId)
      emit(APP_UI_GARRISON_UPDATED, {
        entityId,
        kind,
        owner,
        creaturesStay,
        garrison: getGarrison({ entity: { garrison: creatures }, definitions }),
        hero: {
          id: heroId,
          name: hero.name ?? definitions.hero?.name,
          army: getHeroArmy({ entity: hero, definitions }),
          canDismiss: canDismissStack(hero.army, { isHero: true })
        },
        creatureWindows: {
          garrison: describeCreatureWindows({ stacks: creatures, definitions }),
          hero: describeCreatureWindows({ stacks: hero.army, hero, definitions })
        }
      })
    }

    function openVisit({ heroId, entityId }) {
      if (isViewingPlayersVisit({ heroId, entityId })) {
        visit = { heroId, entityId }
        showVisit()
      }
    }

    function showOpenVisit() {
      if (visit) {
        showVisit()
      }
    }

    function rearrange(changeArmies) {
      if (!visit || !isViewingPlayersVisit(visit)) {
        return
      }
      const { heroId, entityId } = visit
      const { army: garrison, creaturesStay } = stationedArmy(state.get(), entityId)
      const armies = { garrison, hero: heroById(state.get(), heroId).army, creaturesStay }
      const changed = changeArmies(armies)
      if (!changed) {
        return
      }
      const facts = []
      if (changed.hero !== armies.hero) {
        facts.push({ type: APP_FACT_HERO_ARMY_CHANGED, detail: { heroId, army: changed.hero } })
      }
      if (changed.garrison !== armies.garrison) {
        facts.push(stationedArmyChanged(state.get(), { entityId, garrison: changed.garrison }))
      }
      emitAll(facts)
    }

    function finishMove({ heroId, reachedTile, interaction }) {
      captureEmptyGarrisonAt(reachedTile, heroId)
      const garrison = garrisonAt(reachedTile)
      if (garrison && !interaction && !isRestoring) {
        openVisit({ heroId, entityId: garrison.id })
      }
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            garrisons = (event.detail.scenario?.entities ?? []).filter(isGarrison)
            definitions = event.detail.definitions ?? {}
            visit = null
          }
        },
        { type: APP_UI_RESTORE_STARTED, handler: () => (isRestoring = true) },
        { type: APP_UI_RESTORE_COMPLETED, handler: () => (isRestoring = false) },
        {
          type: APP_FACT_HERO_MOVED,
          handler: (event) => {
            const { heroId, to } = event.detail
            const isFlying = Boolean(heroById(state.get(), heroId)?.flight)
            if (!isRestoring && !isFlying) {
              captureEmptyGarrisonAt(to, heroId)
            }
          }
        },
        // A flying hero visits only the tile they land on.
        {
          type: APP_FACT_MOVE_FINISHED,
          handler: (event) => finishMove(event.detail)
        },
        { type: APP_UI_GARRISON_OPEN_REQUESTED, handler: (event) => openVisit(event.detail) },
        { type: APP_COMMAND_GARRISON_LEAVE_REQUESTED, handler: () => (visit = null) },
        {
          type: APP_COMMAND_GARRISON_STACK_MOVE_REQUESTED,
          handler: ({ detail: { from, to } }) => rearrange((armies) => moveStack(armies, from, to))
        },
        {
          type: APP_COMMAND_GARRISON_STACK_SPLIT_REQUESTED,
          handler: ({ detail: { from, to, count } }) =>
            rearrange((armies) => splitStack(armies, from, to, count))
        },
        { type: APP_FACT_HERO_ARMY_CHANGED, handler: showOpenVisit },
        { type: APP_FACT_GARRISON_CREATURES_CHANGED, handler: showOpenVisit },
        { type: APP_FACT_MINE_GARRISON_CHANGED, handler: showOpenVisit }
      ]
    }
  },
  {
    id: 'garrisons',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_UI_RESTORE_STARTED,
      APP_UI_RESTORE_COMPLETED,
      APP_FACT_HERO_MOVED,
      APP_FACT_MOVE_FINISHED,
      APP_FACT_HERO_ARMY_CHANGED,
      APP_FACT_GARRISON_CREATURES_CHANGED,
      APP_FACT_MINE_GARRISON_CHANGED,
      APP_UI_GARRISON_OPEN_REQUESTED,
      APP_COMMAND_GARRISON_LEAVE_REQUESTED,
      APP_COMMAND_GARRISON_STACK_MOVE_REQUESTED,
      APP_COMMAND_GARRISON_STACK_SPLIT_REQUESTED
    ],
    produces: [
      APP_FACT_GARRISON_CAPTURED,
      APP_FACT_GARRISON_CREATURES_CHANGED,
      APP_FACT_HERO_ARMY_CHANGED,
      APP_FACT_MINE_GARRISON_CHANGED,
      APP_UI_GARRISON_UPDATED
    ]
  }
)
