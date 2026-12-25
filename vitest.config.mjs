import { configDefaults, defineConfig } from 'vitest/config'

import { PROPERTY_TIMEOUT_MS } from './tests/property/property-runs.js'

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          include: ['**/*.test.js'],
          exclude: [...configDefaults.exclude, 'tests/behavior/**', 'tests/property/**']
        }
      },
      {
        test: {
          name: 'property',
          include: ['tests/property/**/*.test.js'],
          testTimeout: PROPERTY_TIMEOUT_MS
        }
      },
      {
        test: {
          name: 'behavior',
          include: ['tests/behavior/**/*.test.js'],
          // Test files share a worker, its loaded modules and its jsdom page instead of starting
          // afresh, which halves the run; reset-page.setup.js keeps each test on a page of its own.
          isolate: false,
          setupFiles: [
            'tests/behavior/fake-timers.setup.js',
            'tests/behavior/reset-page.setup.js',
            'tests/behavior/app-styles.setup.js'
          ]
        }
      }
    ]
  }
})
