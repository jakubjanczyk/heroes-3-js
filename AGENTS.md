# Repository Guidelines

## Project Structure & Module Organization

- `docs/ROADMAP.md` — what is built and what comes next, milestone by milestone.
- `docs/notes/` — one note per feature: the game's rules as checked against the sources, what we decided and what is left.
- `scripts/` — Small utilities (e.g. `scripts/static-server.mjs`, and `scripts/screenshot.mjs`, which plays the app in Chromium on desktop and phone sizes and saves screenshots and, with `--video`, recordings, `scripts/pr-media.mjs`, which puts those screenshots and recordings into a PR description, and `scripts/architecture-diff.mjs`, which reports how a branch rewires modules, events, saved facts and state slices).
- Co-located test files — Vitest tests (`**/*.test.js` next to source files).
- `engine/` (infrastructure: bus, store), `game/` (rules, pure functions; `game/heroes/` is this game's content) and `app/` (modules wiring the rules to the page).
- A screen's parts: its markup is in `index.html` (one `role="dialog"` section per screen), its view module is `app/heroes/modules/<screen>-view.module.js`, its domain module `app/heroes/modules/<screen>.module.js`, its rules `game/heroes/` and its data `game/data/*.json`.
- `scenarios/scenario.json` is the demo map; `node scripts/demo-map.mjs [x,y]` prints the tiles around the first hero (or x,y): what stands where and which tiles are free.

## Architecture

- Modules talk only through the event bus: `command.*` asks, `fact.*` is what happened, `ui.*` is for the screen. A module never calls another one. Events the core uses are in `app/events.js`, this game's in `app/heroes/events.js`; each file ends with its saved facts, the ones replayed on load.
- Each module declares what it `consumes` and `produces`, and is a `domain` module (decides, emits facts) or a `view` module (draws, emits commands).
- The game state is rebuilt from the saved facts by the slices (`game/state/`, `game/heroes/state/`); only fact handlers change it, and modules only read it through `state.get()` and its queries.
- During a replay a domain module hears a fact only when its subscription says `hearsReplay: true`: set it to rebuild something the module keeps in memory, and leave it off where the handler decides something. A view module hears every fact and asks `isReplaying()` before animating. Facts, commands and windows a module emits during a replay are dropped.
- To know whether a window is open, the map is covered or a hero is walking, ask `screen` (`app/screen-state.js`), which every module gets beside `state`: `screen.canActOnMap()`, `screen.isWindowOpen()`, ...
- `engine/` never imports from `game/`, and core code (`game/`, `app/`) never imports this game's (`game/heroes/`, `app/heroes/`): it reads what it needs from `config.content`, such as which events deselect the hero or which data files to load. `tests/architecture/` checks these rules.

## Token Use

- Every tool call re-sends the whole conversation, so a session's cost is its calls times its context. Gather what one step needs in one call: chain related lookups in one Bash command, and put independent calls in one response.
- To learn how existing code works, ask the `code-scout` agent (`.claude/agents/code-scout.md`) and work from its `file:line` answer; read a file whole when you are about to edit it.

## Build, Test, and Development Commands

Install dev tools (requires npm registry access):

- `npm install` — installs `vitest` and `@biomejs/biome` (dev-only).

Run locally:

- `npm run dev` — starts a local static server at `http://localhost:8080/`.
- `npm test` — runs unit tests once (CI-friendly).
- `npm run test:watch` — runs tests in watch mode.
- `npm run test:browser` — plays the app in Chromium on desktop and phone sizes (`tests/browser/`, about 40 s).
- `npm run lint` — runs Biome checks (lint + formatting diagnostics), then `scripts/check-wording.mjs`, which fails on the wording the comment rules below ban (VCMI anywhere, "Heroes 3" in code), and `scripts/check-test-comments.mjs`, which fails on comments the branch adds to test files.
- `npm run lint:fix` — applies Biome fixes/formatting.

Continuous integration:

- Every PR and every push to `main` runs lint, the browser tests and the other tests, split into 4 parallel parts, on Node 22 (`.github/workflows/test.yml`). The `test` check passes only when all of them did.
- Two hooks in `.claude/hooks/` send failures back to the agent: `lint-edited-file.mjs` runs Biome on each edited file, and `check-before-stopping.mjs` runs lint and the unit tests before a turn with changed code ends. Behavior tests stay yours to run.

Deployment (GitHub Pages, served from the `gh-pages` branch):

- Pushes to `main` publish the site to the `gh-pages` root (`.github/workflows/deploy-pages.yml`).
- Each PR from this repo gets a preview at `/pr-preview/pr-<number>/`, linked in a PR comment and removed when the PR closes (`.github/workflows/pr-preview.yml`). Previews play the main site's music files, so a music file a PR adds is silent until the merge, and keep their own saved session.
- Both workflows share the concurrency group `gh-pages-push` with `queue: max`, so their pushes to `gh-pages` run one at a time and a waiting run is never cancelled by a newer one. A new workflow that pushes there needs the same `concurrency` block.
- `node scripts/build-site.mjs <outDir> [--music-from <path>]` builds the same site locally. It ships the source files as they are (native ES modules, no bundling) and adds preload links for every module and imported stylesheet to `index.html`, so a phone downloads them all at once instead of one import level at a time.

## Coding Style & Naming Conventions

- JavaScript is native ESM (`"type": "module"` in `package.json`).
- Formatting/linting is enforced by Biome (`biome.json`):
  - 2-space indentation
  - single quotes
  - semicolons as needed
  - cognitive complexity of at most 15 per function, and no nested ternaries; split a function rather than silencing the rule
- Prefer descriptive names (`movementPointsMax`, `screenToTile`) over abbreviations.
- In source code, keep comments to a minimum: write one only when the code can't be understood without it (a surprising rule or edge case, or why something is done the odd way it is). Rename or restructure instead where you can.
  - No comment that restates the code or the function or variable name.
  - No header comments describing what a module, function, helper or state variable does, its parameters or what it returns.
  - This is a Heroes 3 game, so don't write "as in Heroes 3", "Heroes 3 does…" or "the Heroes 3 <thing>".
  - Never mention VCMI (or its classes, functions and files) in code or docs. Describe the rule itself instead. The `game-sources` and `new-map-object` skills name it only as a source to check rules against.
  - Not every function or variable needs one; most need none.
- One `expect` per value checked: a test that checks the log line and the picture has two `expect`s, never one `expect` on an object or array gathering them (`expect({ log, picture }).toEqual(...)`). A failure then names the value that is wrong.
- Test files hold no comments (lint checks new ones, so don't copy the old ones): use the test name, named constants (`HALVED_SHOT`), helpers and builder values.

## Game Rules & Map Objects

- Follow the `game-sources` skill (`.claude/skills/game-sources/SKILL.md`) whenever a game fact not yet in the repo is planned or built (a rule, number, message text, or creature, hero, skill, spell, artifact or building data), without waiting to be asked. It lists where to look (the repo's notes, the wiki's raw page source, VCMI's config and source, a web search) and how to check. Ask when the sources disagree or say nothing.
- For a new map object, also follow the `new-map-object` skill (`.claude/skills/new-map-object/SKILL.md`), which takes the object's size from the game's object table online.
- A new town type follows "Adding a town" in `docs/notes/2026-11-24-town-factions.md`.
- A bonus object or resource generator is data only: add its entry to `game/data/bonus-objects.json` or `game/data/resource-generators.json` as "Adding an object" in `docs/notes/2026-10-29-visitable-objects.md` says. Write code only for a part no object has yet (a new reward type, requirement, visit limit or roll).

## Testing Guidelines

- Follow the `writing-tests` skill (`.claude/skills/writing-tests/SKILL.md`) for any feature, behavior change or bug fix: list scenarios first, get them approved, write tests before the code. The rules below are this repo's specifics on top of it.
- Test runner: Vitest.
- Run only the tests the change touches, while iterating and before pushing (`npx vitest run tests/behavior/behavior.camera.test.js`, or `-t "<test name>"`). For a change to code many screens share (the module runtime, the bus, the store), that includes the behavior tests of several screens. CI runs the full suite on the PR, which takes about 8 minutes locally; the work is finished once its `test` check passes.
- Test files: `**/*.test.js` (co-located with source files).
- Keep tests deterministic (no network, no wall-clock dependencies unless mocked).
- For new features, start by adding behavior coverage in `tests/behavior/` for that feature before implementation work.
- Behavior tests drive the app only the way a player can (clicks, keys, reloads) and assert on what is visible. They must not use bus events or read the saved event log; prove persistence by reloading and checking what the player sees.
- Behavior tests run on a fake clock (`tests/behavior/fake-timers.setup.js`, the `behavior` Vitest project). Let time pass with `waitMs(ms)`, never a real `setTimeout`, so a check partway through a walk or fade always lands at the same moment.
- Behavior test files share a worker and its jsdom page (`isolate: false` in `vitest.config.mjs`), which halves the run. After each test, `tests/behavior/reset-page.setup.js` stops the app and removes the app's styles; anything else a test changes on `window` or `document` it must put back itself.
- Build test scenarios with the builders in `tests/behavior/builders.js` (`aScenario()`, `aHero()`, `aMonster()`, ...), based on `@jjanczyk/object-builder`; change only what matters for the test case.
- Shared behavior test helpers are split by screen: `app.utils.js` (starting the app, waiting, reloads), `adventure-map.utils.js`, `adventure-panels.utils.js` (hero box, resource bar, buttons, dialogs), `battle.utils.js` (including `startBattle` and `reloadBattle`) and `town-screen.utils.js`, all in `tests/behavior/`. Put a new helper in the file for the screen it drives.
- Browser tests (`tests/browser/*.spec.js`, Playwright) are only for what jsdom can't see: layout, scrolling, whether something covers a button, touch. Any error on the page fails them too. They and `scripts/screenshot.mjs` play the app through `scripts/play-app.mjs`; put a new way to play there.
- Property tests play random games and check what must hold in every one: `tests/property/` (battles) and `tests/behavior/behavior.reload-property.test.js`. A failure prints the smallest game that breaks the rule. After changing battle rules, the battle AI or what is saved, search wider than the usual 20 games: `PROPERTY_SEED=7 PROPERTY_RUNS=100 PROPERTY_SECONDS=100 npx vitest run --project property`. Turn what it finds into a behavior test before fixing it.
- Behavior tests are the main safety net. Add a unit test only when it catches something a behavior test can't, for example:
  - subtle algorithms (pathfinding)
  - storage and browser APIs behavior tests don't use (IndexedDB event log, native dialog quirks, music)
  - layering rules (`tests/architecture/`)
- Don't write tests that check the data files (`game/data/*.json`) or that a scenario with bad data fails to load: we write both ourselves for now, so a mistake shows up in the behavior tests or the game. Add them once data or scenarios come from elsewhere (a map editor, players' maps).
- Behavior tests for data-driven features (map objects, artifacts) build their own definitions with the builders rather than use a real entry: test how the rule works (an artifact with a negative bonus can't take a skill below its minimum), not what one entry holds. Adding an entry to the data must not need new code or tests.
- Don't test a price that changed after a game was saved (prices don't change), or that saves from before a change still load.
- Don't write unit tests for module wiring (module X reacts to event A by emitting B or calling a fake); they break on every refactor and duplicate behavior tests.
- A new map object of a kind that already has tests doesn't get its own generic tests: that it's drawn with its name, that a tile it blocks has no route, that the entrance can be walked onto. Its data says that, and the shared code is already tested. Test what the object itself does.
- If the user provides behavior scenarios/cases, implement those first and identify additional important missing cases.
- If the user does not provide scenarios/cases, identify the expected behavior cases yourself first, then add behavior tests for them.

## Commit & Pull Request Guidelines

- Current history uses short, imperative commit messages (e.g. “add npm for testing and linting”).
- Prefer: `<area>: <imperative summary>` (example: `docs: clarify movement rules`).
- Commit with a plain `git commit -m "..."`: no `--author`, `git -c …` or `git config`, which the permission check refuses. The session-start hook (`.claude/hooks/session-start.sh`) sets `GIT_AUTHOR_NAME` and `GIT_AUTHOR_EMAIL`, so the commit's author is Jakub Janczyk. Check the first commit with `git log -1 --format='%an <%ae>'`; if it says Claude, tell the user rather than work around it.
- Commit and push in their own commands, so the permission check sees plain git:
  - Stage the files by name, not `git add -A`.
  - Don't chain a commit or push with file edits, heredoc scripts or other work in one command.
  - Push only the session's working branch.
  - Commit and push only once the user has approved what is being committed: a plan waiting for approval (the `next-part` skill) stays uncommitted until they reply.
- Never mention Claude or Claude Code in commit messages, PR titles or bodies, or GitHub comments: no `Co-Authored-By`, `Claude-Session` or "Generated with Claude Code" lines, and no session links. `.claude/hooks/block-session-links.mjs` refuses a commit, PR or comment that has one; drop it and run the call again.
- PRs should include:
  - a short description of user-visible behavior
  - links to the roadmap item and the feature's note (e.g. `docs/notes/2026-10-30-combination-artifacts.md`)
  - the screenshots and recordings of step 3 of the `ship` skill when UI behavior changes, put in by `scripts/pr-media.mjs`
  - the architecture report from `scripts/architecture-diff.mjs`, as the `ship` skill says
- Don't open a PR for a docs-only change (roadmap, notes, these guidelines): commit it on the working branch and let it ship with the feature it plans.
- A session that asks what's next on the roadmap follows the `next-part` skill (`.claude/skills/next-part/SKILL.md`); finishing a part, and merging it later, follows the `ship` skill (`.claude/skills/ship/SKILL.md`).
- When a feature or fix is finished (tests and lint passing, changes pushed), open a PR without waiting to be asked, then share its preview URL with the user. The PR preview workflow comments the URL on the PR once it has deployed (`https://jakubjanczyk.github.io/heroes-3-js/pr-preview/pr-<number>/`); take it from that comment, which comes after the turn ends: subscribe to the PR so it wakes the session.
- When the work changes what the player sees, finish by showing the user screenshots of it working in the real app, not only passing tests. Play it in Playwright's Chromium the way a player would (walk the hero there, click, right-click) with `scripts/screenshot.mjs`, as the `ship` skill shows, and screenshot each visible outcome on desktop and phone sizes: the message, the screen that changed, the popup or status bar. When something happens in answer to the player (a walk, an animation, a battle action, a flow over several clicks), also record the run with `--video`; a static change (a colour, a new static element) needs screenshots only. Send them to the user with a short caption saying what each one shows. If something can't be reached or shown that way (a new map object nobody can walk to, say), that is a bug to fix, not a screenshot to skip. Skip the screenshots only when nothing visible changed (docs, refactors, internal rules).
