/**
 * HexExplorer
 * Manages the hex map, exploration, and claiming for Kingmaker.
 */

import { MODULE_ID, TERRAIN_TYPES } from "../constants.js";
import { KingdomBuilder } from "./KingdomBuilder.js";

export class HexExplorer {
  /**
   * Load hex map data from world settings.
   */
  static getHexMap() {
    return game.settings.get(MODULE_ID, "hexMapData") ?? {};
  }

  /**
   * Persist hex map data.
   */
  static async saveHexMap(hexMap) {
    await game.settings.set(MODULE_ID, "hexMapData", hexMap);
  }

  /**
   * Get a specific hex by coordinate key "q,r" (axial coordinates).
   */
  static getHex(q, r) {
    const map = this.getHexMap();
    return map[`${q},${r}`] ?? null;
  }

  /**
   * Create or update a hex.
   */
  static async setHex(q, r, data) {
    const map = this.getHexMap();
    const key = `${q},${r}`;
    map[key] = foundry.utils.mergeObject(map[key] ?? {}, { q, r, ...data });
    await this.saveHexMap(map);
    return map[key];
  }

  /**
   * Roll to explore a hex (Exploration activity).
   * Returns the result and updates the hex state.
   */
  static async exploreHex(q, r, kingdom) {
    const bonus = KingdomBuilder.skillBonus(kingdom, "exploration");
    const formula = bonus >= 0 ? `1d20+${bonus}` : `1d20${bonus}`;
    const roll = await new Roll(formula).evaluate({ async: true });

    const hex = this.getHex(q, r) ?? { q, r, terrain: "plains" };
    const dc = this._exploreDC(hex.terrain);
    const success = roll.total >= dc;

    await roll.toMessage({
      flavor: `Explore Hex (${q}, ${r}) — ${hex.terrain}`,
      speaker: { alias: "Kingdom" },
    });

    if (success) {
      await this.setHex(q, r, { explored: true });
      ChatMessage.create({
        content: `<strong>Hex (${q}, ${r}) explored!</strong> The party charts the ${hex.terrain}.`,
        speaker: { alias: "Exploration" },
      });
    } else {
      ChatMessage.create({
        content: `<strong>Exploration failed</strong> for hex (${q}, ${r}). The terrain remains unmapped.`,
        speaker: { alias: "Exploration" },
      });
    }

    return { success, roll: roll.total, dc };
  }

  /**
   * Claim an explored hex for the kingdom (Claim Hex activity).
   */
  static async claimHex(q, r, kingdom) {
    const hex = this.getHex(q, r);
    if (!hex?.explored) {
      ui.notifications.warn("You must explore a hex before claiming it.");
      return false;
    }
    if (hex.claimed) {
      ui.notifications.warn("This hex is already claimed.");
      return false;
    }

    const bonus = KingdomBuilder.skillBonus(kingdom, "exploration");
    const formula = bonus >= 0 ? `1d20+${bonus}` : `1d20${bonus}`;
    const roll = await new Roll(formula).evaluate({ async: true });
    const dc = 14 + Math.floor(kingdom.level / 2);

    await roll.toMessage({
      flavor: `Claim Hex (${q}, ${r})`,
      speaker: { alias: "Kingdom" },
    });

    if (roll.total >= dc) {
      await this.setHex(q, r, { claimed: true });
      kingdom.size = (kingdom.size ?? 0) + 1;
      await KingdomBuilder.saveKingdom(kingdom);
      ChatMessage.create({
        content: `<strong>Hex (${q}, ${r}) claimed!</strong> Kingdom size is now ${kingdom.size}.`,
        speaker: { alias: "Exploration" },
      });
      return true;
    }

    ChatMessage.create({
      content: `<strong>Claim Hex failed</strong> for (${q}, ${r}). Try again next turn.`,
      speaker: { alias: "Exploration" },
    });
    return false;
  }

  /**
   * Get terrain types for a dropdown.
   */
  static terrainOptions() {
    return TERRAIN_TYPES.map((t) => ({ value: t, label: t.charAt(0).toUpperCase() + t.slice(1) }));
  }

  /**
   * Return the exploration DC for a terrain type.
   */
  static _exploreDC(terrain) {
    const dcs = {
      plains: 12,
      hills: 14,
      forest: 15,
      swamp: 17,
      mountains: 18,
      river: 13,
      lake: 14,
      ruins: 16,
      dungeon: 18,
      farmland: 10,
      settlement: 10,
    };
    return dcs[terrain] ?? 14;
  }
}
