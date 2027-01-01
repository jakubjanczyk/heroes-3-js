const missiles = {
  BALLISTA: 'bolt',
  MONK: 'light',
  ZEALOT: 'light',
  MAGE: 'magic',
  ARCH_MAGE: 'magic',
  TITAN: 'magic',
  LICH: 'death',
  POWER_LICH: 'death',
  BEHOLDER: 'ray',
  EVIL_EYE: 'ray',
  GOG: 'fire',
  MAGOG: 'fire',
  MASTER_GREMLIN: 'stone',
  CYCLOPS: 'stone',
  CYCLOPS_KING: 'stone',
  ORC: 'axe',
  ORC_CHIEFTAIN: 'axe'
}

function trajectory(kind, from, to) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const distance = Math.hypot(dx, dy)
  const arc = ['stone', 'axe', 'arrow'].includes(kind) ? distance * 0.045 : 0
  // Leave the bow at the front of the figure. Follow the tangent to the arc.
  return Array.from({ length: 13 }, (_, i) => {
    const t = i / 12
    const travel = t + (1 - t) * Math.min(0.26, 20 / (distance || 1))
    const x = from.x + dx * travel
    const y = from.y + dy * travel - 4 * arc * t * (1 - t)
    const angle = kind === 'axe' ? t * Math.PI * 4 : Math.atan2(dy + 4 * arc * (2 * t - 1), dx)
    return { visibility: 'visible', translate: `${x}px ${y}px`, rotate: `${angle}rad` }
  })
}

export function launchProjectile(field, creature, from, to, timing) {
  const kind = missiles[creature] ?? 'arrow'
  const shot = field.ownerDocument.createElement('span')
  shot.className = `battle-projectile battle-projectile--${kind}`
  shot.setAttribute('aria-hidden', 'true')
  if (['magic', 'fire', 'ray', 'light', 'death'].includes(kind))
    shot.classList.add('battle-projectile--glow')
  field.append(shot)
  const animation = shot.animate(trajectory(kind, from, to), timing)
  animation.onfinish = animation.oncancel = () => shot.remove()
}
