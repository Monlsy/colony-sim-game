// Deterministic screenshot scenes: each one drives the real world into a
// fixed state with the real rules (assign jobs, place buildings, advance
// days) and then freezes it, so the screenshots are the game itself.

import { CFG } from './config.js';
import { placeBuilding, tileCenter, toast } from './world.js';

// Put a colonist at a tile, mid-work, facing their job.
function stageWorker(world, idx, col, row, job, workT = 1.2) {
  const c = world.colonists[idx];
  if (!c) return;
  const p = tileCenter(col, row);
  c.x = p.x + 12;
  c.y = p.y + 14;
  c.job = job;
  c.state = 'work';
  c.workT = workT;
  c.workAnim = 0.6;
  const tile = world.tiles[row * CFG.COLS + col];
  c.workTarget = tile;
  c.tx = c.x;
  c.ty = c.y;
}

export function applyShot(world, ui, name) {
  // Frozen stills: the frame loop skips update() in shot mode, so the world
  // is already still — never set world.paused here (it draws the PAUSED card).
  ui.screen = 'play';
  if (name === 'title') {
    ui.screen = 'title';
    world.day = 2;
    world.dayClock = 0.3;
    stageWorker(world, 0, 2, 2, 'lumber');
    stageWorker(world, 1, 13, 9, 'quarry');
    stageWorker(world, 2, 8, 7, 'farmer');
    world.res = { wood: 34, stone: 19, food: 24, meals: 3, gold: 10 };
    return;
  }
  if (name === 'build') {
    world.day = 3;
    world.dayClock = 0.35;
    ui.buildMenuOpen = true;
    ui.placingKind = 'kitchen';
    // A growing settlement, staged along the bottom rows so the menu (which
    // covers the top of the map) still leaves workers and buildings visible.
    placeBuilding(world, world.tiles[3 * CFG.COLS + 11], 'cabin', true);
    placeBuilding(world, world.tiles[9 * CFG.COLS + 6], 'lumberyard', true);
    placeBuilding(world, world.tiles[10 * CFG.COLS + 8], 'farm', true);
    placeBuilding(world, world.tiles[10 * CFG.COLS + 11], 'cabin', true);
    const site = world.tiles[10 * CFG.COLS + 12];
    placeBuilding(world, site, 'kitchen', false);
    site.building.progress = 0.55;
    stageWorker(world, 0, 5, 9, 'lumber');
    stageWorker(world, 1, 14, 10, 'quarry');
    stageWorker(world, 2, 8, 10, 'farmer');
    stageWorker(world, 3, 12, 10, 'builder');
    world.res = { wood: 47, stone: 26, food: 31, meals: 6, gold: 18 };
    toast(world, 'The caravan will arrive on Day 6 — save some wood to trade.');
    return;
  }
  if (name === 'work') {
    world.day = 13; // autumn, day 3 of the season
    world.dayClock = 0.45;
    placeBuilding(world, world.tiles[3 * CFG.COLS + 11], 'cabin', true);
    placeBuilding(world, world.tiles[6 * CFG.COLS + 6], 'lumberyard', true);
    placeBuilding(world, world.tiles[7 * CFG.COLS + 10], 'farm', true);
    placeBuilding(world, world.tiles[5 * CFG.COLS + 12], 'kitchen', true);
    placeBuilding(world, world.tiles[4 * CFG.COLS + 6], 'well', true);
    placeBuilding(world, world.tiles[6 * CFG.COLS + 9], 'campfire', true);
    // A fifth colonist joined on day 12.
    const extra = { id: 99, name: 'Wren', color: '#c94f6d', x: 0, y: 0, tx: 0, ty: 0, job: 'cook', state: 'work', workT: 2.2, workTarget: null, carry: null, hunger: 0, starving: false, walkPhase: 1, workAnim: 0.6 };
    const kp = tileCenter(12, 5);
    extra.x = kp.x + 10; extra.y = kp.y + 14; extra.tx = extra.x; extra.ty = extra.y;
    extra.workTarget = world.tiles[5 * CFG.COLS + 12];
    world.colonists.push(extra);
    stageWorker(world, 0, 2, 2, 'lumber');
    stageWorker(world, 1, 13, 9, 'quarry');
    stageWorker(world, 2, 10, 7, 'farmer');
    stageWorker(world, 3, 6, 6, 'builder');
    // A farmer's field nearly ripe, a lumberjack mid-swing with chips.
    world.tiles[7 * CFG.COLS + 8].building.growth = 0.85;
    world.tiles[7 * CFG.COLS + 10].building.growth = 0.6;
    world.particles.push(
      { x: 300, y: 150, vx: 20, vy: -30, life: 0.7, maxLife: 0.9, color: '#c98a3d', size: 3 },
      { x: 312, y: 142, vx: -15, vy: -40, life: 0.6, maxLife: 0.9, color: '#c98a3d', size: 2.5 },
      { x: 295, y: 158, vx: 30, vy: -20, life: 0.8, maxLife: 0.9, color: '#a4713e', size: 3 },
    );
    world.res = { wood: 86, stone: 54, food: 58, meals: 12, gold: 34 };
    toast(world, 'Wren joined Hollowbrook on Day 12!');
    return;
  }
  if (name === 'winter') {
    world.day = 16; // winter, day 1
    world.dayClock = 0.82; // dusk: the campfire glows
    placeBuilding(world, world.tiles[3 * CFG.COLS + 11], 'cabin', true);
    placeBuilding(world, world.tiles[3 * CFG.COLS + 6], 'cabin', true);
    placeBuilding(world, world.tiles[6 * CFG.COLS + 6], 'lumberyard', true);
    placeBuilding(world, world.tiles[7 * CFG.COLS + 10], 'farm', true);
    placeBuilding(world, world.tiles[5 * CFG.COLS + 12], 'kitchen', true);
    placeBuilding(world, world.tiles[4 * CFG.COLS + 6], 'well', true);
    placeBuilding(world, world.tiles[6 * CFG.COLS + 9], 'campfire', true);
    placeBuilding(world, world.tiles[8 * CFG.COLS + 11], 'storehouse', true);
    const extra = { id: 99, name: 'Wren', color: '#c94f6d', x: 0, y: 0, tx: 0, ty: 0, job: 'cook', state: 'work', workT: 2.2, workTarget: null, carry: null, hunger: 0, starving: false, walkPhase: 1, workAnim: 0.6 };
    const kp = tileCenter(12, 5);
    extra.x = kp.x + 10; extra.y = kp.y + 14; extra.tx = extra.x; extra.ty = extra.y;
    extra.workTarget = world.tiles[5 * CFG.COLS + 12];
    world.colonists.push(extra);
    stageWorker(world, 0, 2, 2, 'lumber');
    stageWorker(world, 1, 13, 9, 'quarry');
    stageWorker(world, 2, 8, 7, 'farmer'); // idle in winter: fields rest
    world.colonists[2].state = 'idle';
    stageWorker(world, 3, 6, 6, 'builder');
    world.snow = [];
    for (let i = 0; i < 60; i++) {
      world.snow.push({ x: CFG.MAP_X + ((i * 137) % (CFG.COLS * CFG.TILE)), y: CFG.MAP_Y + ((i * 89) % (CFG.ROWS * CFG.TILE)), vy: 20, vx: -6, r: 1 + (i % 3) });
    }
    world.res = { wood: 104, stone: 71, food: 44, meals: 21, gold: 42 };
    toast(world, 'Winter has come. The fields rest — meals will carry us through.');
    return;
  }
  if (name === 'trade') {
    world.day = 6;
    world.dayClock = 0.4;
    world.tradeOpen = true;
    world.res = { wood: 52, stone: 31, food: 18, meals: 6, gold: 12 };
    toast(world, 'A trader caravan is camped by the river.');
    return;
  }
}
