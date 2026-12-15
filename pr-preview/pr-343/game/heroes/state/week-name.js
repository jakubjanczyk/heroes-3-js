export const weekNameSlice = {
  key: 'weekName',
  initial: () => null,
  on: {
    'fact.week.named': (_weekName, detail) => detail
  }
}
