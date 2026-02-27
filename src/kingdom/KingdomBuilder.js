/**
 * KingdomBuilder
 * Handles initialization and persistence of kingdom data.
 */

import { MODULE_ID, DEFAULT_KINGDOM, KINGDOM_SKILLS, KINGDOM_ABILITIES } from "../constants.js";

export class KingdomBuilder {
  /**
   * Initialize a blank kingdom in world settings.
   */
  static async initializeKingdom(overrides = {}) {
    const data = foundry.utils.mergeObject(
      foundry.utils.deepClone(DEFAULT_KINGDOM),
      overrides
    );

    // Set trained proficiency (rank 2) for all skills
    for (const skill of KINGDOM_SKILLS) {
      data.skills[skill] = { rank: 0 };
    }

    await game.settings.set(MODULE_ID, "kingdomData", data);
    console.log(`${MODULE_ID} | Kingdom initialized:`, data.name);
    return data;
  }

  /**
   * Retrieve the current kingdom data from world settings.
   */
  static getKingdom() {
    return game.settings.get(MODULE_ID, "kingdomData");
  }

  /**
   * Persist updated kingdom data.
   */
  static async saveKingdom(data) {
    await game.settings.set(MODULE_ID, "kingdomData", data);
  }

  /**
   * Calculate the ability modifier (bonus) for a kingdom ability score.
   */
  static abilityModifier(score) {
    return Math.floor((score - 10) / 2);
  }

  /**
   * Compute the skill bonus for a given skill.
   * bonus = ability modifier + proficiency bonus (rank + level) + item bonuses
   */
  static skillBonus(kingdom, skillId) {
    const skillDef = this._skillAbilityMap[skillId];
    if (!skillDef) return 0;

    const abilityScore = kingdom.abilities[skillDef.ability]?.value ?? 10;
    const abilityMod = this.abilityModifier(abilityScore);
    const rank = kingdom.skills[skillId]?.rank ?? 0;
    const profBonus = rank > 0 ? rank + kingdom.level : 0;
    const itemBonus = kingdom.skills[skillId]?.itemBonus ?? 0;

    return abilityMod + profBonus + itemBonus;
  }

  /**
   * Increase kingdom level and apply any level-up bonuses.
   */
  static async levelUp(kingdom) {
    kingdom.level = (kingdom.level ?? 1) + 1;
    kingdom.xp = kingdom.xp - this.xpThreshold(kingdom.level - 1);
    await this.saveKingdom(kingdom);
    return kingdom;
  }

  static xpThreshold(level) {
    // PF2e Kingmaker uses 1000 XP per level
    return 1000;
  }

  /**
   * Add or remove unrest, clamping to valid range [0, 20].
   */
  static async adjustUnrest(kingdom, delta) {
    kingdom.unrest = Math.max(0, Math.min(20, (kingdom.unrest ?? 0) + delta));
    await this.saveKingdom(kingdom);
    return kingdom;
  }

  /**
   * Add commodity resources.
   */
  static async addCommodity(kingdom, type, amount) {
    if (!kingdom.commodities) kingdom.commodities = {};
    kingdom.commodities[type] = (kingdom.commodities[type] ?? 0) + amount;
    await this.saveKingdom(kingdom);
    return kingdom;
  }

  /**
   * Add a settlement to the kingdom.
   */
  static async addSettlement(kingdom, settlementData) {
    if (!kingdom.settlements) kingdom.settlements = [];
    kingdom.settlements.push({
      id: foundry.utils.randomID(),
      name: settlementData.name ?? "New Settlement",
      type: settlementData.type ?? "village",
      blocks: settlementData.blocks ?? [],
      waterBorders: settlementData.waterBorders ?? 0,
    });
    await this.saveKingdom(kingdom);
    return kingdom;
  }

  // Mapping of skills to their governing ability
  static _skillAbilityMap = {
    agriculture: { ability: "stability" },
    arts: { ability: "culture" },
    boating: { ability: "economy" },
    defense: { ability: "stability" },
    engineering: { ability: "stability" },
    exploration: { ability: "economy" },
    folklore: { ability: "culture" },
    industry: { ability: "economy" },
    intrigue: { ability: "loyalty" },
    magic: { ability: "culture" },
    politics: { ability: "loyalty" },
    scholarship: { ability: "culture" },
    statecraft: { ability: "loyalty" },
    trade: { ability: "economy" },
    warfare: { ability: "loyalty" },
    wilderness: { ability: "stability" },
  };
}
