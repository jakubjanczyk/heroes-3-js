export const weekNameSlice = {
  key: 'weekName',
  initial: () => null,
  on: {
    'fact.turn.ended': (current, { weekName }) => weekName ?? current,
    'fact.week.named': (_weekName, detail) => detail
  }
}
