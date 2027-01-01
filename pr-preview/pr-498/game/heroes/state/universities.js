export const universitiesSlice = {
  key: 'universities',
  initial: () => ({}),
  on: {
    'fact.university.skillsRolled': (universities, { entityId, skills }) => ({
      ...universities,
      [entityId]: skills
    })
  }
}

export function universitySkillsOf(state, entityId) {
  return state.universities?.[entityId] ?? null
}
