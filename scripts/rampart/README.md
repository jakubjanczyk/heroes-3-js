# Rampart Highlands

Run `node scripts/rampart/preview.mjs` from the repository root with Node 22 or later. Open `dist/highlands.html` offline. Switch between Valley, Village, Town and Capital. Click a building to inspect it. Click the scenery or press Escape to return.

This is a saved art study. It uses the project's WebAssembly renderer and 40 editable layers of CSS gradient instructions. The river and bridge belong to the terrain. The four stages demonstrate composition, without simulating construction rules. The game uses the same pack and layout, with buildings selected by town state.

Edit `app/heroes/presentation/rampart-sites.js` in back-to-front order. Each row gives the layer ID, centre X, ground Y, width, height and first stage in a 1000 × 468 scene. An array lists exact stages. The village hall gives way to the riverside Capitol at stage 3. Regenerate after editing. The compressed pack retains the original geometry, hit outlines and individual drawings.

After `npm ci`, run `node scripts/rampart/verify.mjs` with Chromium at /usr/bin/chromium to check the desktop and phone layouts.

To update the Homestead, pond and Spirit Guardian, run `node scripts/rampart/buildings.mjs ../rampart-woodland.png` before regenerating the preview. The transparent 1536 × 1024 source sheet stays outside the site. The compiler uses ImageMagick 7 to sample each drawing and rebuild its clickable outline. The other layers keep their existing gradient data.

## Runtime pack

The game scales an 880 × 412 terrain drawing to the 1000 × 468 town scene. The sky and meadow retain finer gradients than the rocky slopes. Building cards share a 250 × 117 copy of the terrain. The 39 foreground layers are sampled at the dimensions in the layout. Their outlines scale with the drawings. Gradients use the same palette and row simplification as Castle. Decorative trees and cottages skip the interactive buildings’ drop shadows.

Keep the original oversampled source pack outside the runtime directory. To regenerate from that master, place a copy at `app/heroes/gradients/rampart.gradients.gz`, run `node scripts/rampart/optimize.mjs`, then `npm run art -- check`. The three-building update above works directly on the optimized pack.
