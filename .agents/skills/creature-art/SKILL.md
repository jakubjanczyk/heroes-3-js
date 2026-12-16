---
name: creature-art
description: Create or replace the portrait, map sprite, recruitment animation and battle poses of an existing creature using the shared pixel renderer.
---

1. Find the creature ID, singular and plural in `game/data/monsters.json`. Check the faction and whether the request names an upgrade. For a custom Griffin use `app/heroes/creator/` instead. For new rules or a new ID, handle game content separately.
2. Run `node scripts/creature-art.mjs ID --brief` at the repository root. Read the [import guide](../../../docs/notes/creature-art.md). Use the player's original sheet if provided, or make an original transparent sheet from the brief. Specify the silhouette, hair or headgear, materials and two or three dominant colours. Keep those choices consistent across the nine cells. Use references for broad art direction and create fresh poses.
3. Inspect the sheet. Check the right-facing profile, strides or wing positions, common foot level, clear gutters and complete equipment. Run `node scripts/creature-art.mjs ID /path/to/sheet.png` with the actual ID. Use `--replace` when revising an existing drawing. Keep the source sheet outside the runtime. Check that the generated module and index change only the requested creature.
4. Serve the repository and inspect `/app/heroes/creator/art.html#ID` in Chromium. Pause recruitment, inspect every pose and compare the map sprite at actual size. Correct any change of height, stray pixels, cropped limbs or lost contrast at the source, then import again. Verify that the Griffin still has its own flight poses.
5. Exercise the game on desktop and phone with `scripts/screenshot.mjs`. Show the hero portrait, the map stack, details, recruitment and a battle with the creature on both sides. Check that stationary portraits have no scenery and that the map animation respects reduced motion. Show the player the in-game result and share the preview link.
