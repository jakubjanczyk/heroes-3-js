import { APP_UI_ADVENTURE_MAP_COVERED, APP_UI_ADVENTURE_MAP_UNCOVERED } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_WAR_MACHINE_FACTORY_BUY_REQUESTED,
  APP_UI_WAR_MACHINE_FACTORY_UPDATED
} from '../events.js'
import { openRecruitWindow } from '../presentation/recruit-window.js'

export const registerWarMachineFactoryViewModule = defineModule(
  ({ emit, env }) => {
    const document = env.document
    const gameShell = document?.querySelector('.game-shell')
    let recruitWindow = null

    function show({ entityId, offer }) {
      if (recruitWindow) {
        recruitWindow.update(offer)
        return
      }
      if (!gameShell) {
        return
      }
      recruitWindow = openRecruitWindow({
        document,
        container: gameShell,
        offer,
        firstChosen: offer.recruits[0].creature,
        onRecruit: ({ creature }) =>
          emit(APP_COMMAND_WAR_MACHINE_FACTORY_BUY_REQUESTED, { entityId, artifactId: creature }),
        onCancel: close
      })
      emit(APP_UI_ADVENTURE_MAP_COVERED, {})
    }

    function close() {
      if (!recruitWindow) {
        return
      }
      recruitWindow.close()
      recruitWindow = null
      emit(APP_UI_ADVENTURE_MAP_UNCOVERED, {})
    }

    return {
      subscriptions: [
        { type: APP_UI_WAR_MACHINE_FACTORY_UPDATED, handler: (event) => show(event.detail) }
      ],
      dispose: close
    }
  },
  {
    id: 'war-machine-factory-view',
    phase: 'view',
    consumes: [APP_UI_WAR_MACHINE_FACTORY_UPDATED],
    produces: [
      APP_COMMAND_WAR_MACHINE_FACTORY_BUY_REQUESTED,
      APP_UI_ADVENTURE_MAP_COVERED,
      APP_UI_ADVENTURE_MAP_UNCOVERED
    ]
  }
)
