import { MODULE_ID } from "./constants.js";

export function registerSettings() {
  game.settings.register(MODULE_ID, "kingdomData", {
    name: "Kingdom Data",
    scope: "world",
    config: false,
    type: Object,
    default: null,
  });

  game.settings.register(MODULE_ID, "armiesData", {
    name: "Armies Data",
    scope: "world",
    config: false,
    type: Array,
    default: [],
  });

  game.settings.register(MODULE_ID, "hexMapData", {
    name: "Hex Map Data",
    scope: "world",
    config: false,
    type: Object,
    default: {},
  });

  game.settings.register(MODULE_ID, "autoRollEvents", {
    name: "Auto-Roll Kingdom Events",
    hint: "Automatically roll for kingdom events at the start of the Event Phase.",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
  });

  game.settings.register(MODULE_ID, "showTurnReminders", {
    name: "Show Turn Phase Reminders",
    hint: "Display chat reminders when advancing through kingdom turn phases.",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
  });

  game.settings.register(MODULE_ID, "autoCalculateCommodities", {
    name: "Auto-Calculate Commodity Production",
    hint: "Automatically calculate commodity production during the Upkeep Phase.",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
  });

  game.settings.registerMenu(MODULE_ID, "kingdomSetup", {
    name: "Kingdom Setup",
    label: "Open Kingdom Setup",
    hint: "Configure the kingdom name, leadership, and starting values.",
    icon: "fas fa-crown",
    type: KingdomSetupApp,
    restricted: true,
  });
}

// Lightweight placeholder — replaced by full app import in module.js
class KingdomSetupApp extends FormApplication {
  static get defaultOptions() {
    return foundry.utils.mergeObject(super.defaultOptions, {
      title: "Kingdom Setup",
      id: "kingmaker-setup",
      template: "modules/kingmaker2e-auto/templates/kingdom-setup.hbs",
      width: 480,
      closeOnSubmit: true,
    });
  }

  getData() {
    return {
      kingdom: game.settings.get(MODULE_ID, "kingdomData") ?? {},
    };
  }

  async _updateObject(_event, formData) {
    const existing = game.settings.get(MODULE_ID, "kingdomData") ?? {};
    await game.settings.set(MODULE_ID, "kingdomData", {
      ...existing,
      ...formData,
    });
  }
}
