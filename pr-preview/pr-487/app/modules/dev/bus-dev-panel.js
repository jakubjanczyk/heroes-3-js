function safeSerialize(value) {
  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return '[unserializable]'
  }
}

function getEventKind(type) {
  if (type?.startsWith('command.')) {
    return 'command'
  }

  if (type?.startsWith('fact.')) {
    return 'fact'
  }

  if (type?.startsWith('ui.')) {
    return 'ui'
  }

  return 'other'
}

function formatDetail(detail, maxLength = 520) {
  const text = safeSerialize(detail)
  if (text.length <= maxLength) {
    return text
  }

  return `${text.slice(0, maxLength)}...`
}

export function createBusDevPanel({ document, maxEntries = 120 } = {}) {
  if (!document?.body || !document.createElement) {
    return {
      log() {},
      addToggle() {},
      destroy() {}
    }
  }

  const existing = document.querySelector('.bus-dev-panel')
  existing?.remove?.()

  const root = document.createElement('details')
  root.className = 'bus-dev-panel'
  root.setAttribute('aria-label', 'Event bus debug panel')

  const toggle = document.createElement('summary')
  toggle.className = 'bus-dev-panel__toggle'

  const body = document.createElement('div')
  body.className = 'bus-dev-panel__body'

  const header = document.createElement('div')
  header.className = 'bus-dev-panel__header'

  const title = document.createElement('div')
  title.className = 'bus-dev-panel__title'
  title.textContent = 'Event Bus'

  const counter = document.createElement('div')
  counter.className = 'bus-dev-panel__counter'
  counter.textContent = 'Events: 0'

  const clearButton = document.createElement('button')
  clearButton.type = 'button'
  clearButton.className = 'bus-dev-panel__clear'
  clearButton.textContent = 'Clear'

  const tools = document.createElement('fieldset')
  tools.className = 'bus-dev-panel__tools'

  const toolsTitle = document.createElement('legend')
  toolsTitle.className = 'bus-dev-panel__tools-title'
  toolsTitle.textContent = 'Dev tools'
  tools.append(toolsTitle)

  const list = document.createElement('ol')
  list.className = 'bus-dev-panel__list'

  let totalEvents = 0
  const buffered = []
  let toggleTimer = null

  function updateCounter() {
    counter.textContent = `Events: ${totalEvents}`
  }

  function updateToggleText() {
    const label = root.open ? 'Hide bus events' : 'Show bus events'
    toggle.textContent = `${label} (${totalEvents})`
  }

  function scheduleToggleText() {
    if (toggleTimer) return
    toggleTimer = setTimeout(() => {
      toggleTimer = null
      updateToggleText()
    }, 250)
  }

  function renderEntry(entry) {
    const row = document.createElement('li')
    const kind = getEventKind(entry.type)
    row.className = `bus-dev-panel__event bus-dev-panel__event--${kind}`

    const meta = document.createElement('div')
    meta.className = 'bus-dev-panel__meta'

    const kindBadge = document.createElement('span')
    kindBadge.className = `bus-dev-panel__kind bus-dev-panel__kind--${kind}`
    kindBadge.textContent = kind

    const typeLabel = document.createElement('code')
    typeLabel.className = 'bus-dev-panel__type'
    typeLabel.textContent = entry.type

    const subscribers = document.createElement('span')
    subscribers.className = 'bus-dev-panel__subscribers'
    subscribers.textContent = `subs: ${entry.subscribers ?? 0}`

    const detail = document.createElement('pre')
    detail.className = 'bus-dev-panel__detail'
    detail.textContent = formatDetail(entry.detail)

    meta.append(kindBadge, typeLabel, subscribers)
    row.append(meta, detail)
    return row
  }

  function flushBuffered() {
    if (buffered.length === 0) return
    const fragment = document.createDocumentFragment()
    for (let i = buffered.length - 1; i >= 0; i -= 1) {
      fragment.append(renderEntry(buffered[i]))
    }
    buffered.length = 0
    list.prepend(fragment)
    while (list.children.length > maxEntries) {
      list.removeChild(list.lastChild)
    }
  }

  root.addEventListener('toggle', () => {
    clearTimeout(toggleTimer)
    toggleTimer = null
    if (root.open) {
      flushBuffered()
      updateCounter()
    }
    updateToggleText()
  })

  clearButton.addEventListener('click', () => {
    clearTimeout(toggleTimer)
    toggleTimer = null
    totalEvents = 0
    buffered.length = 0
    list.replaceChildren()
    updateCounter()
    updateToggleText()
  })

  updateCounter()
  updateToggleText()
  header.append(title, counter, clearButton)
  body.append(tools, header, list)
  root.append(toggle, body)
  document.body.append(root)

  function log(entry) {
    if (entry?.action !== 'emit') {
      return
    }

    totalEvents += 1
    if (!root.open) {
      buffered.push({
        type: entry.type,
        subscribers: entry.subscribers,
        detail: entry.detail
      })
      if (buffered.length > maxEntries) buffered.shift()
      scheduleToggleText()
      return
    }

    updateCounter()
    updateToggleText()
    list.prepend(renderEntry(entry))
    while (list.children.length > maxEntries) {
      list.removeChild(list.lastChild)
    }
  }

  function addToggle({ label, checked, onChange }) {
    const toggleLabel = document.createElement('label')
    toggleLabel.className = 'bus-dev-panel__tool'

    const checkbox = document.createElement('input')
    checkbox.type = 'checkbox'
    checkbox.checked = checked
    checkbox.addEventListener('change', () => onChange(checkbox.checked))

    toggleLabel.append(checkbox, label)
    tools.append(toggleLabel)
    return {
      setChecked(value) {
        checkbox.checked = Boolean(value)
      }
    }
  }

  return {
    log,
    addToggle,
    destroy() {
      clearTimeout(toggleTimer)
      toggleTimer = null
      root.remove()
    }
  }
}
