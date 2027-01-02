import { screen, within } from '@testing-library/dom'

import { openSystemOptions } from './adventure-panels.utils.js'
import { closeSystemOptions } from './music.utils.js'

const speedButtons = (option) =>
  within(screen.getByRole('group', { name: option })).getAllByRole('button')

export const readPickedSpeeds = (option) =>
  speedButtons(option)
    .filter((button) => button.getAttribute('aria-pressed') === 'true')
    .map((button) => button.textContent)

export async function pickSpeed(user, option, speed) {
  await openSystemOptions(user)
  await user.click(speedButtons(option).find((button) => button.textContent === speed))
  await closeSystemOptions(user)
}
