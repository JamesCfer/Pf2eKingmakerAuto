/**
 * EventResolver
 * Handles rolling and resolving kingdom events during the Event Phase.
 */

import { MODULE_ID, KINGDOM_SKILLS } from "../constants.js";
import { KingdomBuilder } from "./KingdomBuilder.js";

export class EventResolver {
  /**
   * Roll on the random kingdom event table.
   * Returns the event data or null if no event occurs.
   */
  static async rollForEvent(kingdom) {
    // Roll 1d20; on 1–16 no event (base), modified by unrest
    const unrestMod = Math.floor((kingdom.unrest ?? 0) / 5);
    const threshold = Math.max(1, 16 - unrestMod);

    const roll = await new Roll("1d20").evaluate({ async: true });

    await roll.toMessage({
      flavor: "Kingdom Event Check",
      speaker: { alias: "Kingdom" },
    });

    if (roll.total <= threshold) {
      ChatMessage.create({
        content: `<strong>No Kingdom Event</strong> this turn (rolled ${roll.total}, needed > ${threshold}).`,
        speaker: { alias: "Kingdom" },
      });
      return null;
    }

    // Roll on the event table
    const eventRoll = await new Roll("1d100").evaluate({ async: true });
    const event = this._getEventByRoll(eventRoll.total, kingdom);

    await eventRoll.toMessage({
      flavor: `Event Table Roll → ${event.name}`,
      speaker: { alias: "Kingdom" },
    });

    return event;
  }

  /**
   * Present the event card in chat for the GM.
   */
  static async postEventCard(event, kingdom) {
    const content = await renderTemplate(
      "modules/kingmaker2e-auto/templates/event-card.hbs",
      { event, kingdom }
    );

    ChatMessage.create({
      content,
      speaker: { alias: "Kingdom Events" },
      type: CONST.CHAT_MESSAGE_TYPES.OTHER,
    });
  }

  /**
   * Resolve an event's outcome based on the kingdom's skill check result.
   */
  static async resolveEvent(event, kingdom, checkResult) {
    const degree = this._getDegreeOfSuccess(checkResult, event.dc);
    const outcome = event.outcomes[degree];

    let chatContent = `<h3>${event.name} — ${this._degreeLabel(degree)}</h3>`;
    chatContent += `<p>${outcome.description}</p>`;

    // Apply outcome effects
    if (outcome.effects) {
      for (const effect of outcome.effects) {
        await this._applyEffect(effect, kingdom);
        chatContent += `<p><em>${effect.label}</em></p>`;
      }
    }

    await KingdomBuilder.saveKingdom(kingdom);

    ChatMessage.create({
      content: chatContent,
      speaker: { alias: "Kingdom Events" },
    });

    return degree;
  }

  /**
   * Roll the skill check for an event.
   */
  static async rollSkillCheck(skillId, kingdom) {
    const bonus = KingdomBuilder.skillBonus(kingdom, skillId);
    const formula = bonus >= 0 ? `1d20+${bonus}` : `1d20${bonus}`;
    const roll = await new Roll(formula).evaluate({ async: true });

    await roll.toMessage({
      flavor: `Kingdom Skill Check: ${skillId}`,
      speaker: { alias: "Kingdom" },
    });

    return roll.total;
  }

  // -----------------------------------------------------------------------
  // Private helpers
  // -----------------------------------------------------------------------

  static _getDegreeOfSuccess(total, dc) {
    const diff = total - dc;
    if (diff >= 10) return "criticalSuccess";
    if (diff >= 0) return "success";
    if (diff >= -9) return "failure";
    return "criticalFailure";
  }

  static _degreeLabel(degree) {
    return {
      criticalSuccess: "Critical Success",
      success: "Success",
      failure: "Failure",
      criticalFailure: "Critical Failure",
    }[degree] ?? degree;
  }

  static async _applyEffect(effect, kingdom) {
    switch (effect.type) {
      case "unrest":
        await KingdomBuilder.adjustUnrest(kingdom, effect.value);
        break;
      case "commodity":
        await KingdomBuilder.addCommodity(kingdom, effect.commodity, effect.value);
        break;
      case "ruin":
        if (kingdom.ruin?.[effect.ruin]) {
          kingdom.ruin[effect.ruin].value = Math.max(
            0,
            (kingdom.ruin[effect.ruin].value ?? 0) + effect.value
          );
        }
        break;
      case "resource_points":
        kingdom.resource_points = Math.max(
          0,
          (kingdom.resource_points ?? 0) + effect.value
        );
        break;
    }
  }

  static _getEventByRoll(roll, kingdom) {
    // Simplified event table — a full implementation would load from a compendium
    const table = this._eventTable;
    for (const entry of table) {
      if (roll >= entry.min && roll <= entry.max) {
        return entry;
      }
    }
    return table[table.length - 1];
  }

  static _eventTable = [
    {
      min: 1,
      max: 5,
      name: "Bandit Activity",
      skill: "warfare",
      dc: 15,
      description: "Bandits prey on travelers and settlements.",
      outcomes: {
        criticalSuccess: {
          description: "Bandits are captured and resources recovered.",
          effects: [{ type: "resource_points", value: 1, label: "+1 Resource Point" }],
        },
        success: {
          description: "Bandits driven off with minimal losses.",
          effects: [],
        },
        failure: {
          description: "Bandits cause unrest.",
          effects: [{ type: "unrest", value: 1, label: "+1 Unrest" }],
        },
        criticalFailure: {
          description: "Bandit raid devastates a settlement.",
          effects: [
            { type: "unrest", value: 2, label: "+2 Unrest" },
            { type: "commodity", commodity: "food", value: -2, label: "-2 Food" },
          ],
        },
      },
    },
    {
      min: 6,
      max: 15,
      name: "Crop Failure",
      skill: "agriculture",
      dc: 14,
      description: "A season of poor weather threatens the harvest.",
      outcomes: {
        criticalSuccess: {
          description: "Innovative farming techniques save the harvest.",
          effects: [{ type: "commodity", commodity: "food", value: 1, label: "+1 Food" }],
        },
        success: {
          description: "Adequate food stores maintained.",
          effects: [],
        },
        failure: {
          description: "Reduced food production this turn.",
          effects: [{ type: "commodity", commodity: "food", value: -1, label: "-1 Food" }],
        },
        criticalFailure: {
          description: "Famine threatens the kingdom.",
          effects: [
            { type: "commodity", commodity: "food", value: -3, label: "-3 Food" },
            { type: "unrest", value: 2, label: "+2 Unrest" },
          ],
        },
      },
    },
    {
      min: 16,
      max: 30,
      name: "Trade Opportunity",
      skill: "trade",
      dc: 14,
      description: "Merchants offer a lucrative trade deal.",
      outcomes: {
        criticalSuccess: {
          description: "Excellent trade deal secured.",
          effects: [{ type: "resource_points", value: 3, label: "+3 Resource Points" }],
        },
        success: {
          description: "Trade deal accepted.",
          effects: [{ type: "resource_points", value: 1, label: "+1 Resource Point" }],
        },
        failure: {
          description: "Trade deal falls through.",
          effects: [],
        },
        criticalFailure: {
          description: "Merchants leave offended, damaging relations.",
          effects: [{ type: "unrest", value: 1, label: "+1 Unrest" }],
        },
      },
    },
    {
      min: 31,
      max: 50,
      name: "Monster Incursion",
      skill: "warfare",
      dc: 16,
      description: "Monsters threaten settlements or roads.",
      outcomes: {
        criticalSuccess: {
          description: "Monsters defeated; morale boosted.",
          effects: [{ type: "unrest", value: -1, label: "-1 Unrest" }],
        },
        success: {
          description: "Monsters driven away.",
          effects: [],
        },
        failure: {
          description: "Monsters damage infrastructure.",
          effects: [{ type: "unrest", value: 1, label: "+1 Unrest" }],
        },
        criticalFailure: {
          description: "Monsters devastate the region.",
          effects: [
            { type: "unrest", value: 3, label: "+3 Unrest" },
            { type: "ruin", ruin: "decay", value: 1, label: "+1 Decay Ruin" },
          ],
        },
      },
    },
    {
      min: 51,
      max: 65,
      name: "Natural Disaster",
      skill: "engineering",
      dc: 15,
      description: "Flood, wildfire, or earthquake strikes the kingdom.",
      outcomes: {
        criticalSuccess: {
          description: "Preparations minimize damage completely.",
          effects: [],
        },
        success: {
          description: "Damage is contained.",
          effects: [{ type: "commodity", commodity: "lumber", value: -1, label: "-1 Lumber" }],
        },
        failure: {
          description: "Significant damage to infrastructure.",
          effects: [
            { type: "commodity", commodity: "stone", value: -2, label: "-2 Stone" },
            { type: "unrest", value: 1, label: "+1 Unrest" },
          ],
        },
        criticalFailure: {
          description: "Catastrophic damage.",
          effects: [
            { type: "unrest", value: 4, label: "+4 Unrest" },
            { type: "ruin", ruin: "decay", value: 2, label: "+2 Decay Ruin" },
          ],
        },
      },
    },
    {
      min: 66,
      max: 80,
      name: "Political Scandal",
      skill: "politics",
      dc: 15,
      description: "A leader is accused of corruption or misconduct.",
      outcomes: {
        criticalSuccess: {
          description: "Scandal disproven; reputation improved.",
          effects: [{ type: "unrest", value: -1, label: "-1 Unrest" }],
        },
        success: {
          description: "Scandal managed quietly.",
          effects: [],
        },
        failure: {
          description: "Public loses faith in leadership.",
          effects: [
            { type: "unrest", value: 2, label: "+2 Unrest" },
            { type: "ruin", ruin: "corruption", value: 1, label: "+1 Corruption Ruin" },
          ],
        },
        criticalFailure: {
          description: "Scandal causes political crisis.",
          effects: [
            { type: "unrest", value: 4, label: "+4 Unrest" },
            { type: "ruin", ruin: "corruption", value: 2, label: "+2 Corruption Ruin" },
          ],
        },
      },
    },
    {
      min: 81,
      max: 90,
      name: "Immigrant Wave",
      skill: "politics",
      dc: 13,
      description: "A wave of settlers seeks refuge in your kingdom.",
      outcomes: {
        criticalSuccess: {
          description: "Immigrants integrate perfectly, boosting the kingdom.",
          effects: [{ type: "resource_points", value: 2, label: "+2 Resource Points" }],
        },
        success: {
          description: "Immigrants settle peacefully.",
          effects: [{ type: "resource_points", value: 1, label: "+1 Resource Point" }],
        },
        failure: {
          description: "Integration is rocky; minor unrest.",
          effects: [{ type: "unrest", value: 1, label: "+1 Unrest" }],
        },
        criticalFailure: {
          description: "Immigrants cause significant social strain.",
          effects: [
            { type: "unrest", value: 2, label: "+2 Unrest" },
            { type: "ruin", ruin: "strife", value: 1, label: "+1 Strife Ruin" },
          ],
        },
      },
    },
    {
      min: 91,
      max: 100,
      name: "Remarkable Treasure",
      skill: "exploration",
      dc: 14,
      description: "Explorers discover an ancient cache of wealth.",
      outcomes: {
        criticalSuccess: {
          description: "Treasure recovered in full.",
          effects: [{ type: "resource_points", value: 4, label: "+4 Resource Points" }],
        },
        success: {
          description: "Significant treasure recovered.",
          effects: [{ type: "resource_points", value: 2, label: "+2 Resource Points" }],
        },
        failure: {
          description: "Treasure partially looted before recovery.",
          effects: [{ type: "resource_points", value: 1, label: "+1 Resource Point" }],
        },
        criticalFailure: {
          description: "Expedition ends in disaster.",
          effects: [{ type: "unrest", value: 1, label: "+1 Unrest" }],
        },
      },
    },
  ];
}
