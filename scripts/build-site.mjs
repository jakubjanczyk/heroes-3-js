// Copies the runtime files into a static site folder for GitHub Pages.
// Usage: node scripts/build-site.mjs <outDir> [--music-from <path to another build of the site>]
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'

import { build } from 'esbuild'
import { HEROES_DATA_FILES } from '../game/heroes/data-files.js'

const RUNTIME_PATHS = [
  'index.html',
  'main.js',
  'styles.css',
  'styles',
  'app',
  'engine',
  'game',
  'scenarios',
  'assets'
]

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: { 'music-from': { type: 'string' } }
})
const [outDir = '_site'] = positionals
const musicSite = options['music-from']

rmSync(outDir, { recursive: true, force: true })
mkdirSync(outDir, { recursive: true })

for (const path of RUNTIME_PATHS) {
  cpSync(path, join(outDir, path), {
    recursive: true,
    filter: (source) => !source.endsWith('.test.js') && !(musicSite && source.endsWith('.mp3'))
  })
}

if (musicSite) {
  const manifestPath = join(outDir, 'assets', 'music', 'tracks.json')
  const manifest = readFileSync(manifestPath, 'utf8')
  writeFileSync(manifestPath, manifest.replaceAll('"/assets/', `"${musicSite}/assets/`))
}

function minifyJsonTree(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) minifyJsonTree(full)
    else if (entry.name.endsWith('.json')) {
      writeFileSync(full, JSON.stringify(JSON.parse(readFileSync(full, 'utf8'))))
    }
  }
}

for (const dir of ['game/data', 'scenarios', 'assets/music']) {
  minifyJsonTree(join(outDir, dir))
}

// Keep the shared module beside the worker it locates via import.meta.url.
// Both entry points must share the same worker and stylesheet caches.
await build({
  entryPoints: ['main.js', 'app/heroes/gradients/preload-castle.js', 'styles.css'],
  outdir: outDir,
  bundle: true,
  format: 'esm',
  splitting: true,
  chunkNames: 'app/heroes/gradients/shared-[hash]',
  loader: { '.png': 'file' },
  assetNames: '[dir]/[name]',
  minifyWhitespace: true
})

const indexPath = join(outDir, 'index.html')
const html = readFileSync(indexPath, 'utf8')
const preloads = Object.values(HEROES_DATA_FILES)
  .map((file) => `./game/data/${file}`)
  .filter((href) => !html.includes(`href="${href}"`))
  .map((href) => `    <link rel="preload" href="${href}" as="fetch" crossorigin="anonymous" />`)
  .join('\n')
writeFileSync(indexPath, html.replace('  </head>', `${preloads}\n  </head>`))

writeFileSync(join(outDir, '.nojekyll'), '')
