# Kingmaker 2e Automation

A **FoundryVTT** module that automates the Pathfinder 2e Kingmaker kingdom-building rules, mass combat army management, hexploration tracking, and event resolution.

---

## Features

### Kingdom Sheet
- View and edit all four kingdom abilities: **Culture, Economy, Loyalty, Stability**
- Track all 16 kingdom skills with proficiency ranks (Untrained → Legendary)
- Auto-calculated skill bonuses (ability modifier + proficiency)
- **Unrest** and **Ruin** tracking with visual warnings
- Settlement listing by type (Village / Town / City / Metropolis)
- Commodity stock management (Food, Lumber, Ore, Stone, Luxuries)
- Leadership role roster

### Kingdom Turn Automation
- Step-by-step turn tracker covering all six phases:
  1. Upkeep Phase — consumption cost, stability check, unrest reduction
  2. Commerce Phase — auto-calculates commodity production
  3. Leadership Activities Phase
  4. Region Activities Phase
  5. Civic Activities Phase
  6. Event Phase — optional auto-roll for kingdom events
- Chat reminders as you advance phases

### Kingdom Events
- Random event resolution with a d100 event table (8 built-in events)
- Automatic skill check prompts for the governing skill
- Applies effects (unrest, ruin, commodities, resource points) on resolution
- Degree-of-success outcomes (Critical Success / Success / Failure / Critical Failure)

### Hex Exploration
- Track explored and claimed hexes (axial coordinate system)
- **Explore Hex** and **Claim Hex** activities with automated skill checks
- Per-terrain exploration DCs
- Kingdom size auto-updates when a hex is claimed

### Army Manager (Mass Combat)
- Create and manage party, allied, and enemy armies
- Quick-roll **Strike**, **Morale**, and **Scouting** checks
- HP tracking with a visual health bar
- Condition badges (routed, etc.)
- Recruit Army via kingdom Warfare skill check

---

## Installation

Install directly in FoundryVTT using the manifest URL:

```
https://raw.githubusercontent.com/JamesCfer/Pf2eKingmakerAuto/main/module.json
```

Or clone this repository into your FoundryVTT `Data/modules/` folder:

```bash
cd /path/to/FoundryVTT/Data/modules
git clone https://github.com/JamesCfer/Pf2eKingmakerAuto.git kingmaker2e-auto
```

---

## Requirements

| Requirement | Version |
|---|---|
| FoundryVTT | 11+ (verified on 12) |
| PF2e System | 5.0.0+ |

---

## Usage

Once the module is enabled in a PF2e world, three toolbar buttons appear on the Token layer:

| Button | Opens |
|---|---|
| Crown icon | Kingdom Sheet |
| Calendar icon | Kingdom Turn tracker |
| Shield icon | Army Manager |

Chat commands also work:
- `/kingdom` — Kingdom Sheet
- `/kingdomturn` — Kingdom Turn
- `/armies` — Army Manager

### Programmatic API

All core systems are exposed on `game.kingmaker2eAuto`:

```js
// Get the current kingdom
const kingdom = game.kingmaker2eAuto.KingdomBuilder.getKingdom();

// Adjust unrest
await game.kingmaker2eAuto.KingdomBuilder.adjustUnrest(kingdom, +2);

// Explore a hex (axial coordinates)
await game.kingmaker2eAuto.HexExplorer.exploreHex(3, -1, kingdom);

// Roll for a kingdom event
const event = await game.kingmaker2eAuto.EventResolver.rollForEvent(kingdom);
```

---

## Module Settings

| Setting | Default | Description |
|---|---|---|
| Auto-Roll Kingdom Events | ✅ On | Automatically rolls for events during the Event Phase |
| Show Turn Phase Reminders | ✅ On | Posts chat messages when advancing phases |
| Auto-Calculate Commodity Production | ✅ On | Computes production from settlement lots in Commerce Phase |

---

## File Structure

```
kingmaker2e-auto/
├── module.json           # FoundryVTT module manifest
├── package.json
├── lang/
│   └── en.json           # English localisation strings
├── src/
│   ├── module.js         # Entry point — hooks, API registration
│   ├── constants.js      # Shared constants and default data
│   ├── settings.js       # Game settings registration
│   ├── helpers.js        # Handlebars helpers
│   ├── apps/
│   │   ├── KingdomSheet.js
│   │   ├── KingdomTurnApp.js
│   │   └── ArmyManager.js
│   ├── kingdom/
│   │   ├── KingdomBuilder.js
│   │   ├── EventResolver.js
│   │   └── HexExplorer.js
│   └── army/
│       └── ArmySystem.js
├── styles/
│   └── kingmaker2e-auto.css
└── templates/
    ├── kingdom-sheet.hbs
    ├── kingdom-turn.hbs
    ├── army-manager.hbs
    ├── event-card.hbs
    ├── hex-explorer.hbs
    └── settlement-view.hbs
```

---

## License

MIT — see [LICENSE](LICENSE) for details.
