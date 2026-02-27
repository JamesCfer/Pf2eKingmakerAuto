/**
 * KingdomTurnApp
 * Guides the GM through each phase of a Kingdom Turn.
 */

import { MODULE_ID, TURN_PHASES } from "../constants.js";
import { KingdomBuilder } from "../kingdom/KingdomBuilder.js";
import { EventResolver } from "../kingdom/EventResolver.js";

export class KingdomTurnApp extends Application {
  constructor(...args) {
    super(...args);
    this._currentPhaseIdx = 0;
  }

  static get defaultOptions() {
    return foundry.utils.mergeObject(super.defaultOptions, {
      id: "kingmaker-turn-app",
      title: "Kingdom Turn",
      template: "modules/kingmaker2e-auto/templates/kingdom-turn.hbs",
      width: 560,
      height: 680,
      resizable: true,
    });
  }

  getData() {
    const kingdom = KingdomBuilder.getKingdom() ?? {};
    const phases = TURN_PHASES.map((p, i) => ({
      ...p,
      active: i === this._currentPhaseIdx,
      completed: i < this._currentPhaseIdx,
    }));

    return {
      kingdom,
      phases,
      currentPhase: TURN_PHASES[this._currentPhaseIdx],
      isLastPhase: this._currentPhaseIdx === TURN_PHASES.length - 1,
      isGM: game.user.isGM,
    };
  }

  activateListeners(html) {
    super.activateListeners(html);

    if (!game.user.isGM) return;

    html.find(".phase-next").on("click", async () => {
      await this._advancePhase();
    });

    html.find(".phase-prev").on("click", () => {
      this._currentPhaseIdx = Math.max(0, this._currentPhaseIdx - 1);
      this.render(false);
    });

    html.find(".turn-complete").on("click", async () => {
      await this._completeTurn();
    });

    html.find(".roll-event").on("click", async () => {
      const kingdom = KingdomBuilder.getKingdom();
      const event = await EventResolver.rollForEvent(kingdom);
      if (event) await EventResolver.postEventCard(event, kingdom);
    });
  }

  async _advancePhase() {
    const kingdom = KingdomBuilder.getKingdom();
    const phase = TURN_PHASES[this._currentPhaseIdx];

    if (phase.id === "upkeep") {
      await this._runUpkeep(kingdom);
    } else if (phase.id === "commerce") {
      await this._runCommerce(kingdom);
    } else if (phase.id === "event" && game.settings.get(MODULE_ID, "autoRollEvents")) {
      const event = await EventResolver.rollForEvent(kingdom);
      if (event) await EventResolver.postEventCard(event, kingdom);
    }

    if (game.settings.get(MODULE_ID, "showTurnReminders")) {
      const next = TURN_PHASES[this._currentPhaseIdx + 1];
      if (next) {
        ChatMessage.create({
          content: `<strong>Advancing to ${next.label}.</strong>`,
          speaker: { alias: "Kingdom Turn" },
        });
      }
    }

    this._currentPhaseIdx = Math.min(TURN_PHASES.length - 1, this._currentPhaseIdx + 1);
    this.render(false);
  }

  async _runUpkeep(kingdom) {
    const msgs = [];

    // Pay consumption
    const consumption = this._calculateConsumption(kingdom);
    const food = kingdom.commodities?.food ?? 0;
    if (food >= consumption) {
      kingdom.commodities.food -= consumption;
      msgs.push(`Consumption paid: ${consumption} Food.`);
    } else {
      const deficit = consumption - food;
      kingdom.commodities.food = 0;
      const unrestGain = Math.ceil(deficit / 2);
      await KingdomBuilder.adjustUnrest(kingdom, unrestGain);
      msgs.push(`Food deficit! Gained ${unrestGain} Unrest.`);
    }

    // Reduce unrest by 1 if stability check passes
    const stabilityBonus = KingdomBuilder.skillBonus(kingdom, "defense");
    const roll = await new Roll(`1d20+${stabilityBonus}`).evaluate({ async: true });
    await roll.toMessage({ flavor: "Upkeep Stability Check", speaker: { alias: "Kingdom" } });
    if (roll.total >= 15) {
      await KingdomBuilder.adjustUnrest(kingdom, -1);
      msgs.push("Stability maintained: -1 Unrest.");
    }

    await KingdomBuilder.saveKingdom(kingdom);
    ChatMessage.create({
      content: `<strong>Upkeep Phase:</strong><ul>${msgs.map((m) => `<li>${m}</li>`).join("")}</ul>`,
      speaker: { alias: "Kingdom Turn" },
    });
  }

  async _runCommerce(kingdom) {
    if (!game.settings.get(MODULE_ID, "autoCalculateCommodities")) return;

    const production = this._calculateProduction(kingdom);
    for (const [commodity, amount] of Object.entries(production)) {
      await KingdomBuilder.addCommodity(kingdom, commodity, amount);
    }

    const msgs = Object.entries(production).map(([k, v]) => `+${v} ${k}`);
    ChatMessage.create({
      content: `<strong>Commerce Phase:</strong> Commodity production: ${msgs.join(", ")}.`,
      speaker: { alias: "Kingdom Turn" },
    });
  }

  async _completeTurn() {
    const kingdom = KingdomBuilder.getKingdom();
    kingdom.turn = (kingdom.turn ?? 1) + 1;
    await KingdomBuilder.saveKingdom(kingdom);

    ChatMessage.create({
      content: `<strong>Kingdom Turn ${kingdom.turn - 1} complete.</strong> Beginning Turn ${kingdom.turn}.`,
      speaker: { alias: "Kingdom Turn" },
    });

    this._currentPhaseIdx = 0;
    this.render(false);
  }

  _calculateConsumption(kingdom) {
    const settlements = kingdom.settlements ?? [];
    return settlements.reduce((total, s) => {
      const base = { village: 1, town: 2, city: 4, metropolis: 8 }[s.type] ?? 1;
      return total + base;
    }, 1 + Math.floor((kingdom.size ?? 1) / 5));
  }

  _calculateProduction(kingdom) {
    const production = { food: 0, lumber: 0, ore: 0, stone: 0 };
    const settlements = kingdom.settlements ?? [];

    for (const settlement of settlements) {
      const blocks = settlement.blocks ?? [];
      for (const block of blocks) {
        const lots = block.lots ?? [];
        for (const lot of lots) {
          if (lot.type === "farmland") production.food += 1;
          if (lot.type === "sawmill") production.lumber += 1;
          if (lot.type === "mine") production.ore += 1;
          if (lot.type === "quarry") production.stone += 1;
        }
      }
    }

    return production;
  }
}
