import { screen, within } from '@testing-library/dom'

import { openSystemOptions } from './adventure-panels.utils.js'
import { closeSystemOptions } from './music.utils.js'

const speedRow = (option) => within(screen.getByRole('group', { name: option }))

export const readPickedSpeeds = (option) =>
  speedRow(option)
    .getAllByRole('button', { pressed: true })
    .map((button) => button.getAttribute('aria-label'))

export async function pickSpeed(user, option, speed) {
  await openSystemOptions(user)
  await user.click(speedRow(option).getByRole('button', { name: speed }))
  await closeSystemOptions(user)
}
