---
name: creature-art
description: Compile a creature to WebAssembly-generated CSS gradients and check its appearance on the map, in the army, in recruitment and in battle.
---

1. Match the requested base creature or upgrade to its ID and names in `game/data/monsters.json`. Check its movement, attack and size. Keep game rules separate. For a standard Griffin colour variation use Griffin Studio.
2. Follow the [drawing guide](../../../docs/notes/creature-art.md). Use the existing original artwork or prepare an original 3 by 3 pose sheet outside the site. Compile the target with `node scripts/castle/units/compile.mjs /path/to/sheets ID` after registering it. Keep all source images, browser image URLs, SVG and canvas elements out of the shipped creature artwork.
3. Add the creature to the presentation catalogue. Draw a right-facing ready pose first. Give upgrades an identifiable silhouette at map scale. Anchor feet, hands, wings and equipment to the body through every movement.
4. Serve the repository and inspect `/app/heroes/creator/art.html#ID` in Chromium. Pause recruitment, inspect every pose and compare the map figure at actual size. Correct any change of height, cropped limbs or lost contrast at the source.
5. Exercise the game on desktop and phone with `scripts/screenshot.mjs`. Check the army portrait, map stack, details, recruitment and a battle with the creature on both sides. Check that stationary portraits have no scenery and that animations respect reduced motion. Verify the browser uses CSS gradients for the creatures without requesting images.
