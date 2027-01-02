import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import cascadeLayers from '@csstools/postcss-cascade-layers'
import postcss from 'postcss'
import customProperties from 'postcss-custom-properties'
import postcssImport from 'postcss-import'
import nesting from 'postcss-nesting'
import { LAZY_SCREEN_STYLES } from '../../app/heroes/content.js'

const STYLES_PATH = join(import.meta.dirname, '../../styles.css')
const STYLE_ELEMENT_ID = 'app-styles'

// What browsers set that jsdom does not: Chrome's own stylesheet gives buttons the system arrow.
const BROWSER_DEFAULTS_CSS = 'button { cursor: default; }'

let appCssPromise = null

// jsdom ignores @layer and nesting and does not resolve var(), so the real stylesheet is
// flattened before loading. Only variables declared on :root are resolved.
function getAppCss() {
  appCssPromise ??= readFile(STYLES_PATH, 'utf8').then(async (source) => {
    const lazyImports = LAZY_SCREEN_STYLES.map((href) => `@import url("${href}") layer(ui);`).join(
      '\n'
    )
    const creatureArtImport = '@import url("./game/ui/creature-art.css");'
    const combined = source.includes(creatureArtImport)
      ? source.replace(
          creatureArtImport,
          `${lazyImports}\n@import url("./game/ui/creature-art.css") layer(ui);`
        )
      : `${source}\n${lazyImports}\n`
    const result = await postcss([
      postcssImport(),
      nesting(),
      cascadeLayers(),
      customProperties({ preserve: false })
    ]).process(combined, { from: STYLES_PATH })
    return result.css
  })
  return appCssPromise
}

export async function loadAppStyles() {
  if (document.getElementById(STYLE_ELEMENT_ID)) {
    return
  }

  const style = document.createElement('style')
  style.id = STYLE_ELEMENT_ID
  style.textContent = `${BROWSER_DEFAULTS_CSS}\n${await getAppCss()}`
  document.head.appendChild(style)
}

export function unloadAppStyles() {
  document.getElementById(STYLE_ELEMENT_ID)?.remove()
  for (const el of document.querySelectorAll('[data-lazy-style]')) {
    el.remove()
  }
}
