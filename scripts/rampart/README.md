# Rampart Highlands

Run `node scripts/rampart/preview.mjs` from the repository root with Node 22 or later. Open `dist/highlands.html` offline. Switch between Valley, Village, Town and Capital. Click a building to inspect it. Click the scenery or press Escape to return.

This is a saved art study. It uses the project's WebAssembly renderer and 40 editable layers of CSS gradient instructions. The river and bridge belong to the terrain. The four stages demonstrate composition, without simulating construction rules. No game files change.

Edit `layout.json` in back-to-front order. Each row gives the layer ID, centre X, ground Y, width, height and first stage in a 1000 × 468 scene. An array lists exact stages. The village hall gives way to the riverside Capitol at stage 3. Regenerate after editing. The compressed pack retains the original geometry, hit outlines and individual drawings.

After `npm ci`, run `node scripts/rampart/verify.mjs` with Chromium at /usr/bin/chromium to check the desktop and phone layouts.
