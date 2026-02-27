/**
 * KingdomSheet
 * Main application window for viewing and editing kingdom data.
 */

import { MODULE_ID, KINGDOM_ABILITIES, KINGDOM_SKILLS, LEADERSHIP_ROLES, COMMODITIES } from "../constants.js";
import { KingdomBuilder } from "../kingdom/KingdomBuilder.js";

export class KingdomSheet extends Application {
  static get defaultOptions() {
    return foundry.utils.mergeObject(super.defaultOptions, {
      id: "kingmaker-kingdom-sheet",
      title: "Kingdom Sheet",
      template: "modules/kingmaker2e-auto/templates/kingdom-sheet.hbs",
      width: 720,
      height: 800,
      resizable: true,
      tabs: [
        {
          navSelector: ".sheet-tabs",
          contentSelector: ".sheet-body",
          initial: "summary",
        },
      ],
    });
  }

  getData() {
    const kingdom = KingdomBuilder.getKingdom() ?? {};

    // Enrich skills with computed bonuses
    const skills = {};
    for (const skillId of KINGDOM_SKILLS) {
      const rank = kingdom.skills?.[skillId]?.rank ?? 0;
      const bonus = KingdomBuilder.skillBonus(kingdom, skillId);
      skills[skillId] = {
        id: skillId,
        label: this._skillLabel(skillId),
        rank,
        bonus,
        profLabel: this._rankLabel(rank),
      };
    }

    // Enrich abilities with modifiers
    const abilities = {};
    for (const abilityId of KINGDOM_ABILITIES) {
      const score = kingdom.abilities?.[abilityId]?.value ?? 10;
      abilities[abilityId] = {
        id: abilityId,
        label: abilityId.charAt(0).toUpperCase() + abilityId.slice(1),
        score,
        modifier: KingdomBuilder.abilityModifier(score),
      };
    }

    return {
      kingdom,
      abilities,
      skills,
      leadershipRoles: LEADERSHIP_ROLES,
      commodities: COMMODITIES,
      isGM: game.user.isGM,
    };
  }

  activateListeners(html) {
    super.activateListeners(html);

    if (!game.user.isGM) return;

    // Ability score adjustments
    html.find(".ability-adjust").on("click", async (event) => {
      const ability = event.currentTarget.dataset.ability;
      const delta = parseInt(event.currentTarget.dataset.delta);
      const kingdom = KingdomBuilder.getKingdom();
      kingdom.abilities[ability].value = Math.max(
        8,
        Math.min(20, kingdom.abilities[ability].value + delta)
      );
      await KingdomBuilder.saveKingdom(kingdom);
      this.render(false);
    });

    // Skill proficiency cycle
    html.find(".skill-rank-toggle").on("click", async (event) => {
      const skillId = event.currentTarget.dataset.skill;
      const kingdom = KingdomBuilder.getKingdom();
      const ranks = [0, 2, 4, 6, 8];
      const current = kingdom.skills[skillId]?.rank ?? 0;
      const nextIdx = (ranks.indexOf(current) + 1) % ranks.length;
      kingdom.skills[skillId] = { ...kingdom.skills[skillId], rank: ranks[nextIdx] };
      await KingdomBuilder.saveKingdom(kingdom);
      this.render(false);
    });

    // Unrest adjustments
    html.find(".unrest-adjust").on("click", async (event) => {
      const delta = parseInt(event.currentTarget.dataset.delta);
      const kingdom = KingdomBuilder.getKingdom();
      await KingdomBuilder.adjustUnrest(kingdom, delta);
      this.render(false);
    });

    // Commodity adjustments
    html.find(".commodity-adjust").on("click", async (event) => {
      const commodity = event.currentTarget.dataset.commodity;
      const delta = parseInt(event.currentTarget.dataset.delta);
      const kingdom = KingdomBuilder.getKingdom();
      await KingdomBuilder.addCommodity(kingdom, commodity, delta);
      this.render(false);
    });

    // Kingdom name edit
    html.find(".kingdom-name").on("change", async (event) => {
      const kingdom = KingdomBuilder.getKingdom();
      kingdom.name = event.currentTarget.value;
      await KingdomBuilder.saveKingdom(kingdom);
    });
  }

  _skillLabel(skillId) {
    return skillId.charAt(0).toUpperCase() + skillId.slice(1);
  }

  _rankLabel(rank) {
    return { 0: "U", 2: "T", 4: "E", 6: "M", 8: "L" }[rank] ?? "U";
  }
}
