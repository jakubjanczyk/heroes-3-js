import { describe, expect, test } from 'vitest'

import { APP_UI_NOTICE_OPENED } from '../../app/events.js'
import { defineModule } from '../../app/modules/shared/module-runtime.js'
import { createBus } from '../../engine/bus.js'

const contract = { id: 'probe', phase: 'domain', consumes: ['fact.declared'], produces: [] }

describe('module contracts', () => {
  test('a module cannot emit an event it did not declare in produces', () => {
    const bus = createBus()
    const registerProbe = defineModule(
      ({ emit }) => ({
        subscriptions: [{ type: 'fact.declared', handler: () => emit('fact.undeclared', {}) }]
      }),
      contract
    )
    registerProbe({ bus })

    expect(() => bus.emit('fact.declared', {})).toThrow(
      'Module "probe" emits "fact.undeclared" without declaring it in produces'
    )
  })

  test('a module cannot listen to an event it did not declare in consumes', () => {
    const registerProbe = defineModule(
      () => ({ subscriptions: [{ type: 'fact.undeclared', handler: () => {} }] }),
      contract
    )

    expect(() => registerProbe({ bus: createBus() })).toThrow(
      'Module "probe" listens to "fact.undeclared" without declaring it in consumes'
    )
  })

  test('produces can depend on the content in config', () => {
    const bus = createBus()
    const emitted = []
    bus.addEventListener('fact.fromContent', (event) => emitted.push(event.type))
    const registerProbe = defineModule(
      ({ emit }) => ({
        subscriptions: [{ type: 'fact.declared', handler: () => emit('fact.fromContent', {}) }]
      }),
      { ...contract, produces: (config) => config.content.events }
    )
    registerProbe({ bus, config: { content: { events: ['fact.fromContent'] } } })

    bus.emit('fact.declared', {})

    expect(emitted).toEqual(['fact.fromContent'])
  })
})

describe('a replay of the saved facts', () => {
  const DURING_A_REPLAY = { isReplaying: () => true }

  function replayFactTo({ phase, hearsReplay, emits = [] }) {
    const bus = createBus()
    const heard = []
    const emitted = []
    for (const type of emits) {
      bus.addEventListener(type, () => emitted.push(type))
    }
    const registerProbe = defineModule(
      ({ emit }) => ({
        subscriptions: [
          {
            type: 'fact.saved',
            hearsReplay,
            handler: (event) => {
              heard.push(event.type)
              for (const type of emits) {
                emit(type, {})
              }
            }
          }
        ]
      }),
      { id: 'probe', phase, consumes: ['fact.saved'], produces: emits }
    )
    registerProbe({ bus, replay: DURING_A_REPLAY })
    bus.emit('fact.saved', {})
    return { heard, emitted }
  }

  test('a domain module does not hear the facts, so it cannot decide again', () => {
    expect(replayFactTo({ phase: 'domain' }).heard).toEqual([])
  })

  test('a domain module hears the facts it asks for, to rebuild what it keeps', () => {
    expect(replayFactTo({ phase: 'domain', hearsReplay: true }).heard).toEqual(['fact.saved'])
  })

  test('a view module hears the facts, to draw what they changed', () => {
    expect(replayFactTo({ phase: 'view' }).heard).toEqual(['fact.saved'])
  })

  test.each([
    'fact.decided',
    'command.asked',
    APP_UI_NOTICE_OPENED
  ])('what a module hearing the facts emits as %s goes nowhere', (type) => {
    expect(replayFactTo({ phase: 'view', emits: [type] }).emitted).toEqual([])
  })

  test('an update for the screen still gets through', () => {
    expect(replayFactTo({ phase: 'view', emits: ['ui.drawn'] }).emitted).toEqual(['ui.drawn'])
  })
})
