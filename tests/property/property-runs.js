const { PROPERTY_SEED = 2026, PROPERTY_RUNS = 20, PROPERTY_SECONDS = 45 } = process.env

export const PROPERTY_RUNS_CONFIG = {
  seed: Number(PROPERTY_SEED),
  numRuns: Number(PROPERTY_RUNS),
  interruptAfterTimeLimit: PROPERTY_SECONDS * 1000
}

export const PROPERTY_TIMEOUT_MS = (Number(PROPERTY_SECONDS) + 15) * 1000
