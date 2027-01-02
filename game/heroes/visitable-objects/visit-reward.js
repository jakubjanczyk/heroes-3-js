import { experienceWithLearning, learnSecondarySkill } from '../secondary-skills.js'
import { rewardOf } from './box-contents.js'

export function withLearning(reward, hero) {
  if (!reward.experience) {
    return reward
  }
  const secondarySkills = (reward.secondarySkills ?? []).reduce(
    learnSecondarySkill,
    hero.secondarySkills
  )
  return {
    ...reward,
    experience: experienceWithLearning({ ...hero, secondarySkills }, reward.experience)
  }
}

// A bonus of nothing counts too: while it lasts the hero can't visit the object again.
function battleBonusOf(bonus) {
  return bonus ? { morale: bonus.morale ?? 0, luck: bonus.luck ?? 0 } : {}
}

function armyAfter({ upgradeCreatures, drownsCreatures }) {
  const army = drownsCreatures?.army ?? upgradeCreatures?.army
  return army ? { army } : {}
}

// An artifact found and movement points are facts of their own: see `gainsBesideVisit`.
export function visitReward(gains, hero) {
  const { artifacts: _artifacts, ...reward } = rewardOf(gains)
  const gainOf = Object.fromEntries(gains.map((gain) => [gain.type, gain]))
  const { battleBonus, drownsCreatures, spellPoints, weekMovementPoints } = gainOf
  return withLearning(
    {
      ...reward,
      ...battleBonusOf(battleBonus),
      ...armyAfter(gainOf),
      ...(drownsCreatures ? { experience: drownsCreatures.experience } : {}),
      ...(spellPoints ? { spellPoints: spellPoints.spellPoints - hero.spellPoints } : {}),
      ...(weekMovementPoints ? { weekMovementPoints: weekMovementPoints.amount } : {})
    },
    hero
  )
}

const TYPES_BESIDE_VISIT = Object.freeze(['artifact', 'movementPoints', 'endsMovement'])

export function gainsBesideVisit(gains) {
  return gains
    .map((gain) =>
      gain.type === 'weekMovementPoints' ? { type: 'movementPoints', amount: gain.amount } : gain
    )
    .filter(({ type }) => TYPES_BESIDE_VISIT.includes(type))
}
