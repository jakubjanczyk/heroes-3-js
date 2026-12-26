---
name: ship
description: Use when a feature or fix is implemented and its tests pass, to finish it - full checks, roadmap and note, push, screenshots and recording, PR and preview link - and later when the user says to merge it.
---

# Ship

## 1. Check

- Run `npm run lint` and the tests the change touches, as `AGENTS.md` says; CI runs the full suite on the PR. Fix what fails; don't skip or loosen a test.
- Tick the roadmap boxes the change finished in `docs/ROADMAP.md`, also in later parts it finished on the way (data added for spells the part didn't cast, say), and update the note's "left" section.

## 2. Commit and push

- Commit as `AGENTS.md` says: a plain `git commit -m "…"` with an `<area>: <imperative summary>` message. Stage the files by name.
- Push the working branch in a command of its own: `git push -u origin <branch>`.

## 3. Screenshots and recording

Skip this step only when nothing the player sees changed.

Hand this step to a subagent (`Agent`, `model: "sonnet"`), in the foreground. By now the session's context is large, and every call re-reads it; the subagent starts small. Give it what it can't see: what changed and how a player reaches it (the scenario, the clicks), what each shot must show, whether to record, the `--out` directory, and this section of the skill to follow (items 1 and 2, not 3). Ask it to return each file's path with a one-line description of what it shows, and anything that looked wrong. Then read the one or two shots that prove the change yourself (not every shot), and send them all as item 3 says. When the subagent reports something wrong, fix the code here and hand the re-shoot to a new subagent the same way.

Also record the run (`--video`) when the change _moves_: something happens in answer to the player — a walk, an animation, a battle action, a dialog that opens, a pickup or a fight, a flow over several clicks. A static change (a new colour, a new icon or label, a layout fix) gets screenshots only. When unsure, record: it costs one flag.

1. Write a steps file in the scratchpad (not in the repo) for `scripts/screenshot.mjs`. It starts the app, runs the steps once per viewport (`desktop` and `phone`, a landscape phone with touch) and saves the shots to `--out`:

   ```js
   // Optional: start from the demo map with changes, or give a whole scenario object.
   export const scenario = (demo) => ({
     ...demo,
     fogOfWar: false,
     entities: demo.entities.map((entity) =>
       entity.id === 'hero-1' ? { ...entity, tile: { x: 9, y: 12 } } : entity
     )
   })

   export default async function ({ page, shot, walkTo, clickTile, tile, dialog, viewport }) {
     await walkTo(10, 10) // returns the tile the hero stopped on
     await shot('town-screen')
     await dialog().getByRole('button', { name: 'Leave town' }).click()
   }
   ```

   `node scripts/screenshot.mjs /path/to/steps.mjs --out /tmp/shots [--viewports desktop,phone] [--video]`

   - `--video` saves `<viewport>.mp4` per viewport next to the shots, starting once the map shows. Each `shot()` holds the page still for a second in the recording, so call `shot` after every outcome the viewer should catch; between outcomes, play at a player's pace (`page.waitForTimeout(500)` after a click whose answer is an animation) rather than rushing through.

   - The demo map's first hero starts walled in by objects. Move the hero next to what you show, as above, rather than walking across the map. `node scripts/demo-map.mjs [x,y]` prints which tiles around it are free, and the scenario function's second argument has `freeTileNextTo(tile)`.
   - Locate things by role and name, scoped to the dialog (`dialog().getByRole(...)`), since the town and other screens have several buttons with the same name (the map and the battle both have a Cast spell button).
   - For a battle, use the battle helpers rather than your own selectors:

     ```js
     export const scenario = (demo, { withMonsterNextToHero }) =>
       withMonsterNextToHero(demo, {
         type: 'SKELETON',
         count: 12,
         // The demo hero has 50 spell points (Knowledge 5); `hero` changes its stats for the shot.
         hero: { primarySkills: { attack: 1, defense: 1, power: 2, knowledge: 5 } }
       })

     export default async function ({ shot, startBattle, castSpell, clickHex, clickStack, battle }) {
       await startBattle()
       await castSpell('Magic Arrow', { on: 'Skeletons' }) // or { on: { row: 6, column: 15 } }
       await shot('magic-arrow')
     }
     ```

     `castSpell` turns the book's pages until the spell shows. `clickHex(row, column)` counts like the behavior tests (row 1 at the top, column 1 on the attacker's side) and clicks hexes that are out of reach too; `hex`, `stackHex(name)` and `battle()` give the locators.
   - `clickTile` scrolls the map and clicks or taps the tile's place on the screen, as a player does. An error about a click hitting something else means a player can't click there either.
   - The script exits with 1 when the page reports an error, even when the steps passed and the shots look right. Fix the error before sending them.
   - When the steps fail, the script saves `<viewport>-failed.png` showing the page at that moment.
2. Read every shot before sending it, and check it shows what the caption says. For a recording, check a few frames the same way: `ffmpeg -v error -i desktop.mp4 -vf "fps=1,scale=640:-1,tile=4x2" -frames:v 1 frames.png`, then read `frames.png`.
3. Send them with a caption each. Always include the phone shots of a new dialog or screen: the user tries previews on a phone. Send the recordings in the same message as the shots, captioned with what happens in them (the hero walks onto the chest, the dialog offers gold or experience, the gold goes up).

## 4. Open the PR

- Open it as `AGENTS.md` says: what the player can now do, links to the roadmap item and the note.
- Put the shots and recordings from step 3 in the description, under the summary: `node scripts/pr-media.mjs <shots dir> --captions <scratchpad>/captions.json --markdown <scratchpad>/media.md`, then push and paste `media.md`. The captions file maps each `shot()` name, and `recording`, to the caption you sent the user. The script commits the files and takes them straight back out, so they never reach `main`; its links point at the first commit. Run it with nothing staged, and once per PR: for new shots after a fix, run it again and replace the section.
- End the description with the architecture report: `git fetch origin main`, then `node scripts/architecture-diff.mjs --markdown <scratchpad>/architecture.md`, and paste the file as it is (GitHub draws its Mermaid diagram). It compares the pushed branch with where it left `main`: the layers touched, the modules, events, saved facts and state slices added, removed or rewired. Read it before pasting. A wire you didn't mean to add, a view module producing a fact, or a saved fact removed (old saves still replay it) is a bug to fix before the PR, not a line to explain away. When it says nothing was rewired, paste it anyway: that is what a data-only change should show. Its first line says whether the change is one-way: a fact newly saved, no longer saved or replayed by different state slices stays in players' saves for good, so name each one in the description and why its shape is right.
- Subscribe to it (`subscribe_pr_activity`) and end the turn saying the preview link will follow.
- When the PR preview bot's comment says the preview is deployed, send the link (`https://jakubjanczyk.github.io/heroes-3-js/pr-preview/pr-<number>/`) with the clicks that reach the feature on the demo map (which hero, where to walk, what to build first).
- With the preview link, say in one line that the user can reply "merge when green" now if the screenshots are enough, or merge from GitHub once they've tried the preview. Each later turn in this session re-reads its whole context, and after an hour away it rebuilds the context's cache, which costs several times more.
- A red CI: have a subagent (`model: "sonnet"`) read the job log and return the failing tests, their errors and whether `main` fails the same way; then reproduce it locally, fix it, run the same check green, push.

## 5. Merge

Only when the user says so.

- "Merge": check both checks (`test`, `preview`) passed on the last commit, then squash-merge.
- "Merge when green": turn on squash auto-merge (`enable_pr_auto_merge`), so no one has to come back to the session.
- After the merge, unsubscribe from the PR and name the next part (the `next-part` skill picks it).
