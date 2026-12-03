---
name: next-part
description: Use when the user asks what's next on the roadmap, for the roadmap priorities, or to start the next part. Picks the next part from the roadmap's work order, plans it against the game's sources and stops with the test scenarios for approval.
---

# Next part

Takes a session from "what's next?" to an approved list of test scenarios in one turn, then builds it.

A planner subagent does steps 1 to 3, so their research stays out of this session: the build re-reads this session's context on every call, and the plan it needs is in the note.

## Hand the planning to a subagent

Start one `general-purpose` subagent in the foreground. Give it the user's request, this file's path and its task: do steps 1 to 3, then return the message step 4 describes and the note's path. When it returns:

- Rename this session to the part: `get_session` with no id gives this session's id, then `set_session_title` with the roadmap number and name ("4.5.7 End-turn reminder"). Other sessions find the part in progress by this title (step 1).
- End the turn with its message, as step 4 says.
- When the user asks for changes to the plan, pass them to the same subagent with `SendMessage` and end the turn with its revised message.

## 1. Check where you are

- `git remote get-url origin` must point to `jakubjanczyk/heroes-3-js`. If it doesn't, stop and tell the user this session has another repository checked out; don't plan from it.
- `git fetch origin main`. Start the working branch from the latest `origin/main` unless it already holds unmerged work for this part.
- List the open PRs. A part with an open PR is in progress.
- List the other running sessions: `list_sessions` with `mine: true`, keeping those whose `status_bucket` is working or blocked (not the session you run in). A session names its part in its title once it has picked one. For each one still titled "Next part", read its last assistant messages (`list_events` with `kinds: ["assistant"]`, `limit: 20`) to learn which part it took and which screens, modules and data files it touches. Each such part is in progress too. Done when every running session has a part named, or is marked as unrelated to the roadmap, or as still picking. If the session tools are missing, say so and go by open PRs only.

## 2. Pick the part

- Read "Recommended Work Order" at the end of `docs/ROADMAP.md`, take the first item not finished, then in its section (`### 4.8`, say) the first part whose boxes aren't all ticked.
- Pick work fully independent of everything in progress: not the same part, not a part that builds on an unmerged one, and not one that changes the same screen, module, rules file or data file, so the PRs merge without conflicts. Walk down the work order until a part passes; name the in-progress parts you skipped, and what each one is doing, in one line each.
- Read the part's note in `docs/notes/` if it has one, and the notes of the parts before it.
- If the order between two items is a priority call rather than a dependency, say so in one line; don't argue it.
- A part bigger than one PR (several screens, or rules and their UI both large) gets split first: propose the parts, and once agreed write them to the roadmap and the note.

## 3. Plan it

- Follow the `game-sources` skill for every rule, number and text the part needs, and the `new-map-object` skill for a map object.
- Write or update the feature's note in `docs/notes/` (`YYYY-MM-DD-topic.md`): the rules as checked, what we decided, what is left for later parts, and for the build the modules, events, test files and helpers the part touches (with `file:line`), so the build starts from the note rather than repeating the search.
- Look for a refactor that makes the part easier, as the `refactor-first` skill says, and propose it with the plan if one is worth it.

## 4. Stop for approval

The approval message holds:

- the part (roadmap number and name) and, in a few lines, what the player will be able to do;
- what it leaves out and which later part takes it;
- the scenario list, grouped by test file, as the `writing-tests` skill shows;
- the open questions, where the sources disagree or say nothing.

Write no test or code until the user replies to it. Leave the note and roadmap changes uncommitted until then too; once they approve, commit and push them as `AGENTS.md` says, then build the part in this session from the note and the approved scenarios.
