import { rollWeekName, weekNameMessage } from '../../../game/heroes/special-weeks.js'
import {
  decideMaxMovementPoints,
  decideNewDay,
  decideSpendMovementPoints
} from '../../../game/heroes/turn-system.js'
import { activePlayer, gameResult, isDayOver, viewingPlayer } from '../../../game/state/queries.js'
import {
  APP_COMMAND_END_TURN_REQUESTED,
  APP_COMMAND_TURN_SPEND_MOVEMENT_POINTS_REQUESTED,
  APP_FACT_HERO_SECONDARY_SKILL_LEARNED,
  APP_FACT_MOVE_FINISHED,
  APP_FACT_MOVE_STARTED,
  APP_FACT_MOVEMENT_POINTS_CHANGED,
  APP_FACT_PLAYER_TURN_ENDED,
  APP_FACT_TURN_ENDED,
  APP_FACT_WEEK_NAMED,
  APP_FACT_WORLD_READY,
  APP_UI_NOTICE_OPENED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'

export const registerTurnModule = defineModule(
  ({ emit, emitAll, config, state }) => {
    const weekRandom = typeof config?.weekRandom === 'function' ? config.weekRandom : Math.random
    const now = typeof config?.now === 'function' ? config.now : () => Date.now()
    const moveDurationThresholdMs = config?.moveDurationThresholdMs ?? 16
    const endTurnPostMoveGraceMs = config?.endTurnPostMoveGraceMs ?? 32
    const shouldApplyPostMoveGrace = Number(config?.movementStepDelayMs ?? 220) > 0

    let isMoving = false
    let definitions = {}
    let moveStartedAt = 0
    let suppressEndTurnUntil = 0

    function startNewDay() {
      const newDay = decideNewDay(state.get(), { definitions })
      const weekName = rollWeekName(newDay.turnNumber, { definitions, random: weekRandom })
      emitAll([
        ...(weekName ? [{ type: APP_FACT_WEEK_NAMED, detail: weekName }] : []),
        { type: APP_FACT_TURN_ENDED, detail: { turnNumber: newDay.turnNumber } },
        ...newDay.movementPoints.map((detail) => ({
          type: APP_FACT_MOVEMENT_POINTS_CHANGED,
          detail
        }))
      ])

      if (weekName) {
        emit(APP_UI_NOTICE_OPENED, {
          title: weekName.kind === 'insect' ? 'New month' : 'New week',
          message: weekNameMessage(weekName, definitions.monsters)
        })
      }
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            isMoving = false
            suppressEndTurnUntil = 0
            definitions = event.detail?.definitions ?? {}
          }
        },
        {
          type: APP_FACT_MOVE_STARTED,
          handler: () => {
            isMoving = true
            moveStartedAt = now()
          }
        },
        {
          type: APP_FACT_MOVE_FINISHED,
          handler: () => {
            isMoving = false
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
          handler: (event) => {
            const current = state.get()
            const player = event.detail?.player ?? viewingPlayer(current)
            if (!current || player !== activePlayer(current) || gameResult(current)) {
              return
            }
            if (player === viewingPlayer(current) && (isMoving || now() < suppressEndTurnUntil)) {
              return
            }

            emit(APP_FACT_PLAYER_TURN_ENDED, { player })
            if (isDayOver(state.get()) && !gameResult(state.get())) {
              startNewDay()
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
      APP_COMMAND_END_TURN_REQUESTED
    ],
    produces: [
      APP_FACT_MOVEMENT_POINTS_CHANGED,
      APP_FACT_PLAYER_TURN_ENDED,
      APP_FACT_TURN_ENDED,
      APP_FACT_WEEK_NAMED,
      APP_UI_NOTICE_OPENED
    ]
  }
)
