/**
 * ArmyManager
 * Application window for managing armies in Kingmaker mass combat.
 */

import { ArmySystem } from "../army/ArmySystem.js";

export class ArmyManager extends Application {
  static get defaultOptions() {
    return foundry.utils.mergeObject(super.defaultOptions, {
      id: "kingmaker-army-manager",
      title: "Army Manager",
      template: "modules/kingmaker2e-auto/templates/army-manager.hbs",
      width: 640,
      height: 560,
      resizable: true,
    });
  }

  getData() {
    return {
      armies: ArmySystem.getArmies(),
      isGM: game.user.isGM,
    };
  }

  activateListeners(html) {
    super.activateListeners(html);

    html.find(".army-create").on("click", async () => {
      await ArmySystem.createArmy({ name: "New Army" });
      this.render(false);
    });

    html.find(".army-delete").on("click", async (event) => {
      const id = event.currentTarget.dataset.armyId;
      const confirmed = await Dialog.confirm({
        title: "Delete Army",
        content: "Are you sure you want to disband this army?",
      });
      if (confirmed) {
        await ArmySystem.deleteArmy(id);
        this.render(false);
      }
    });

    html.find(".army-attack").on("click", async (event) => {
      const id = event.currentTarget.dataset.armyId;
      const armies = ArmySystem.getArmies();
      const army = armies.find((a) => a.id === id);
      if (!army) return;

      const targetAC = parseInt(
        await Dialog.prompt({
          title: "Army Attack",
          content: `<label>Target AC:</label><input type="number" id="target-ac" value="14">`,
          callback: (html) => html.find("#target-ac").val(),
        })
      );

      await ArmySystem.rollAttack(army, targetAC);
    });

    html.find(".army-morale").on("click", async (event) => {
      const id = event.currentTarget.dataset.armyId;
      const armies = ArmySystem.getArmies();
      const army = armies.find((a) => a.id === id);
      if (!army) return;

      await ArmySystem.rollMorale(army, 15);
    });

    html.find(".army-hp-adjust").on("click", async (event) => {
      const id = event.currentTarget.dataset.armyId;
      const delta = parseInt(event.currentTarget.dataset.delta);
      if (delta < 0) {
        await ArmySystem.applyDamage(id, Math.abs(delta));
      } else {
        const armies = ArmySystem.getArmies();
        const army = armies.find((a) => a.id === id);
        if (army) {
          army.hp = Math.min(army.maxHp, army.hp + delta);
          await ArmySystem.saveArmies(armies);
        }
      }
      this.render(false);
    });
  }
}
