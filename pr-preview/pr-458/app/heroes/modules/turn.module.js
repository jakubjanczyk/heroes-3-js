import { rollMonthGroups } from '../../../game/heroes/month-groups.js'
import { rollWeekName, startsMonth, weekNameMessage } from '../../../game/heroes/special-weeks.js'
import {
  decideMaxMovementPoints,
  decideNewDay,
  decideSpendMovementPoints
} from '../../../game/heroes/turn-system.js'
import {
  activePlayer,
  gameResult,
  hasHeroThatMayStillMove,
  heroIdAt,
  isDayOver,
  viewingPlayer
} from '../../../game/state/queries.js'
import { createMapEntities } from '../../../game/systems/map-entities.js'
import {
  APP_COMMAND_GAME_AUTOSAVE_REQUESTED,
  APP_COMMAND_TURN_SPEND_MOVEMENT_POINTS_REQUESTED,
  APP_FACT_ENTITIES_ADDED,
  APP_FACT_MOVE_FINISHED,
  APP_FACT_MOVE_STARTED,
  APP_FACT_MOVEMENT_POINTS_CHANGED,
  APP_FACT_PLAYER_TURN_ENDED,
  APP_FACT_TURN_ENDED,
  APP_FACT_WORLD_READY,
  APP_UI_INTERACTION_MODAL_CONFIRMED,
  APP_UI_NOTICE_OPENED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_END_TURN_REQUESTED,
  APP_FACT_HERO_SECONDARY_SKILL_LEARNED,
  APP_FACT_MONSTER_COUNT_CHANGED,
  APP_FACT_WEEK_NAMED
} from '../events.js'

const END_TURN_REMINDER_SUBJECT = 'end-turn-reminder'
const END_TURN_REMINDER =
  'One or more heroes may still move, are you sure you want to end your turn?'

export const registerTurnModule = defineModule(
  ({ emit, emitAll, config, state, screen }) => {
    const weekRandom = typeof config?.weekRandom === 'function' ? config.weekRandom : Math.random
    const monthGroupsRandom =
      typeof config?.monthGroupsRandom === 'function' ? config.monthGroupsRandom : Math.random
    const mapEntities = createMapEntities(state.get)
    const now = typeof config?.now === 'function' ? config.now : () => Date.now()
    const moveDurationThresholdMs = config?.moveDurationThresholdMs ?? 16
    const endTurnPostMoveGraceMs = config?.endTurnPostMoveGraceMs ?? 32
    const shouldApplyPostMoveGrace = Number(config?.movementStepDelayMs ?? 220) > 0

    let map = null
    let definitions = {}
    let moveStartedAt = 0
    let suppressEndTurnUntil = 0

    function monthGroupFacts(weekName, turnNumber) {
      const entities = rollMonthGroups({
        weekName,
        turnNumber,
        map,
        isTaken: (tile) =>
          mapEntities.objectAt(tile) !== null || Boolean(heroIdAt(state.get(), tile)),
        monsters: definitions.monsters,
        random: monthGroupsRandom
      })
      if (entities.length === 0) {
        return []
      }
      return [
        { type: APP_FACT_ENTITIES_ADDED, detail: { entities } },
        ...entities.map(({ id, count }) => ({
          type: APP_FACT_MONSTER_COUNT_CHANGED,
          detail: { entityId: id, count }
        }))
      ]
    }

    function startNewDay() {
      const newDay = decideNewDay(state.get(), { definitions })
      const weekName = rollWeekName(newDay.turnNumber, {
        definitions,
        towns: Object.values(state.get().towns.byId),
        random: weekRandom
      })
      emitAll([
        ...(weekName ? [{ type: APP_FACT_WEEK_NAMED, detail: weekName }] : []),
        { type: APP_FACT_TURN_ENDED, detail: { turnNumber: newDay.turnNumber } },
        // After the turn has ended, so the groups don't grow on the day they appear.
        ...monthGroupFacts(weekName, newDay.turnNumber),
        ...newDay.movementPoints.map((detail) => ({
          type: APP_FACT_MOVEMENT_POINTS_CHANGED,
          detail
        }))
      ])

      if (weekName) {
        emit(APP_UI_NOTICE_OPENED, {
          title: startsMonth(weekName) ? 'New month' : 'New week',
          message: weekNameMessage(weekName, definitions.monsters)
        })
      }
    }

    function canEndTurn(player) {
      const current = state.get()
      if (!current || player !== activePlayer(current) || gameResult(current)) {
        return false
      }
      return (
        player !== viewingPlayer(current) ||
        (!screen.isHeroWalking() && now() >= suppressEndTurnUntil)
      )
    }

    function endTurn(player) {
      if (!canEndTurn(player)) {
        return
      }
      if (player === viewingPlayer(state.get())) {
        emit(APP_COMMAND_GAME_AUTOSAVE_REQUESTED, {})
      }
      emit(APP_FACT_PLAYER_TURN_ENDED, { player })
      if (isDayOver(state.get()) && !gameResult(state.get())) {
        startNewDay()
      }
    }

    function requestEndTurn(requestedPlayer) {
      const current = state.get()
      const player = requestedPlayer ?? viewingPlayer(current)
      if (!canEndTurn(player)) {
        return
      }
      if (player === viewingPlayer(current) && hasHeroThatMayStillMove(current, player)) {
        emit(APP_UI_NOTICE_OPENED, {
          title: null,
          message: END_TURN_REMINDER,
          isQuestion: true,
          subject: { kind: END_TURN_REMINDER_SUBJECT, player }
        })
        return
      }
      endTurn(player)
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            suppressEndTurnUntil = 0
            map = event.detail.map
            mapEntities.onWorldReady(event.detail)
            definitions = event.detail?.definitions ?? {}
          }
        },
        {
          type: APP_FACT_MOVE_STARTED,
          handler: () => {
            moveStartedAt = now()
          }
        },
        {
          type: APP_FACT_MOVE_FINISHED,
          handler: () => {
            if (!shouldApplyPostMoveGrace) {
              suppressEndTurnUntil = 0
              return
            }

            const moveDurationMs = now() - moveStartedAt
            suppressEndTurnUntil =
              moveDurationMs >= moveDurationThresholdMs ? now() + endTurnPostMoveGraceMs : 0
          }
        },
        {
          type: APP_COMMAND_TURN_SPEND_MOVEMENT_POINTS_REQUESTED,
          handler: (event) => {
            const movementPoints = decideSpendMovementPoints(state.get(), event.detail)
            if (movementPoints) {
              emit(APP_FACT_MOVEMENT_POINTS_CHANGED, movementPoints)
            }
          }
        },
        {
          type: APP_FACT_HERO_SECONDARY_SKILL_LEARNED,
          handler: (event) => {
            const movementPoints = decideMaxMovementPoints(state.get(), {
              heroId: event.detail.heroId,
              definitions
            })
            if (movementPoints) {
              emit(APP_FACT_MOVEMENT_POINTS_CHANGED, movementPoints)
            }
          }
        },
        {
          type: APP_COMMAND_END_TURN_REQUESTED,
          handler: (event) => requestEndTurn(event.detail?.player)
        },
        {
          type: APP_UI_INTERACTION_MODAL_CONFIRMED,
          handler: ({ detail: { choice, subject } }) => {
            if (subject?.kind === END_TURN_REMINDER_SUBJECT && choice === 'yes') {
              endTurn(subject.player)
            }
          }
        }
      ]
    }
  },
  {
    id: 'turn',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_FACT_MOVE_STARTED,
      APP_FACT_MOVE_FINISHED,
      APP_FACT_HERO_SECONDARY_SKILL_LEARNED,
      APP_COMMAND_TURN_SPEND_MOVEMENT_POINTS_REQUESTED,
      APP_COMMAND_END_TURN_REQUESTED,
      APP_UI_INTERACTION_MODAL_CONFIRMED
    ],
    produces: [
      APP_COMMAND_GAME_AUTOSAVE_REQUESTED,
      APP_FACT_ENTITIES_ADDED,
      APP_FACT_MONSTER_COUNT_CHANGED,
      APP_FACT_MOVEMENT_POINTS_CHANGED,
      APP_FACT_PLAYER_TURN_ENDED,
      APP_FACT_TURN_ENDED,
      APP_FACT_WEEK_NAMED,
      APP_UI_NOTICE_OPENED
    ]
  }
)
