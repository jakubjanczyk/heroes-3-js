export const questTexts = (variant) => ({
  empty: `${variant}: {seer} is gone.`,
  level: {
    quest: `${variant}: reach level {wanted}.`,
    progress: `${variant}: not level {wanted} yet.`,
    complete: `${variant}: level {wanted} reached. Accept?`,
    rollover: '(reach level {wanted})'
  },
  primarySkills: {
    quest: `${variant}: master {wanted}.`,
    progress: `${variant}: not {wanted} yet.`,
    complete: `${variant}: {wanted} mastered. Accept?`,
    rollover: '(requires {wanted})'
  },
  resources: {
    quest: `${variant}: bring {wanted}.`,
    progress: `${variant}: that is not {wanted}.`,
    complete: `${variant}: give me {wanted}?`,
    rollover: '(seeks {wanted})'
  },
  artifacts: {
    quest: `${variant}: find the {wanted}.`,
    progress: `${variant}: no {wanted} yet?`,
    complete: `${variant}: trade the {wanted}?`,
    rollover: '(seeks {wanted})'
  },
  creatures: {
    quest: `${variant}: send me {wanted}.`,
    progress: `${variant}: too few {wanted}.`,
    complete: `${variant}: may the {wanted} leave?`,
    rollover: '(seeks {wanted})'
  },
  hero: {
    quest: `${variant}: this is for {wanted} alone.`,
    progress: `${variant}: you are not {wanted}.`,
    complete: `${variant}: it is you, {wanted}. Accept?`,
    rollover: '(seeks {wanted})'
  },
  player: {
    quest: `${variant}: a prize for the {wanted} flag.`,
    progress: `${variant}: your flag is not {wanted}.`,
    complete: `${variant}: you bear the {wanted} flag. Accept?`,
    rollover: '(seeks hero with {wanted} flag)'
  },
  beatenHero: {
    quest: `${variant}: bring {wanted} to justice.`,
    progress: `${variant}: {wanted} still roams free.`,
    complete: `${variant}: {wanted} is no more. Accept?`,
    rollover: '(defeat {wanted})'
  },
  beatenMonster: {
    quest: `${variant}: rid the {region} region of the {wanted}.`,
    progress: `${variant}: the {wanted} are still there.`,
    complete: `${variant}: the {wanted} are gone. Accept?`,
    rollover: '(defeat {wanted})'
  }
})

export const aSeersHutDefinition = () => ({
  name: "Seer's Hut",
  visits: 'always',
  holdsQuest: true,
  toldName: '{seer} the Seer',
  timeLimit: 'Return in {days} days.',
  rolls: {
    seer: { per: 'game', anyOf: ['Abraham', 'Goldwyn'] },
    variant: { per: 'game', anyOf: [0, 1] }
  },
  quests: [questTexts('First'), questTexts('Second')]
})

export const aQuestGuardDefinition = () => ({
  name: 'Quest Guard',
  visits: 'always',
  holdsQuest: true,
  standsBeside: true,
  goneOnceDone: true,
  timeLimit: 'Return in {days} days.',
  rolls: { variant: { per: 'game', anyOf: [0, 1] } },
  quests: [
    { ...questTexts('First'), empty: 'First: too late.' },
    { ...questTexts('Second'), empty: 'Second: too late.' }
  ]
})
