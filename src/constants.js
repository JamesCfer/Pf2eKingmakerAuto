/**
 * Module-wide constants for Kingmaker 2e Automation.
 */

export const MODULE_ID = "kingmaker2e-auto";

export const KM_FLAGS = {
  KINGDOM: "kingdom",
  ARMIES: "armies",
  HEX_MAP: "hexMap",
  TURN: "currentTurn",
};

// Kingdom abilities
export const KINGDOM_ABILITIES = ["culture", "economy", "loyalty", "stability"];

// Kingdom skill list (PF2e Kingmaker)
export const KINGDOM_SKILLS = [
  "agriculture",
  "arts",
  "boating",
  "defense",
  "engineering",
  "exploration",
  "folklore",
  "industry",
  "intrigue",
  "magic",
  "politics",
  "scholarship",
  "statecraft",
  "trade",
  "warfare",
  "wilderness",
];

// Kingdom turn phases
export const TURN_PHASES = [
  { id: "upkeep", label: "Upkeep Phase" },
  { id: "commerce", label: "Commerce Phase" },
  { id: "leadership", label: "Leadership Activities Phase" },
  { id: "region", label: "Region Activities Phase" },
  { id: "civic", label: "Civic Activities Phase" },
  { id: "event", label: "Event Phase" },
];

// Leadership roles
export const LEADERSHIP_ROLES = [
  "ruler",
  "counselor",
  "general",
  "emissary",
  "magister",
  "treasurer",
  "viceroy",
  "warden",
];

// Settlement types
export const SETTLEMENT_TYPES = [
  { id: "village", label: "Village", maxBlocks: 1, maxLots: 2 },
  { id: "town", label: "Town", maxBlocks: 4, maxLots: 4 },
  { id: "city", label: "City", maxBlocks: 9, maxLots: 4 },
  { id: "metropolis", label: "Metropolis", maxBlocks: null, maxLots: 4 },
];

// Terrain types for hexploration
export const TERRAIN_TYPES = [
  "plains",
  "hills",
  "forest",
  "swamp",
  "mountains",
  "river",
  "lake",
  "ruins",
  "dungeon",
  "farmland",
  "settlement",
];

// Army statistics
export const ARMY_STATS = [
  "attack",
  "scouting",
  "ac",
  "maneuver",
  "morale",
  "hp",
  "maxHp",
  "potency",
  "recruitment_dc",
];

// Resource commodities
export const COMMODITIES = ["food", "lumber", "ore", "stone", "luxuries"];

// Default kingdom data structure
export const DEFAULT_KINGDOM = {
  name: "New Kingdom",
  level: 1,
  xp: 0,
  size: 1,
  unrest: 0,
  ruin: {
    corruption: { value: 0, threshold: 10 },
    crime: { value: 0, threshold: 10 },
    decay: { value: 0, threshold: 10 },
    strife: { value: 0, threshold: 10 },
  },
  abilities: {
    culture: { value: 10, modifier: 0 },
    economy: { value: 10, modifier: 0 },
    loyalty: { value: 10, modifier: 0 },
    stability: { value: 10, modifier: 0 },
  },
  skills: {},
  leadership: {
    ruler: null,
    counselor: null,
    general: null,
    emissary: null,
    magister: null,
    treasurer: null,
    viceroy: null,
    warden: null,
  },
  commodities: {
    food: 0,
    lumber: 0,
    ore: 0,
    stone: 0,
    luxuries: 0,
    stored: {
      food: 0,
      lumber: 0,
      ore: 0,
      stone: 0,
      luxuries: 0,
    },
  },
  resource_points: 0,
  fame: 0,
  settlements: [],
  feats: [],
  turn: 1,
};
