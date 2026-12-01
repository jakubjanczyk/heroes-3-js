# Creature info window (4.3)

The window that shows a stack's creature: its stats, morale, luck and what it can do. The roadmap's "Click on stack to see creature details" (4.3), which the info box's "Right-clicking a unit opens its creature info window" (2.4b) waits for.

## Parts

- **4.3.1 The window on a right-click** (this part): holding the right button on a stack in the hero screen's army, the info box's army, or a town's garrison or visiting hero row shows the window until the button is released, as the other right-click popups do.
- **4.3.2 Dismiss and Upgrade**: a click on the stack that is already framed opens the window with its buttons: Dismiss (asks first), Upgrade in a town with the upgraded dwelling, and OK.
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

## Left for later

- Dismiss, Upgrade and OK (4.3.2); the battle (4.3.3).
- Creature portraits and their animation (10.1).
- Health Left, the shots left and the spells on the stack, which only a battle has (4.3.3).
