// Hollowbrook — tuning, palette and static data. One place for every number
// a designer would want to change: map size, economy, jobs, buildings, events.

export const CFG = {
  W: 1280,
  H: 720,
  COLS: 18,
  ROWS: 12,
  TILE: 50,
  MAP_X: 190,
  MAP_Y: 60,
  DAY_SECONDS: 60, // one in-game day at 1x speed
  DAYS_TOTAL: 20,
  DAYS_PER_SEASON: 5,
  SEASONS: ['Spring', 'Summer', 'Autumn', 'Winter'],
  SEASON_DAYS: [1, 6, 11, 16], // first day number of each season
  START_RES: { wood: 30, stone: 15, food: 20, meals: 0, gold: 10 },
  BASE_CAP: 100, // per-resource cap before storehouses
  WALK_SPEED: 62, // px per second at 1x
  TREE_REGROW_DAYS: 3,
  MAX_TREES_PER_TILE: 3,
  MAX_STONE_PER_TILE: 5,
  HUNGER_LEAVE_DAYS: 2,
};

// Job definitions: cycle seconds per work burst, what it yields, its colour.
export const JOBS = {
  idle:    { label: 'Idle',     verb: 'Resting',   cycle: 0,   color: '#8a8f98' },
  lumber:  { label: 'Lumberjack', verb: 'Chopping', cycle: 3,   color: '#c98a3d' },
  quarry:  { label: 'Quarry worker', verb: 'Quarrying', cycle: 5, color: '#7d8590' },
  farmer:  { label: 'Farmer',   verb: 'Farming',   cycle: 4,   color: '#7ba23f' },
  builder: { label: 'Builder',  verb: 'Building',  cycle: 1,   color: '#b0703c' },
  cook:    { label: 'Cook',     verb: 'Cooking',   cycle: 4,   color: '#d97b6c' },
};

export const JOB_ORDER = ['lumber', 'quarry', 'farmer', 'builder', 'cook', 'idle'];

// Buildings: cost, effect, footprint (all 1 tile), what the dossier shows.
export const BUILDINGS = {
  cabin:      { label: 'Cabin',      cost: { wood: 20 },             desc: 'Houses 2 more colonists.',        buildTime: 12, color: '#a4713e' },
  farm:       { label: 'Farm plot',  cost: { wood: 10 },             desc: 'Farmers grow food here.',         buildTime: 6,  color: '#8a6d3b' },
  lumberyard: { label: 'Lumberyard', cost: { wood: 15, stone: 10 }, desc: 'Lumberjacks work 50% faster.',    buildTime: 14, color: '#9c6b30' },
  quarryhut:  { label: 'Quarry hut', cost: { stone: 15 },            desc: 'Quarry workers work 50% faster.', buildTime: 14, color: '#6f7680' },
  kitchen:    { label: 'Kitchen',    cost: { wood: 15, stone: 10 }, desc: 'Unlocks the Cook job.',           buildTime: 14, color: '#b0563f' },
  storehouse: { label: 'Storehouse', cost: { wood: 25 },             desc: 'Resource cap +100.',             buildTime: 16, color: '#7a5a34' },
  well:       { label: 'Well',       cost: { stone: 10 },            desc: 'Farms ignore drought.',           buildTime: 8,  color: '#5f7d8c' },
  campfire:   { label: 'Campfire',   cost: { wood: 5 },              desc: 'Light and warmth; keeps wolves away.', buildTime: 4, color: '#d97b2e' },
};

export const BUILD_ORDER = ['cabin', 'farm', 'lumberyard', 'quarryhut', 'kitchen', 'storehouse', 'well', 'campfire'];

// Season palettes: grass base, grass alt, forest floor, water, sky tint.
export const SEASON_COLORS = [
  { grass: '#86b364', grassAlt: '#7cab58', forest: '#5d8a48', water: '#5fa8c9', ground: '#a98d5f' }, // Spring
  { grass: '#69a24e', grassAlt: '#5f9847', forest: '#4c7a3c', water: '#4f9cc4', ground: '#9c814f' }, // Summer
  { grass: '#c2a15a', grassAlt: '#b5964e', forest: '#a5763a', water: '#5d8fae', ground: '#8f7a4a' }, // Autumn
  { grass: '#e9eef2', grassAlt: '#dde5ea', forest: '#c3d2d6', water: '#a9c6d8', ground: '#b9c2c7' }, // Winter
];

export const COLONIST_COLORS = ['#3f8f5f', '#3f6fb0', '#d98a2e', '#8a5fb0', '#c94f6d', '#2e9e9e'];
export const COLONIST_NAMES = ['Mira', 'Bram', 'Sella', 'Tobin'];
export const WANDERER_NAMES = ['Ash', 'Wren', 'Kite', 'Pella', 'Fenn', 'Lark'];

export const RESOURCES = [
  { key: 'wood',  label: 'Wood',  icon: '🪵', color: '#a4713e' },
  { key: 'stone', label: 'Stone', icon: '🪨', color: '#7d8590' },
  { key: 'food',  label: 'Food',  icon: '🌾', color: '#d9a92e' },
  { key: 'meals', label: 'Meals', icon: '🍲', color: '#d97b6c' },
  { key: 'gold',  label: 'Gold',  icon: '🪙', color: '#e0b93c' },
];

export function seasonOf(day) {
  return Math.min(3, Math.floor((day - 1) / CFG.DAYS_PER_SEASON));
}

export function seasonDayOf(day) {
  return ((day - 1) % CFG.DAYS_PER_SEASON) + 1;
}

export function costString(cost) {
  return Object.entries(cost).map(([k, v]) => `${v} ${k}`).join(' + ');
}
