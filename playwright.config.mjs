import { existsSync } from 'node:fs'
import { chromium, defineConfig } from '@playwright/test'

import { VIEWPORTS } from './scripts/play-app.mjs'

const PORT = 8190
// Cloud sessions come with a browser of their own, which can be another build than this version's.
const CLOUD_BROWSER = '/opt/pw-browsers/chromium'
const hasOwnBrowser = existsSync(chromium.executablePath())
const executablePath = !hasOwnBrowser && existsSync(CLOUD_BROWSER) ? CLOUD_BROWSER : undefined

export default defineConfig({
  testDir: 'tests/browser',
  testMatch: '**/*.spec.js',
  outputDir: 'test-results',
  // The saved-games tests take about 20 s on a normal CI runner, and a slow one needs half as much again.
  timeout: 60_000,
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}/`,
    screenshot: 'only-on-failure',
    launchOptions: { executablePath }
  },
  projects: Object.entries(VIEWPORTS).map(([name, use]) => ({ name, use })),
  webServer: {
    command: `node scripts/static-server.mjs ${PORT}`,
    port: PORT,
    reuseExistingServer: !process.env.CI
  }
})
