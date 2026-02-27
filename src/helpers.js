import { MODULE_ID } from "./constants.js";

export function registerHandlebarsHelpers() {
  Handlebars.registerHelper("km-ability-mod", (score) => {
    const mod = Math.floor((score - 10) / 2);
    return mod >= 0 ? `+${mod}` : `${mod}`;
  });

  Handlebars.registerHelper("km-proficiency-label", (rank) => {
    const labels = {
      0: "Untrained",
      2: "Trained",
      4: "Expert",
      6: "Master",
      8: "Legendary",
    };
    return labels[rank] ?? "Untrained";
  });

  Handlebars.registerHelper("km-ruin-class", (value, threshold) => {
    if (value >= threshold) return "ruin-critical";
    if (value >= threshold * 0.75) return "ruin-warning";
    return "";
  });

  Handlebars.registerHelper("km-terrain-icon", (terrain) => {
    const icons = {
      plains: "fa-seedling",
      hills: "fa-mountain",
      forest: "fa-tree",
      swamp: "fa-water",
      mountains: "fa-mountain",
      river: "fa-tint",
      lake: "fa-water",
      ruins: "fa-landmark",
      dungeon: "fa-dungeon",
      farmland: "fa-tractor",
      settlement: "fa-city",
    };
    return icons[terrain] ?? "fa-map-marker";
  });

  Handlebars.registerHelper("km-settlement-type-label", (type) => {
    const labels = {
      village: "Village",
      town: "Town",
      city: "City",
      metropolis: "Metropolis",
    };
    return labels[type] ?? type;
  });

  Handlebars.registerHelper("km-repeat", (count, options) => {
    let result = "";
    for (let i = 0; i < count; i++) {
      result += options.fn({ index: i });
    }
    return result;
  });

  Handlebars.registerHelper("km-unrest-class", (unrest) => {
    if (unrest >= 15) return "unrest-critical";
    if (unrest >= 10) return "unrest-high";
    if (unrest >= 5) return "unrest-moderate";
    return "";
  });
}
