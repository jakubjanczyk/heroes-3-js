import { sites } from '../app/heroes/presentation/castle-sites.js'

export function scenario(demo) {
  const town = demo.entities.find(({ id }) => id === 'town-1')
  town.buildings = Object.keys(sites).filter((id) => id !== 'MAGE_GUILD_5')
  return demo
}

async function reviewSheet(page) {
  await page.setViewportSize({ width: 1200, height: 1730 })
  await page.evaluate(async (ids) => {
    const { showBuildingArt } = await import('/app/heroes/presentation/building-picture.js')
    const grid = document.createElement('section')
    grid.style.cssText =
      'background:#181b22;color:#ffe4a8;padding:10px;display:grid;grid-template-columns:repeat(4,1fr);gap:8px;font:16px Georgia;text-align:center'
    for (const id of ids) {
      const tile = document.createElement('article')
      const frame = document.createElement('div')
      frame.className = 'town-hall__picture'
      frame.style.cssText = 'width:100%;height:150px;aspect-ratio:auto'
      showBuildingArt(frame, 'CASTLE', id)
      const title = document.createElement('div')
      title.textContent = id.toLowerCase().replaceAll('_', ' ')
      title.style.cssText = 'text-transform:capitalize;line-height:30px'
      tile.append(frame, title)
      grid.append(tile)
    }
    const dialog = document.createElement('dialog')
    dialog.style.cssText =
      'position:fixed;inset:0;width:1200px;max-width:none;max-height:none;margin:0;padding:0;border:none;'
    document.body.append(dialog)
    dialog.append(grid)
    dialog.showModal()
  }, Object.keys(sites))
}

export default async function ({ page, shot, viewport }) {
  await page.getByRole('button', { name: 'Whitemoon', exact: true }).first().dblclick()
  const scene = page.locator('.castle-scene')
  await scene.waitFor()
  await page.mouse.move(1, 1)
  await shot('castle')
  const hall = scene.locator('button[data-castle-art="CAPITOL"]')
  await hall.hover()
  await page.mouse.down({ button: 'right' })
  await page.locator('.info-popup [data-castle-art="CAPITOL"]').first().waitFor()
  await shot('information')
  await page.mouse.up({ button: 'right' })
  await hall.click()
  await page
    .locator('.town-hall__picture [data-castle-art="UPG_PORTAL_OF_GLORY"]')
    .first()
    .waitFor()
  await shot('construction')
  if (viewport === 'desktop') {
    await reviewSheet(page)
    await shot('all-buildings')
  }
}
