// Hollowbrook world: the map, the colonists, the jobs, the buildings, the
// resources, the seasons and the events. Pure rules, no drawing here.

import { CFG, JOBS, BUILDINGS, COLONIST_NAMES, COLONIST_COLORS, WANDERER_NAMES, seasonOf } from './config.js';
import { mulberry32, intRange, pick } from './random.js';
import { sfx } from './audio.js';

export function tileCenter(col, row) {
  return { x: CFG.MAP_X + col * CFG.TILE + CFG.TILE / 2, y: CFG.MAP_Y + row * CFG.TILE + CFG.TILE / 2 };
}

export function tileAt(px, py) {
  const col = Math.floor((px - CFG.MAP_X) / CFG.TILE);
  const row = Math.floor((py - CFG.MAP_Y) / CFG.TILE);
  if (col < 0 || col >= CFG.COLS || row < 0 || row >= CFG.ROWS) return null;
  return { col, row };
}

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const tiles = [];
  for (let row = 0; row < CFG.ROWS; row++) {
    for (let col = 0; col < CFG.COLS; col++) {
      tiles.push({
        col, row,
        type: 'grass',
        trees: 0,
        stone: 0,
        shade: rng(), // per-tile tint variation
        building: null, // { kind, progress, done, growth }
      });
    }
  }
  const at = (c, r) => tiles[r * CFG.COLS + c];

  // River along the east edge.
  for (let r = 0; r < CFG.ROWS; r++) {
    at(17, r).type = 'water';
    if (r % 3 !== 0) at(16, r).type = 'water';
  }
  // Forest clusters (west and north), rock clusters (south and east).
  const forestSpots = [[1, 1], [2, 2], [1, 3], [3, 1], [2, 0], [12, 1], [13, 0], [13, 2], [5, 9], [6, 10], [4, 10]];
  const rockSpots = [[13, 9], [14, 10], [15, 9], [14, 8], [3, 8], [2, 9]];
  for (const [c, r] of forestSpots) {
    const t = at(c, r);
    t.type = 'forest';
    t.trees = CFG.MAX_TREES_PER_TILE;
  }
  for (const [c, r] of rockSpots) {
    const t = at(c, r);
    t.type = 'rock';
    t.stone = CFG.MAX_STONE_PER_TILE;
  }

  const world = {
    seed,
    rng,
    tiles,
    day: 1,
    dayClock: 0.25, // 0..1 through the day; starts mid-morning
    speed: 1,
    paused: false,
    over: false,
    won: false,
    rating: '',
    score: 0,
    res: { ...CFG.START_RES },
    colonists: [],
    toasts: [], // { text, t }
    particles: [], // { x, y, vx, vy, life, color, size }
    snow: [],
    morale: 60,
    stats: { built: 0, harvested: 0, chopped: 0, quarried: 0, cooked: 0, joined: 0, traded: 0 },
    eventsFired: new Set(),
    tradeOpen: false,
    caravanDay: false,
    nextColonistId: 1,
    frozen: false, // winter river
    log: [],
  };

  // Storehouse at the centre, two cabins already standing.
  placeBuilding(world, at(8, 5), 'storehouse', true);
  placeBuilding(world, at(7, 4), 'cabin', true);
  placeBuilding(world, at(10, 4), 'cabin', true);
  // A ready farm plot, so the first farmer has somewhere to go.
  placeBuilding(world, at(8, 7), 'farm', true);

  for (let i = 0; i < 4; i++) {
    const c = tileCenter(8 + (i % 2) * 2 - 1, 6 + Math.floor(i / 2));
    world.colonists.push(makeColonist(world, COLONIST_NAMES[i], COLONIST_COLORS[i], c.x + intRange(rng, -14, 14), c.y + intRange(rng, -10, 10)));
  }
  // Opening jobs so the settlement is already alive on day one.
  world.colonists[0].job = 'lumber';
  world.colonists[1].job = 'quarry';
  world.colonists[2].job = 'farmer';
  world.colonists[3].job = 'builder';
  return world;
}

export function makeColonist(world, name, color, x, y) {
  return {
    id: world.nextColonistId++,
    name,
    color,
    x, y,
    tx: x, ty: y,
    job: 'idle',
    state: 'idle', // idle | walk | work | carry
    workT: 0,
    workTarget: null, // tile the colonist is working
    carry: null, // { res, amt }
    hunger: 0, // consecutive starving days
    starving: false,
    walkPhase: Math.random() * 6,
    workAnim: 0,
  };
}

export function popCap(world) {
  let cap = 4;
  for (const t of world.tiles) {
    if (t.building && t.building.kind === 'cabin' && t.building.done) cap += 2;
  }
  return cap;
}

export function resCap(world) {
  let cap = CFG.BASE_CAP;
  for (const t of world.tiles) {
    if (t.building && t.building.kind === 'storehouse' && t.building.done) cap += 100;
  }
  return cap;
}

export function hasBuilding(world, kind) {
  return world.tiles.some((t) => t.building && t.building.kind === kind && t.building.done);
}

export function countBuildings(world, kind) {
  return world.tiles.filter((t) => t.building && (!kind || t.building.kind === kind) && t.building.done).length;
}

export function season(world) {
  return seasonOf(world.day);
}

export function isNight(world) {
  return world.dayClock > 0.78 || world.dayClock < 0.06;
}

export function placeBuilding(world, tile, kind, done = false) {
  if (!tile || tile.type === 'water') return false;
  if (tile.building) return false;
  tile.building = { kind, progress: done ? 1 : 0, done, growth: 0 };
  if (done && kind === 'farm') tile.building.growth = 0;
  return true;
}

export function canAfford(world, cost) {
  return Object.entries(cost).every(([k, v]) => world.res[k] >= v);
}

export function payCost(world, cost) {
  for (const [k, v] of Object.entries(cost)) world.res[k] -= v;
}

export function addRes(world, key, amt) {
  const cap = key === 'gold' ? Infinity : resCap(world);
  world.res[key] = Math.max(0, Math.min(cap, world.res[key] + amt));
}

export function toast(world, text) {
  world.toasts.push({ text, t: 0 });
  if (world.toasts.length > 4) world.toasts.shift();
}

export function burst(world, x, y, color, n = 6) {
  for (let i = 0; i < n; i++) {
    world.particles.push({
      x, y,
      vx: (world.rng() - 0.5) * 70,
      vy: -20 - world.rng() * 50,
      life: 0.5 + world.rng() * 0.4,
      maxLife: 0.9,
      color,
      size: 2 + world.rng() * 2.5,
    });
  }
}

// ---- jobs ----

function nearestTile(world, from, pred) {
  let best = null;
  let bestD = Infinity;
  for (const t of world.tiles) {
    if (!pred(t)) continue;
    const c = tileCenter(t.col, t.row);
    const d = (c.x - from.x) ** 2 + (c.y - from.y) ** 2;
    if (d < bestD) { bestD = d; best = t; }
  }
  return best;
}

function setTarget(c, tile, standOff = 0) {
  const p = tileCenter(tile.col, tile.row);
  c.tx = p.x + standOff;
  c.ty = p.y + standOff;
  c.state = 'walk';
}

function lumberSpeed(world) {
  return hasBuilding(world, 'lumberyard') ? 1.5 : 1;
}

function quarrySpeed(world) {
  return hasBuilding(world, 'quarryhut') ? 1.5 : 1;
}

function workCycle(world, c, baseSeconds, speedMul) {
  return baseSeconds / (speedMul * (0.75 + world.morale / 200));
}

function depositCarry(world, c) {
  if (!c.carry) return;
  addRes(world, c.carry.res, c.carry.amt);
  c.carry = null;
}

function goToStorehouse(world, c) {
  const store = nearestTile(world, c, (t) => t.building && t.building.kind === 'storehouse' && t.building.done);
  if (store) setTarget(c, store, 6);
  else { depositCarry(world, c); c.state = 'idle'; }
}

function updateColonist(world, c, dt) {
  c.walkPhase += dt * 6;
  if (c.state === 'walk') {
    const dx = c.tx - c.x;
    const dy = c.ty - c.y;
    const d = Math.hypot(dx, dy);
    const speed = CFG.WALK_SPEED * (c.starving ? 0.55 : 1) * dt;
    if (d <= Math.max(3, speed)) {
      c.x = c.tx; c.y = c.ty;
      if (c.carry) {
        depositCarry(world, c);
        c.state = 'idle';
        c.workTarget = null;
      } else {
        c.state = 'work';
        c.workT = 0;
        c.workAnim = 0;
      }
    } else {
      c.x += (dx / d) * speed;
      c.y += (dy / d) * speed;
    }
    return;
  }
  if (c.state === 'carry') {
    goToStorehouse(world, c);
    return;
  }
  if (c.state === 'work') {
    c.workAnim += dt;
    const job = JOBS[c.job] || JOBS.idle;
    if (c.job === 'lumber') {
      const t = c.workTarget;
      if (!t || t.type !== 'forest' || t.trees <= 0) { c.state = 'idle'; c.workTarget = null; return; }
      c.workT += dt;
      if (c.workT >= workCycle(world, c, job.cycle, lumberSpeed(world))) {
        t.trees -= 1;
        world.stats.chopped += 1;
        burst(world, c.x, c.y - 8, '#c98a3d', 7);
        sfx.chop();
        c.carry = { res: 'wood', amt: 2 };
        c.workT = 0;
        c.state = 'carry';
      }
    } else if (c.job === 'quarry') {
      const t = c.workTarget;
      if (!t || t.type !== 'rock' || t.stone <= 0) { c.state = 'idle'; c.workTarget = null; return; }
      c.workT += dt;
      if (c.workT >= workCycle(world, c, job.cycle, quarrySpeed(world))) {
        t.stone -= 1;
        world.stats.quarried += 1;
        burst(world, c.x, c.y - 8, '#9aa1ab', 7);
        sfx.quarry();
        c.carry = { res: 'stone', amt: 2 };
        c.workT = 0;
        c.state = 'carry';
      }
    } else if (c.job === 'farmer') {
      const t = c.workTarget;
      if (!t || !t.building || t.building.kind !== 'farm' || !t.building.done) { c.state = 'idle'; c.workTarget = null; return; }
      if (season(world) === 3) { c.state = 'idle'; c.workTarget = null; return; } // winter: fields rest
      c.workT += dt;
      if (c.workT >= workCycle(world, c, job.cycle, 1)) {
        const farm = t.building;
        farm.growth = Math.min(1, farm.growth + 0.10);
        burst(world, c.x, c.y - 6, '#7ba23f', 5);
        sfx.harvest();
        if (farm.growth >= 1) {
          const yieldAmt = season(world) === 1 ? 6 : 4; // summer bounty
          addRes(world, 'food', yieldAmt);
          world.stats.harvested += 1;
          burst(world, c.x, c.y - 10, '#d9a92e', 10);
          farm.growth = 0;
        }
        c.workT = 0;
      }
    } else if (c.job === 'builder') {
      const t = c.workTarget;
      if (!t || !t.building || t.building.done) { c.state = 'idle'; c.workTarget = null; return; }
      c.workT += dt;
      if (c.workT >= 0.5) {
        const b = t.building;
        b.progress = Math.min(1, b.progress + 0.5 / BUILDINGS[b.kind].buildTime);
        burst(world, c.x, c.y - 8, '#e8c07a', 3);
        if (Math.random() < 0.4) sfx.build();
        if (b.progress >= 1) {
          b.done = true;
          world.stats.built += 1;
          toast(world, `${BUILDINGS[b.kind].label} finished!`);
          sfx.place();
          c.state = 'idle';
          c.workTarget = null;
        }
        c.workT = 0;
      }
    } else if (c.job === 'cook') {
      const t = c.workTarget;
      if (!t || !t.building || t.building.kind !== 'kitchen' || !t.building.done) { c.state = 'idle'; c.workTarget = null; return; }
      c.workT += dt;
      if (c.workT >= workCycle(world, c, job.cycle, 1)) {
        if (world.res.food >= 2) {
          world.res.food -= 2;
          addRes(world, 'meals', 3);
          world.stats.cooked += 1;
          burst(world, c.x, c.y - 10, '#e8a34c', 6);
          sfx.cook();
        }
        c.workT = 0;
      }
    }
    return;
  }
  // idle: find something to do for the current job.
  if (c.job === 'lumber') {
    const t = nearestTile(world, c, (x) => x.type === 'forest' && x.trees > 0);
    if (t) { c.workTarget = t; setTarget(c, t, 14); }
  } else if (c.job === 'quarry') {
    const t = nearestTile(world, c, (x) => x.type === 'rock' && x.stone > 0);
    if (t) { c.workTarget = t; setTarget(c, t, 14); }
  } else if (c.job === 'farmer') {
    const t = nearestTile(world, c, (x) => x.building && x.building.kind === 'farm' && x.building.done);
    if (t && season(world) !== 3) { c.workTarget = t; setTarget(c, t, 10); }
  } else if (c.job === 'builder') {
    const t = nearestTile(world, c, (x) => x.building && !x.building.done);
    if (t) { c.workTarget = t; setTarget(c, t, 16); }
  } else if (c.job === 'cook') {
    const t = nearestTile(world, c, (x) => x.building && x.building.kind === 'kitchen' && x.building.done);
    if (t) { c.workTarget = t; setTarget(c, t, 12); }
  }
}

// ---- days, seasons, events ----

const SCHEDULED_EVENTS = {
  6: { title: 'Caravan arrives', text: 'A trader caravan is camped by the river. Trade wood and stone for gold — or buy food.' },
  9: { title: 'Cold snap', text: 'A bitter wind sweeps in from the north. Without a campfire, morale drops.' },
  12: { title: 'A wanderer arrives', text: 'A traveller asks to join Hollowbrook. An empty cabin means a new neighbour.' },
  15: { title: 'Wolves at the treeline', text: 'Grey shapes pace the forest edge. A campfire keeps them off — otherwise food goes missing.' },
};

function feedColonists(world) {
  const eatPer = season(world) === 3 ? 2 : 1; // winter hunger
  const gone = [];
  for (const c of world.colonists) {
    let ate = 0;
    for (let i = 0; i < eatPer; i++) {
      if (world.res.food > 0) { world.res.food -= 1; ate += 1; }
      else if (world.res.meals > 0) { world.res.meals -= 1; ate += 1; }
    }
    if (ate < eatPer) {
      c.hunger += 1;
      c.starving = true;
    } else {
      c.hunger = 0;
      c.starving = false;
    }
    if (c.hunger >= CFG.HUNGER_LEAVE_DAYS) gone.push(c);
  }
  for (const c of gone) {
    world.colonists = world.colonists.filter((x) => x !== c);
    toast(world, `${c.name} left Hollowbrook, hungry and unheard.`);
  }
  if (world.colonists.length === 0) endGame(world, false, 'The last colonist walked away.');
}

function fireEvent(world, day) {
  const ev = SCHEDULED_EVENTS[day];
  if (!ev) {
    // Small random days: a lucky break or a nuisance.
    const roll = world.rng();
    if (roll < 0.18) {
      addRes(world, 'food', 6);
      toast(world, 'Wild berries: +6 food gathered near the river.');
      sfx.event();
    } else if (roll < 0.3) {
      const loss = Math.min(5, world.res.wood);
      world.res.wood -= loss;
      toast(world, `A fallen branch smashed the woodpile. −${loss} wood.`);
      sfx.event();
    } else if (roll < 0.42) {
      for (const t of world.tiles) if (t.type === 'rock' && t.stone === 0) t.stone = CFG.MAX_STONE_PER_TILE;
      toast(world, 'A fresh stone vein was found in the old quarry.');
      sfx.event();
    }
    return;
  }
  world.eventsFired.add(day);
  toast(world, `${ev.title} — ${ev.text}`);
  sfx.event();
  if (day === 6) {
    world.tradeOpen = true;
    world.caravanDay = true;
  } else if (day === 9) {
    if (!hasBuilding(world, 'campfire')) {
      world.morale = Math.max(0, world.morale - 20);
      toast(world, 'No campfire burning — the cold bites. Morale −20.');
    } else {
      toast(world, 'The campfire holds the cold at bay. Morale steady.');
    }
  } else if (day === 12) {
    if (world.colonists.length < popCap(world)) {
      const name = pick(world.rng, WANDERER_NAMES.filter((n) => !world.colonists.some((c) => c.name === n)));
      const c = tileCenter(9, 6);
      const nc = makeColonist(world, name, pick(world.rng, COLONIST_COLORS), c.x, c.y);
      nc.job = 'idle';
      world.colonists.push(nc);
      world.stats.joined += 1;
      toast(world, `${name} joined Hollowbrook!`);
      sfx.join();
    } else {
      toast(world, 'The wanderer found no empty cabin and moved on.');
    }
  } else if (day === 15) {
    if (!hasBuilding(world, 'campfire')) {
      const loss = Math.min(10, world.res.food);
      world.res.food -= loss;
      toast(world, `Wolves stole food in the night. −${loss} food.`);
      sfx.wolf();
    } else {
      toast(world, 'The wolves kept their distance from the firelight.');
    }
  }
}

function endDay(world) {
  // Trees regrow.
  for (const t of world.tiles) {
    if (t.type === 'forest' && t.trees < CFG.MAX_TREES_PER_TILE && world.day % CFG.TREE_REGROW_DAYS === 0) {
      t.trees += 1;
    }
  }
  feedColonists(world);
  if (world.over) return;
  world.day += 1;
  world.dayClock = 0;
  if (world.day === 7) { world.tradeOpen = false; world.caravanDay = false; }
  if (world.day > CFG.DAYS_TOTAL) {
    endGame(world, true, '');
    return;
  }
  const newSeason = season(world);
  if (seasonOf(world.day - 1) !== newSeason) {
    toast(world, `${CFG.SEASONS[newSeason]} arrives. ${newSeason === 1 ? 'Farms yield +50%.' : newSeason === 3 ? 'Fields rest. Food costs double.' : ''}`);
    sfx.season();
  } else {
    sfx.dawn();
  }
  fireEvent(world, world.day);
}

export function endGame(world, won, reason) {
  world.over = true;
  world.won = won;
  const totalRes = world.res.wood + world.res.stone + world.res.food + world.res.meals + world.res.gold;
  world.score = world.colonists.length * 20 + countBuildings(world) * 10 + totalRes;
  world.rating = !won ? 'A lost settlement' : world.score >= 220 ? 'Legendary stronghold' : world.score >= 130 ? 'Thriving colony' : 'A struggling hamlet';
  world.endReason = reason;
}

export function update(world, dt) {
  if (world.over || world.paused) return;
  const scaled = dt * world.speed;
  world.dayClock += scaled / CFG.DAY_SECONDS;
  if (world.dayClock >= 1) {
    world.dayClock -= 1;
    endDay(world);
    if (world.over) return;
  }
  for (const c of world.colonists) updateColonist(world, c, scaled);
  // Particles.
  for (const p of world.particles) {
    p.life -= scaled;
    p.x += p.vx * scaled;
    p.y += p.vy * scaled;
    p.vy += 120 * scaled;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  // Toasts fade.
  for (const t of world.toasts) t.t += scaled;
  world.toasts = world.toasts.filter((t) => t.t < 9);
  // Snow in winter, drifting leaves in autumn.
  if (season(world) === 3) {
    if (world.snow.length < 90 && world.rng() < 0.5) {
      world.snow.push({ x: CFG.MAP_X + world.rng() * CFG.COLS * CFG.TILE, y: CFG.MAP_Y, vy: 18 + world.rng() * 22, vx: -8 + world.rng() * 16, r: 1 + world.rng() * 2 });
    }
  } else if (season(world) === 2) {
    if (world.snow.length < 24 && world.rng() < 0.2) {
      world.snow.push({ x: CFG.MAP_X + world.rng() * CFG.COLS * CFG.TILE, y: CFG.MAP_Y, vy: 26 + world.rng() * 20, vx: 10 + world.rng() * 14, r: 2, leaf: true });
    }
  }
  for (const s of world.snow) {
    s.y += s.vy * scaled;
    s.x += s.vx * scaled;
    if (s.y > CFG.MAP_Y + CFG.ROWS * CFG.TILE) { s.y = CFG.MAP_Y; s.x = CFG.MAP_X + world.rng() * CFG.COLS * CFG.TILE; }
  }
  if (season(world) !== 3 && season(world) !== 2) world.snow = [];
  // Morale drifts back toward 60.
  world.morale += (60 - world.morale) * 0.002 * scaled;
}

export function restartWorld(seed) {
  return createWorld(seed);
}
