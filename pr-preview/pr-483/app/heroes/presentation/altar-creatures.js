import {
  allButOneOnAltar,
  altarExperience,
  mostOnAltar
} from '../../../game/heroes/altar-of-sacrifice.js'
import { raiseByPercent } from '../../../game/heroes/secondary-skills.js'
import { APP_COMMAND_ALTAR_CREATURES_SACRIFICE_REQUESTED } from '../events.js'
import { renderCreatureWindow } from './creature-window.js'
import { renderArmyStack } from './hero-box.js'

const ARMY_SLOTS = 7
const HOW_TO_SACRIFICE =
  'To sacrifice creatures, move them from your army on to the Altar and click Sacrifice'

export function createAltarCreatures({ document }) {
  let view = null
  let stacks = []
  let counts = []
  let picked = null

  const withLearning = (experience) => raiseByPercent(experience, view.creatures.learningPercent)

  function slotItem(slot, count, experience) {
    const item = document.createElement('li')
    item.className = 'altar__slot'
    if (count === 0) {
      item.classList.add('altar__artifact', 'altar__artifact--empty')
      item.setAttribute('aria-hidden', 'true')
      return item
    }
    const { name } = stacks[slot]
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'altar__artifact altar__stack'
    button.dataset.stackSlot = String(slot)
    button.dataset.stackCount = String(count)
    button.setAttribute('aria-pressed', String(slot === picked))
    button.setAttribute('aria-label', [`${name} ${count}`, experience].filter(Boolean).join(', '))
    const picture = document.createElement('span')
    picture.className = 'altar__stack-picture'
    picture.append(renderArmyStack(document, { name, count }))
    button.append(picture)
    if (experience) {
      const label = document.createElement('span')
      label.textContent = experience
      button.append(label)
    }
    item.append(button)
    return item
  }

  const slotItems = (countIn, experienceIn = () => '') =>
    Array.from({ length: ARMY_SLOTS }, (_, slot) =>
      slotItem(slot, stacks[slot] ? countIn(slot) : 0, stacks[slot] ? experienceIn(slot) : '')
    )

  function renderSlider(part) {
    const slider = part('slider')
    part('slider-label').textContent = `Sacrifice ${stacks[picked]?.name ?? 'creatures'}`
    slider.max = picked === null ? '0' : String(mostOnAltar(stacks, counts, picked))
    slider.value = String(counts[picked] ?? 0)
    for (const control of part('slider-row').querySelectorAll('input, button')) {
      control.disabled = picked === null
    }
  }

  function put(count) {
    if (picked !== null) {
      const most = mostOnAltar(stacks, counts, picked)
      counts = counts.with(picked, Math.min(Math.max(count, 0), most))
    }
  }

  return {
    open(detail) {
      view = detail
      stacks = detail.creatures.stacks
      counts = stacks.map(() => 0)
      picked = null
    },
    render(part) {
      const heroTitle = `${view.heroName}'s Creatures`
      part('hero-title').textContent = heroTitle
      part('hero').setAttribute('aria-label', heroTitle)
      part('altar-title').textContent = HOW_TO_SACRIFICE
      part('hero').replaceChildren(...slotItems((slot) => stacks[slot].count - counts[slot]))
      part('altar').replaceChildren(
        ...slotItems(
          (slot) => counts[slot],
          (slot) => `${withLearning(stacks[slot].experience * counts[slot])} exp`
        )
      )
      renderSlider(part)
    },
    click(target) {
      const button = target.closest('[data-stack-slot]')
      if (button) {
        picked = Number(button.dataset.stackSlot)
      }
    },
    slide: put,
    popupAt(target) {
      const source = target.closest('[data-stack-slot]')
      const { stackSlot, stackCount } = source?.dataset ?? {}
      return (
        source && {
          source,
          popup: renderCreatureWindow(document, {
            ...stacks[stackSlot].creatureWindow,
            count: Number(stackCount)
          })
        }
      )
    },
    total: () => withLearning(altarExperience(stacks, counts)),
    sacrificeRequest: () => ({
      type: APP_COMMAND_ALTAR_CREATURES_SACRIFICE_REQUESTED,
      detail: { entityId: view.entityId, counts }
    }),
    actions: {
      fewer: () => put(counts[picked] - 1),
      more: () => put(counts[picked] + 1),
      max: () => put(Number.POSITIVE_INFINITY),
      'all-creatures': () => {
        counts = allButOneOnAltar(stacks, counts)
      }
    }
  }
}
