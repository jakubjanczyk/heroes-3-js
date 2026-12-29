import { APP_UI_INTERACTION_MODAL_OPENED, APP_UI_NOTICE_OPENED } from '../../events.js'
import { createReplayState } from '../../replay-state.js'
import { createScreenState } from '../../screen-state.js'

const MODULE_PHASES = ['domain', 'view']

function noop() {}

function isFunction(value) {
  return typeof value === 'function'
}

function isObject(value) {
  return value !== null && typeof value === 'object'
}

function toList(value) {
  return Array.isArray(value) ? value : []
}

function resolveTarget(target, runtime) {
  if (isFunction(target)) {
    return target(runtime)
  }

  return target
}

function toEventTypeList(value) {
  return Object.freeze([...new Set(toList(value))])
}

// `consumes` and `produces` are lists of event types, or functions of `config` for a module whose
// events depend on the content, such as the facts an interaction outcome emits.
function toEventTypes(value) {
  return isFunction(value) ? value : toEventTypeList(value)
}

function normalizeModuleMeta(meta) {
  const id = typeof meta?.id === 'string' && meta.id.length > 0 ? meta.id : null
  const phase = MODULE_PHASES.includes(meta?.phase) ? meta.phase : null

  return Object.freeze({
    id,
    phase,
    consumes: toEventTypes(meta?.consumes),
    produces: toEventTypes(meta?.produces)
  })
}

function resolveEventTypes(eventTypes, config) {
  return new Set(isFunction(eventTypes) ? eventTypes(config) : eventTypes)
}

// The saved facts already hold what these led to, so during a replay a module can't ask for,
// decide or announce anything again.
function isHeldDuringReplay(type) {
  return (
    type.startsWith('command.') ||
    type.startsWith('fact.') ||
    type === APP_UI_INTERACTION_MODAL_OPENED ||
    type === APP_UI_NOTICE_OPENED
  )
}

export function createModuleRuntime(
  { bus, env, config, state, screen = createScreenState(), replay = createReplayState() },
  meta = normalizeModuleMeta()
) {
  const disposers = []
  const consumes = resolveEventTypes(meta.consumes, config)
  const produces = resolveEventTypes(meta.produces, config)

  function registerDisposer(disposer) {
    if (!isFunction(disposer)) {
      return noop
    }

    disposers.push(disposer)
    return disposer
  }

  // What a domain module decided on hearing a fact is saved too, so during a replay it hears only
  // the facts it asks for with `hearsReplay`, to rebuild what it keeps in memory.
  function isDeafTo(type, hearsReplay) {
    return meta.phase === 'domain' && type.startsWith('fact.') && !hearsReplay
  }

  function skippingReplay(handler) {
    return (event) => {
      if (!replay.isReplaying()) {
        handler(event)
      }
    }
  }

  function on(type, handler, { hearsReplay = false } = {}) {
    if (!consumes.has(type)) {
      throw new Error(`Module "${meta.id}" listens to "${type}" without declaring it in consumes`)
    }

    const listener = isDeafTo(type, hearsReplay) ? skippingReplay(handler) : handler
    bus.addEventListener(type, listener)

    if (isFunction(bus.removeEventListener)) {
      return registerDisposer(() => {
        bus.removeEventListener(type, listener)
      })
    }

    return noop
  }

  function onDom(target, type, handler, options) {
    if (!target?.addEventListener) {
      return noop
    }

    target.addEventListener(type, handler, options)

    return registerDisposer(() => {
      target.removeEventListener?.(type, handler, options)
    })
  }

  function assertProduces(type) {
    if (!produces.has(type)) {
      throw new Error(`Module "${meta.id}" emits "${type}" without declaring it in produces`)
    }
  }

  const isAllowedNow = (type) => !(replay.isReplaying() && isHeldDuringReplay(type))

  function emit(type, detail, options) {
    assertProduces(type)
    if (isAllowedNow(type)) {
      bus.emit(type, detail, options)
    }
  }

  function emitAll(events, options) {
    for (const { type } of events) {
      assertProduces(type)
    }

    bus.emitAll(
      events.filter(({ type }) => isAllowedNow(type)),
      options
    )
  }

  function dispose() {
    while (disposers.length > 0) {
      const disposer = disposers.pop()
      try {
        disposer()
      } catch {}
    }
  }

  return {
    bus,
    env,
    config,
    state,
    screen,
    isReplaying: replay.isReplaying,
    on,
    onDom,
    emit,
    emitAll,
    registerDisposer,
    dispose
  }
}

function assertSubscription(meta, type, handler) {
  if (typeof type !== 'string' || !isFunction(handler)) {
    throw new Error(`Module "${meta.id}" has a subscription without an event type or handler`)
  }
}

export function defineModule(setup, meta = {}) {
  const moduleMeta = normalizeModuleMeta(meta)

  const registerModule = (runtime) => {
    const moduleRuntime = createModuleRuntime(runtime, moduleMeta)
    const moduleDefinition = setup(moduleRuntime)

    if (isFunction(moduleDefinition)) {
      moduleRuntime.registerDisposer(moduleDefinition)
    }

    if (isObject(moduleDefinition)) {
      for (const { type, handler, hearsReplay } of toList(moduleDefinition.subscriptions)) {
        assertSubscription(moduleMeta, type, handler)
        moduleRuntime.on(type, handler, { hearsReplay })
      }

      for (const { type, handler, options, target } of toList(moduleDefinition.domSubscriptions)) {
        assertSubscription(moduleMeta, type, handler)
        moduleRuntime.onDom(resolveTarget(target, moduleRuntime), type, handler, options)
      }

      moduleRuntime.registerDisposer(moduleDefinition.dispose)
    }

    return () => {
      moduleRuntime.dispose()
    }
  }

  registerModule.meta = moduleMeta
  return registerModule
}
