---
name: creature-art
description: Design and review town panoramas, building cutouts, creatures and map props. Gather references, create original artwork and test the game's CSS gradient and WebAssembly previews.
---

Use the [asset workshop](../../../docs/notes/asset-workshop.md) from the repository root. Keep source sheets, drafts and reference material outside the site. Runtime art uses the existing CSS gradients and WebAssembly renderer. Keep images, SVG and canvas out of the game.

## Establish the target

1. Confirm the ID, faction and upgrade in game data, Castle sites or the prop list. Keep the existing positions, footprint, animation path and rules unless a change is requested. Run `npm run art -- init ID ../art` for a registered slot. Reuse an existing draft. For a new town, start a separate layout study with the same renderer.
2. Follow the [reference checklist](../../../docs/notes/asset-workshop.md#original-game-references). Inspect user uploads and the project's approved scenes first. Where needed look for reliable, viewable references for the exact variant. **If a key view is missing, ask the user once for the specific screenshot or clip.** Bundle requests. A fully built panorama and an isolated building resolve placement. Ask for a full figure and close portrait separately for a creature. A still cannot verify a wing cycle. Never ask again for an image already available.
3. Log each source, scale, lighting, silhouette, identifying features and gaps. If a reference is unavailable, mark the view unverified and continue independent work using the closest approved project example. If the task requires that exact input, wait for it before doing the dependent part. Use references for orientation and create independent designs. Never feed third-party reference art into the compiler.

## Establish quality before expanding the set

- Capture the current scene and neighbouring assets at actual play size. Keep lighting, camera, contact edges, scale and faction materials consistent. Make a side-by-side proof before producing variants. Look at the smallest size as well as an enlarged inspection.
- For towns, [map the composition](../../../docs/notes/asset-workshop.md#town-composition) before detailing roofs. Compare empty, early and fully developed states. Check paths, clickable silhouettes and isolated cards. Use gradients for the terrain, shadows and separate buildings.
- For creatures, prove an expressive bust and a complete ready pose together. Check the army crop against the correct faction scenery and the 40 × 48 map silhouette. Carry those proportions, colours and equipment through [all nine drawings](../../../docs/notes/asset-workshop.md#creature-poses). Check the two Griffin exceptions and horse rig in the [creature notes](../../../docs/notes/creature-art.md).
- For props, preserve pivots, flag clearance and ground contact. Use the editable palette and rows or an original offline source where supported.

## Verify and deliver

1. Run `npm run art -- preview ID ../art/ID.json` or preview a painted PNG with `--detailed`. Compare both modes at the same size for a painted Castle asset. Run `npm run dev:static` and inspect the printed gallery and playable copy. Test desktop and phone, actual computed gradients, requests, cold load and repeat opening. Record sizes and any remaining visual differences.
2. Check both battle directions, a full movement loop, attack, recovery, reduced motion, hero and town armies, recruitment, details and map. Check building neighbours, day, sunset and winter. Fix visible faults and repeat. Keep missing or untested views explicit.
3. Preview work stays isolated. For installation, reuse the reviewed source and flags with `npm run art -- build ID FILE`, then `npm run art -- check`. Review roster, CSS scale, compressed pack changes and the actual game. Report the source location, comparison, costs and coverage.
