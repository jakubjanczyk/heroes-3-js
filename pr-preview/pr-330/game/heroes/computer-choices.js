import { castsInBattle } from './computer-strength.js'
import { getHeroPrimarySkills } from './primary-skills.js'

const FIGHTING_SKILLS = Object.freeze(['attack', 'defense'])
const ALL_SKILLS = Object.freeze(['attack', 'defense', 'power', 'knowledge'])

// Of a choice of rewards, the lowest primary skill the hero can use, the earlier option on a tie:
// Spell Power and Knowledge only for a hero who casts in battle. The choice's id, or null.
export function computerChoiceAt({ hero, choices, definitions }) {
  const skills = Object.fromEntries(
    getHeroPrimarySkills({ entity: hero, definitions }).map(({ key, value }) => [key, value])
  )
  const usable = castsInBattle(hero, definitions) ? ALL_SKILLS : FIGHTING_SKILLS
  const options = choices.flatMap((gains, index) =>
    gains
      .filter((gain) => gain.type === 'primarySkills')
      .flatMap((gain) => usable.filter((key) => gain.primarySkills[key]))
      .map((key) => ({ index, value: skills[key] }))
  )
  const [lowest] = options.sort((a, b) => a.value - b.value || a.index - b.index)
  return lowest ? String(lowest.index) : null
}

// Of a level-up's skill offers, the one worth most to a computer hero, the first on a tie.
export function computerSkillOffer(skillOffers, definitions) {
  const worthOf = ({ skill }) => definitions?.secondarySkills?.[skill]?.worth ?? 0
  return skillOffers.reduce(
    (best, offer) => (worthOf(offer) > worthOf(best) ? offer : best),
    skillOffers[0]
  )
}
