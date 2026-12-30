import { playerName } from '../../../game/heroes/game-end.js'
import { describeStack } from '../../../game/heroes/hero-army.js'
import { PRIMARY_SKILLS } from '../../../game/heroes/primary-skills.js'
import { describeSecondarySkill } from '../../../game/heroes/secondary-skills.js'
import { getChestExperiencePicture } from './adventure-sprites.js'
import { moraleOrLuckPictureUrl } from './morale-and-luck.js'
import { primarySkillPictureUrl } from './primary-skill-icons.js'
import { getResourceSpriteStyle } from './resource-sprites.js'
import { initialsOf } from './secondary-skill-icon.js'

const signed = (value) => (value > 0 ? `+${value}` : String(value))

const MORALE_AND_LUCK = Object.freeze([
  { key: 'morale', name: 'Morale' },
  { key: 'luck', name: 'Luck' }
])

export function primarySkillWithValue({ key, name }, value) {
  return {
    label: `${value} ${name}`,
    amount: value,
    caption: [String(value)],
    picture: primarySkillPictureUrl(key)
  }
}

// The pictures under a map object's message, one per thing the hero gains or a quest wants. Movement points and
// upgraded creatures have none.
const PICTURES_BY_GAIN = Object.freeze({
  experience: ({ amount }) => [
    {
      label: `${amount} Experience`,
      amount,
      caption: [String(amount)],
      picture: getChestExperiencePicture()
    }
  ],
  primarySkills: ({ primarySkills }) =>
    PRIMARY_SKILLS.filter(({ key }) => primarySkills[key]).map(({ key, name }) => ({
      label: `+${primarySkills[key]} ${name}`,
      amount: primarySkills[key],
      caption: [`+${primarySkills[key]}`],
      picture: primarySkillPictureUrl(key)
    })),
  wantedLevel: ({ level }) => [
    {
      label: `Level ${level}`,
      caption: [`Level ${level}`],
      picture: getChestExperiencePicture()
    }
  ],
  wantedPrimarySkills: ({ primarySkills }) =>
    PRIMARY_SKILLS.filter(({ key }) => primarySkills[key]).map((skill) =>
      primarySkillWithValue(skill, primarySkills[skill.key])
    ),
  wantedHero: ({ name }) => [{ label: name, caption: [name], initials: name.charAt(0) }],
  wantedCreature: ({ creature }, definitions) => {
    const name = definitions.monsters?.[creature]?.namePlural ?? creature
    return [{ label: name, caption: [], initials: initialsOf(name) }]
  },
  wantedFlag: ({ player }) => [{ label: `${playerName(player)} flag`, caption: [], player }],
  secondarySkill: ({ skill, level }, definitions) => {
    const learned = describeSecondarySkill({ skill, level }, definitions)
    return [
      {
        label: learned.title,
        caption: [learned.levelName, learned.name],
        initials: initialsOf(learned.name)
      }
    ]
  },
  spell: ({ spell }, definitions) => {
    const name = definitions.spells?.[spell]?.name ?? spell
    return [{ label: name, caption: [name], isSpellScroll: true }]
  },
  battleBonus: (bonus) =>
    MORALE_AND_LUCK.filter(({ key }) => bonus[key]).map(({ key, name }) => ({
      label: `${signed(bonus[key])} ${name}`,
      amount: bonus[key],
      caption: [signed(bonus[key])],
      picture: moraleOrLuckPictureUrl(key)
    })),
  artifact: ({ artifact }, definitions) => {
    const name = definitions.artifacts?.[artifact]?.name ?? artifact
    return [{ label: name, caption: [name], isArtifact: true }]
  },
  spellPoints: ({ amount }) =>
    amount === undefined
      ? []
      : [{ label: `${signed(amount)} Spell Points`, amount, caption: [signed(amount)] }],
  buildings: ({ names }) =>
    names.map((name) => ({ label: name, caption: [name], initials: initialsOf(name) })),
  creatures: ({ joined }, definitions) =>
    joined.map(({ creature, count }) => {
      const monster = definitions.monsters?.[creature]
      const name = (count === 1 ? monster?.name : monster?.namePlural) ?? creature
      return { label: `${count} ${name}`, amount: count, initials: initialsOf(name) }
    }),
  lostCreatures: ({ creature, count }, definitions) => {
    const { name } = describeStack({ creature, count }, definitions)
    return [{ label: `-${count} ${name}`, amount: -count, initials: initialsOf(name) }]
  },
  resources: ({ resources }, definitions) =>
    Object.entries(resources).map(([resourceType, amount]) => ({
      label: `${amount} ${definitions.resources?.[resourceType]?.name ?? resourceType}`,
      amount,
      picture: getResourceSpriteStyle(resourceType).backgroundImage
    }))
})

export function describeGains(gains, definitions = {}) {
  return gains.flatMap((gain) => PICTURES_BY_GAIN[gain.type]?.(gain, definitions) ?? [])
}
