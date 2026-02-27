/**
 * ArmySystem
 * Manages armies for Kingmaker 2e mass combat.
 */

import { MODULE_ID, ARMY_STATS } from "../constants.js";

export class ArmySystem {
  /**
   * Load all armies from world settings.
   */
  static getArmies() {
    return game.settings.get(MODULE_ID, "armiesData") ?? [];
  }

  /**
   * Persist all armies.
   */
  static async saveArmies(armies) {
    await game.settings.set(MODULE_ID, "armiesData", armies);
  }

  /**
   * Create a new army and add it to the list.
   */
  static async createArmy(data = {}) {
    const armies = this.getArmies();
    const army = {
      id: foundry.utils.randomID(),
      name: data.name ?? "New Army",
      type: data.type ?? "infantry",
      level: data.level ?? 1,
      alignment: data.alignment ?? "party",
      attack: data.attack ?? 2,
      scouting: data.scouting ?? 2,
      ac: data.ac ?? 14,
      maneuver: data.maneuver ?? 0,
      morale: data.morale ?? 0,
      hp: data.hp ?? 4,
      maxHp: data.maxHp ?? 4,
      potency: data.potency ?? 0,
      recruitment_dc: data.recruitment_dc ?? 15,
      conditions: [],
      tactics: [],
      gear: [],
    };
    armies.push(army);
    await this.saveArmies(armies);
    return army;
  }

  /**
   * Update an existing army by ID.
   */
  static async updateArmy(id, updates) {
    const armies = this.getArmies();
    const idx = armies.findIndex((a) => a.id === id);
    if (idx < 0) return null;
    armies[idx] = foundry.utils.mergeObject(armies[idx], updates);
    await this.saveArmies(armies);
    return armies[idx];
  }

  /**
   * Delete an army by ID.
   */
  static async deleteArmy(id) {
    const armies = this.getArmies().filter((a) => a.id !== id);
    await this.saveArmies(armies);
  }

  /**
   * Roll Army Attack (Strike).
   */
  static async rollAttack(army, targetAC, multiattack = 0) {
    const penalty = multiattack * -5;
    const bonus = army.attack + army.potency + penalty;
    const formula = bonus >= 0 ? `1d20+${bonus}` : `1d20${bonus}`;
    const roll = await new Roll(formula).evaluate({ async: true });

    await roll.toMessage({
      flavor: `${army.name} Attack${multiattack > 0 ? ` (MAP ${penalty})` : ""}`,
      speaker: { alias: army.name },
    });

    const hit = roll.total >= targetAC;
    const crit = roll.total >= targetAC + 10 || roll.result === "20";

    if (crit) {
      ChatMessage.create({
        content: `<strong>Critical Hit!</strong> ${army.name} deals extra damage.`,
        speaker: { alias: army.name },
      });
    } else if (hit) {
      ChatMessage.create({
        content: `<strong>Hit!</strong> ${army.name} strikes true.`,
        speaker: { alias: army.name },
      });
    } else {
      ChatMessage.create({
        content: `<strong>Miss.</strong> ${army.name}'s attack fails to connect.`,
        speaker: { alias: army.name },
      });
    }

    return { total: roll.total, hit, crit };
  }

  /**
   * Roll Army Morale check.
   */
  static async rollMorale(army, dc) {
    const bonus = army.morale;
    const formula = bonus >= 0 ? `1d20+${bonus}` : `1d20${bonus}`;
    const roll = await new Roll(formula).evaluate({ async: true });

    await roll.toMessage({
      flavor: `${army.name} Morale Check (DC ${dc})`,
      speaker: { alias: army.name },
    });

    const success = roll.total >= dc;
    if (!success) {
      ChatMessage.create({
        content: `<strong>Morale broken!</strong> ${army.name} becomes routed.`,
        speaker: { alias: army.name },
      });
      await this.addCondition(army.id, "routed");
    }

    return { total: roll.total, success };
  }

  /**
   * Roll Scouting check.
   */
  static async rollScouting(army, dc) {
    const bonus = army.scouting;
    const formula = bonus >= 0 ? `1d20+${bonus}` : `1d20${bonus}`;
    const roll = await new Roll(formula).evaluate({ async: true });

    await roll.toMessage({
      flavor: `${army.name} Scouting Check (DC ${dc})`,
      speaker: { alias: army.name },
    });

    return { total: roll.total, success: roll.total >= dc };
  }

  /**
   * Apply damage to an army and check for destruction.
   */
  static async applyDamage(armyId, damage) {
    const armies = this.getArmies();
    const army = armies.find((a) => a.id === armyId);
    if (!army) return null;

    army.hp = Math.max(0, army.hp - damage);

    if (army.hp <= 0) {
      ChatMessage.create({
        content: `<strong>${army.name} has been destroyed!</strong>`,
        speaker: { alias: "Battle" },
      });
    }

    await this.saveArmies(armies);
    return army;
  }

  /**
   * Add a condition to an army.
   */
  static async addCondition(armyId, condition) {
    const armies = this.getArmies();
    const army = armies.find((a) => a.id === armyId);
    if (!army) return;

    if (!army.conditions.includes(condition)) {
      army.conditions.push(condition);
      await this.saveArmies(armies);
    }
  }

  /**
   * Remove a condition from an army.
   */
  static async removeCondition(armyId, condition) {
    const armies = this.getArmies();
    const army = armies.find((a) => a.id === armyId);
    if (!army) return;

    army.conditions = army.conditions.filter((c) => c !== condition);
    await this.saveArmies(armies);
  }

  /**
   * Recruit a new army via a kingdom skill check.
   */
  static async recruitArmy(kingdom, armyData) {
    const { KingdomBuilder } = await import("../kingdom/KingdomBuilder.js");
    const bonus = KingdomBuilder.skillBonus(kingdom, "warfare");
    const dc = armyData.recruitment_dc ?? 15;
    const formula = bonus >= 0 ? `1d20+${bonus}` : `1d20${bonus}`;
    const roll = await new Roll(formula).evaluate({ async: true });

    await roll.toMessage({
      flavor: `Recruit Army: ${armyData.name ?? "New Army"} (DC ${dc})`,
      speaker: { alias: "Kingdom" },
    });

    if (roll.total >= dc) {
      const army = await this.createArmy(armyData);
      ChatMessage.create({
        content: `<strong>${army.name} recruited!</strong>`,
        speaker: { alias: "Kingdom" },
      });
      return army;
    }

    ChatMessage.create({
      content: `<strong>Recruitment failed.</strong> Not enough resources or support.`,
      speaker: { alias: "Kingdom" },
    });
    return null;
  }
}
