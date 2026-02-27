/**
 * Kingmaker 2e Automation
 * Main module entry point for FoundryVTT PF2e Kingmaker automation.
 */

import { KingdomSheet } from "./apps/KingdomSheet.js";
import { ArmyManager } from "./apps/ArmyManager.js";
import { KingdomTurnApp } from "./apps/KingdomTurnApp.js";
import { KingdomBuilder } from "./kingdom/KingdomBuilder.js";
import { EventResolver } from "./kingdom/EventResolver.js";
import { HexExplorer } from "./kingdom/HexExplorer.js";
import { ArmySystem } from "./army/ArmySystem.js";
import { registerSettings } from "./settings.js";
import { registerHandlebarsHelpers } from "./helpers.js";
import { MODULE_ID, KM_FLAGS } from "./constants.js";

Hooks.once("init", () => {
  console.log(`${MODULE_ID} | Initializing Kingmaker 2e Automation`);

  registerSettings();
  registerHandlebarsHelpers();

  // Expose API on game object
  game.kingmaker2eAuto = {
    KingdomBuilder,
    EventResolver,
    HexExplorer,
    ArmySystem,
  };

  // Load templates
  loadTemplates([
    "modules/kingmaker2e-auto/templates/kingdom-sheet.hbs",
    "modules/kingmaker2e-auto/templates/kingdom-turn.hbs",
    "modules/kingmaker2e-auto/templates/army-manager.hbs",
    "modules/kingmaker2e-auto/templates/event-card.hbs",
    "modules/kingmaker2e-auto/templates/hex-explorer.hbs",
    "modules/kingmaker2e-auto/templates/settlement-view.hbs",
  ]);
});

Hooks.once("ready", () => {
  console.log(`${MODULE_ID} | Ready`);

  if (game.user.isGM) {
    // Ensure kingdom data exists on the world
    if (!game.settings.get(MODULE_ID, "kingdomData")) {
      KingdomBuilder.initializeKingdom();
    }
  }
});

// Register the Kingdom Sheet as a macro-accessible UI
Hooks.on("getSceneControlButtons", (controls) => {
  if (!game.user.isGM) return;

  const bar = controls.find((c) => c.name === "token");
  if (!bar) return;

  bar.tools.push({
    name: "kingmaker-kingdom",
    title: "Kingdom Sheet",
    icon: "fas fa-crown",
    onClick: () => new KingdomSheet().render(true),
    button: true,
  });

  bar.tools.push({
    name: "kingmaker-turn",
    title: "Kingdom Turn",
    icon: "fas fa-calendar-alt",
    onClick: () => new KingdomTurnApp().render(true),
    button: true,
  });

  bar.tools.push({
    name: "kingmaker-army",
    title: "Army Manager",
    icon: "fas fa-shield-alt",
    onClick: () => new ArmyManager().render(true),
    button: true,
  });
});

// Chat command hooks
Hooks.on("chatMessage", (chatLog, message, chatData) => {
  const cmd = message.trim().toLowerCase();

  if (cmd === "/kingdom") {
    new KingdomSheet().render(true);
    return false;
  }
  if (cmd === "/kingdomturn") {
    new KingdomTurnApp().render(true);
    return false;
  }
  if (cmd === "/armies") {
    new ArmyManager().render(true);
    return false;
  }
});
