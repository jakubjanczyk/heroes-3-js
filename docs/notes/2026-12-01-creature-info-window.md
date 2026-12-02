# Creature info window (4.3)

The window that shows a stack's creature: its stats, morale, luck and what it can do. The roadmap's "Click on stack to see creature details" (4.3), which the info box's "Right-clicking a unit opens its creature info window" (2.4b) waits for.

## Parts

- **4.3.1 The window on a right-click** (this part): holding the right button on a stack in the hero screen's army, the info box's army, or a town's garrison or visiting hero row shows the window until the button is released, as the other right-click popups do.
- **4.3.2 Dismiss and Upgrade**, in two parts:
  - **4.3.2a The buttons and Dismiss**: a click on the stack that is already framed opens the window with Dismiss (asks first) and OK.
  - **4.3.2b Upgrade**: the Upgrade button in a town with the upgraded dwelling, and paying for it.
- **4.3.3 In battle**: right-clicking a stack on the battlefield shows the same window with what the battle changed: Health Left, the shots left, the spells on the stack. Waits for 5.7b.2, which changes the battle screen.

## What the window shows

Checked against the game's text table on the Heroes 3 wiki (`Translation_Data/GENRLTXT.TXT`, `Translation_Data/CRTRAITS.TXT`), the reference engine's creature window, and the Restoration of Erathia manual (the creature window page).

- The creature's picture (its map look until creature portraits, 10.1), its name in the singular (agreed: no source says) and the number in the stack.
- The stats, each a label and a value, in this order: Attack, Defense, Shots (shooters only), Damage, Health, Speed. Labels: "Attack" and "Defense" (the primary skill names), "Shots" (`core.genrltxt.198`), "Damage" (199), "Health" (388).
- A stat the hero changes shows the creature's own value and then the stack's: "4 (6)". When both are the same, only the one number. Damage is "1 - 3", or "2" when the minimum and maximum match.
- The stack's morale and luck, with the icons the hero box uses.
- The ability text from `CRTRAITS.TXT`, such as "Shoots twice." or "Aura of magic resistance.  Blinding attack."; nothing for a creature without one (Pikeman).

## What we decided

- The ability text is a new `abilityText` field on each creature in `game/data/monsters.json`, copied from `CRTRAITS.TXT`: text, not built from the `abilities` codes, so it reads as the game's.
- The window is the same everywhere; only how it opens differs.

## Dismiss and Upgrade (4.3.2a and 4.3.2b)

Checked against the game's text table on the Heroes 3 wiki (`Translation_Data/GENRLTXT.TXT`), the reference engine's army slots, creature window and upgrade rules, and the note on the garrison exchange (`2026-10-23-garrison-exchange.md`, for "View %s").

- **Opening it.** With a stack framed, a click on that same stack opens the creature window with its buttons, in place of unframing it. The frame goes. Hovering the framed stack says "View Pikeman". It works wherever stacks can be framed: the hero screen, the info box, the town screen's two rows and the meeting of two heroes.
- **The buttons.** Dismiss, Upgrade (only when the stack can be upgraded there) and OK. The window stays until OK (or Escape / Enter) or a button's action ends it; a right-click window still closes on release as before.
- **Dismiss (4.3.2a).** Asks "Are you sure you want to dismiss this army?" (`core.genrltxt.12`) with Yes and No; Yes takes the stack away for good and closes the window. A hero's last stack has no Dismiss button (a hero always keeps one stack); a town garrison's last stack can be dismissed.
- **Upgrade (4.3.2b).** Offered when the stack's creature has an upgrade (`upgradesTo`) and the stack is in a town the player owns, in its garrison or in the visiting hero's army, and that town has built the dwelling of the upgraded creature. On the hero screen and in the info box, a hero standing in such a town counts as visiting it. A Hill Fort (7.16) is another place to upgrade, later.
  - The cost is the upgraded creature's cost minus the creature's, per resource (never below 0), times the number in the stack: 30 Pikemen to Halberdiers is 30 × (75 − 60) = 450 gold.
  - Can afford: "In order to properly train your troops, you will have to spend some gold. Do you still wish them to be upgraded?" (`core.genrltxt.207`) with the cost shown and Yes and No. Yes pays, turns the whole stack into the upgraded creature (same count, same slot) and closes the window.
  - Can't afford: "You cannot afford to upgrade this creature." (`core.genrltxt.314`) with the cost shown and OK; nothing changes.
- Both are saved facts, so they last through a reload.

### What we decided (4.3.2)

- The Upgrade button shows the upgraded creature's picture, as the game does, and reads "Upgrade".
- The buttons' status bar help waits for 2.5's button hovers; its texts (the game's help table) aren't on the wiki.
- The computer doesn't dismiss or upgrade yet.

### What we decided (4.3.2b)

Rechecked for 4.3.2b against the wiki's text table (`core.genrltxt.207`, `314`), the reference engine's creature window (the upgrade's Yes/No question with the total cost shown under it, or the "can't afford" message with OK) and its town upgrade rule (the town must have the dwelling that recruits the upgraded creature), and the wiki's Hill Fort page (which upgrades levels 1 to 4 for less than the town does, so the town charges the full difference).

- The cost is shown under the question as resource pictures with their amounts, one per resource the upgrade costs, as a found resource is shown in a message.
- The meeting of two heroes has no Upgrade button: two heroes never meet inside a town (a hero walking into a town with a visiting hero opens the town screen).
- After an upgrade the stack keeps its slot and count; the resource bar shows what is left.
- The rule (whether a stack can be upgraded where it is, and what it costs) is one pure function in `game/heroes/`, used by the hero screen, the info box and the town screen to show the button, and by the domain module that pays and changes the army.

## Left for later

- The battle (4.3.3).
- Upgrading at a Hill Fort (7.16) and heroes whose specialty upgrades creatures (4.4).
- The computer upgrading its stacks (8.4).
- Creature portraits and their animation (10.1).
- Health Left, the shots left and the spells on the stack, which only a battle has (4.3.3).
