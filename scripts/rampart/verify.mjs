import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'

const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--no-sandbox']
})
try {
  for (const width of [1150, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: 800 },
      hasTouch: width < 500
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setContent(readFileSync('dist/highlands.html', 'utf8'))
    await page.waitForSelector('[data-ready]', { timeout: 8000 })
    assert.equal(await page.locator('svg,img,canvas').count(), 0)
    const tower = page.locator('[data-id="MAGE_GUILD_5"]')
    const sizes = await tower.evaluate((node) => getComputedStyle(node).backgroundSize)
    assert.ok(new Set(sizes.split(', ')).size > 1, 'Keep the individual widths of the tower rows')
    for (const stage of ['Valley', 'Village', 'Town', 'Capital']) {
      await page.getByText(stage, { exact: true }).first().click()
      console.log(width, stage, await page.locator('.site:visible').count())
    }
    await page.mouse.move(0, 0)
    const r = await page.locator('#view').boundingBox()
    const tap = async (x, y) => {
      const a = r.x + (x * r.width) / 1000,
        b = r.y + (y * r.height) / 468
      if (width < 500) await page.touchscreen.tap(a, b)
      else await page.mouse.click(a, b)
    }
    for (const [x, y, expected, count] of [
      [681, 215, 'Mage guild · Starwatch', 2],
      [858, 326, 'Riverside capitol', 2],
      [920, 223, 'Upgraded Homestead', 2],
      [56, 154, 'Spirit guardian', 2],
      [449, 50, 'Enchanted spring · Twin falls', 2],
      [760, 435, 'Fountain Of Fortune', 2],
      [213, 94, 'High citadel', 2],
      [184, 218, 'Dendroid arches · The twin oaks', 2],
      [94, 363, 'Centaur stables', 2]
    ]) {
      await tap(x, y)
      const chosen = await page.locator('#name').textContent()
      console.log(expected, chosen)
      assert.equal(chosen, expected)
      assert.equal(await page.locator('.site:visible').count(), count)
      await page.keyboard.press('Escape')
    }
    assert.equal(errors.length, 0)
    await page.close()
  }
} finally {
  await browser.close()
}
