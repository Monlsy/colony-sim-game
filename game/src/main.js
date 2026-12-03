// Hollowbrook main: the game loop, the screens, and what every click and
// key does. Wires world.js + render.js + input.js + audio.js together.

import { CFG, BUILDINGS, JOBS } from './config.js';
import { createWorld, update, tileAt, tileCenter, canAfford, payCost, placeBuilding, toast, endGame } from './world.js';
import { render, LAYOUT, BUTTONS } from './render.js';
import { attachInput, inRect } from './input.js';
import { applyShot } from './shots.js';
import { sfx, ensureAudio, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed') || '1');
const shotName = params.get('shot');

let seed = Number.isFinite(seedParam) && seedParam !== 0 ? seedParam : 1;
let world = createWorld(seed);

const ui = {
  screen: 'title', // title | play | help | paused | over
  selectedId: null,
  selectedTile: null,
  buildMenuOpen: false,
  placingKind: null,
  hoverTile: null,
  jobButtons: [],
  buildCards: [],
  tradeButtons: [],
  tradeClose: null,
  muted: false,
};

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function startPlay() {
  ui.screen = 'play';
  world.paused = false;
  setStatus('Playing Hollowbrook. Day 1 of 20, Spring.');
  sfx.dawn();
}

function restart() {
  seed = (Date.now() % 90000) + 1;
  world = createWorld(seed);
  ui.selectedId = null;
  ui.selectedTile = null;
  ui.buildMenuOpen = false;
  ui.placingKind = null;
  ui.screen = 'play';
  world.paused = false;
  setStatus('A new settlement begins. Day 1 of 20, Spring.');
}

function selectedColonist() {
  return world.colonists.find((c) => c.id === ui.selectedId) || null;
}

function assignJob(c, job) {
  c.job = job;
  c.state = 'idle';
  c.workTarget = null;
  c.workT = 0;
  sfx.click();
}

function tryPlace(kind, tile) {
  const b = BUILDINGS[kind];
  if (!tile || tile.type !== 'grass' || tile.building) {
    toast(world, 'That ground cannot hold a building.');
    sfx.error();
    return;
  }
  if (!canAfford(world, b.cost)) {
    toast(world, `Not enough resources for a ${b.label}.`);
    sfx.error();
    return;
  }
  payCost(world, b.cost);
  placeBuilding(world, tile, kind, false);
  sfx.place();
  toast(world, `${b.label} planned — assign a Builder to raise it.`);
  ui.placingKind = null;
}

function doTrade(id) {
  world.traded = world.traded || {};
  if (world.traded[id]) return;
  if (id === 'sellWood' && world.res.wood >= 10) {
    world.res.wood -= 10; world.res.gold += 8; world.stats.traded += 1;
  } else if (id === 'sellStone' && world.res.stone >= 10) {
    world.res.stone -= 10; world.res.gold += 10; world.stats.traded += 1;
  } else if (id === 'buyFood' && world.res.gold >= 8) {
    world.res.gold -= 8; world.res.food += 10; world.stats.traded += 1;
  } else {
    sfx.error();
    return;
  }
  world.traded[id] = true;
  sfx.coin();
  toast(world, 'Trade done. The caravan nods approvingly.');
}

function onClick(x, y, button) {
  if (button !== 0) return;
  // Title / game-over screens take any click to advance.
  if (ui.screen === 'title') { startPlay(); return; }
  if (ui.screen === 'over') { return; }
  if (ui.screen === 'help') { ui.screen = world.paused ? 'paused' : 'play'; return; }

  // Bottom toolbar.
  for (const [key, b] of Object.entries(BUTTONS)) {
    if (inRect(x, y, b)) {
      sfx.click();
      if (key === 'build') { ui.buildMenuOpen = !ui.buildMenuOpen; ui.placingKind = null; }
      else if (key === 'speed1') world.speed = 1;
      else if (key === 'speed2') world.speed = 2;
      else if (key === 'speed3') world.speed = 3;
      else if (key === 'pause') {
        world.paused = !world.paused;
        ui.screen = world.paused ? 'paused' : 'play';
      }
      else if (key === 'help') { ui.screen = 'help'; }
      else if (key === 'restart') restart();
      else if (key === 'mute') { ui.muted = toggleMute(); }
      return;
    }
  }

  // Build menu cards (overlay sits above the map).
  if (ui.buildMenuOpen) {
    for (const card of ui.buildCards) {
      if (inRect(x, y, card.rect)) {
        ui.placingKind = card.kind;
        sfx.click();
        return;
      }
    }
    // Clicking outside the menu closes it.
    if (!inRect(x, y, { x: 300, y: 76, w: 680, h: 444 })) {
      ui.buildMenuOpen = false;
      ui.placingKind = null;
      return;
    }
  }

  // Trade panel.
  if (world.tradeOpen && !ui.buildMenuOpen) {
    for (const tb of ui.tradeButtons) {
      if (inRect(x, y, tb.rect)) { doTrade(tb.id); return; }
    }
    if (ui.tradeClose && inRect(x, y, ui.tradeClose)) {
      world.tradeOpen = false;
      sfx.click();
      return;
    }
  }

  // Left panel: colonist rows.
  if (inRect(x, y, LAYOUT.leftPanel)) {
    const idx = Math.floor((y - 87) / 46);
    if (idx >= 0 && idx < world.colonists.length) {
      ui.selectedId = world.colonists[idx].id;
      ui.selectedTile = null;
      sfx.click();
    }
    return;
  }

  // Right panel: job buttons.
  if (inRect(x, y, LAYOUT.rightPanel)) {
    const sel = selectedColonist();
    if (sel) {
      for (const jb of ui.jobButtons) {
        if (inRect(x, y, jb.rect)) {
          if (jb.key === 'cook' && !world.tiles.some((t) => t.building && t.building.kind === 'kitchen' && t.building.done)) {
            toast(world, 'Cooks need a kitchen first. Build one (B).');
            sfx.error();
            return;
          }
          assignJob(sel, jb.key);
          return;
        }
      }
    }
    return;
  }

  // Map.
  const tile = tileAt(x, y);
  if (!tile) return;
  const mapTile = world.tiles[tile.row * CFG.COLS + tile.col];

  if (ui.placingKind) {
    tryPlace(ui.placingKind, mapTile);
    return;
  }

  // Clicking a colonist selects them.
  let nearest = null;
  let nearestD = 26;
  for (const c of world.colonists) {
    const d = Math.hypot(c.x - x, c.y - y);
    if (d < nearestD) { nearestD = d; nearest = c; }
  }
  if (nearest) {
    ui.selectedId = nearest.id;
    ui.selectedTile = null;
    sfx.click();
    return;
  }

  // Clicking a work site with a colonist selected sends them there.
  const sel = selectedColonist();
  if (sel && !world.over) {
    if (mapTile.type === 'forest' && mapTile.trees > 0) { assignJob(sel, 'lumber'); return; }
    if (mapTile.type === 'rock' && mapTile.stone > 0) { assignJob(sel, 'quarry'); return; }
    if (mapTile.building && mapTile.building.kind === 'farm' && mapTile.building.done) { assignJob(sel, 'farmer'); return; }
    if (mapTile.building && !mapTile.building.done) { assignJob(sel, 'builder'); return; }
    if (mapTile.building && mapTile.building.kind === 'kitchen' && mapTile.building.done) { assignJob(sel, 'cook'); return; }
  }
  ui.selectedTile = mapTile;
  ui.selectedId = null;
  sfx.click();
}

function onKey(key) {
  if (ui.screen === 'title' && key === 'enter') { startPlay(); return; }
  if (ui.screen === 'over' && key === 'r') { restart(); return; }
  if (key === 'h') {
    ui.screen = ui.screen === 'help' ? (world.paused ? 'paused' : 'play') : 'help';
    return;
  }
  if (key === 'm') { ui.muted = toggleMute(); return; }
  if (key === 'esc') {
    if (ui.buildMenuOpen) { ui.buildMenuOpen = false; ui.placingKind = null; }
    else if (ui.placingKind) ui.placingKind = null;
    else if (world.tradeOpen) world.tradeOpen = false;
    else if (ui.screen === 'help') ui.screen = world.paused ? 'paused' : 'play';
    else if (!world.over) {
      world.paused = !world.paused;
      ui.screen = world.paused ? 'paused' : 'play';
    }
    return;
  }
  if (key === 'space') {
    if (ui.screen === 'play' || ui.screen === 'paused') {
      world.paused = !world.paused;
      ui.screen = world.paused ? 'paused' : 'play';
    }
    return;
  }
  if (key === 'b') {
    if (ui.screen === 'play' || ui.screen === 'paused') {
      ui.buildMenuOpen = !ui.buildMenuOpen;
      ui.placingKind = null;
    }
    return;
  }
  if (key === 'r') { restart(); return; }
  if (key === '1' || key === '2' || key === '3') {
    world.speed = Number(key);
    return;
  }
  if (key === 'enter' && ui.screen === 'play') return;
}

function onHover(x, y) {
  const tile = tileAt(x, y);
  ui.hoverTile = tile ? world.tiles[tile.row * CFG.COLS + tile.col] : null;
}

attachInput(canvas, { onClick, onKey, onHover });

// ---- loop ----

let last = performance.now();
let acc = 0;
const STEP = 1 / 60;
let frames = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!shotName) {
    // The world only advances while actually playing — not on the title,
    // help, pause or game-over screens.
    if (ui.screen === 'play') {
      acc += dt;
      while (acc >= STEP) {
        update(world, STEP);
        acc -= STEP;
      }
    } else {
      acc = 0;
    }
    if (world.over && ui.screen !== 'over') {
      ui.screen = 'over';
      setStatus(world.won ? `The colony endures! ${world.rating}. Score ${world.score}.` : `Hollowbrook is lost. ${world.endReason || ''}`);
    }
  }
  render(ctx, world, ui, now / 1000);
  frames += 1;
  if (shotName && frames >= 2) window.__shotReady = true;
  requestAnimationFrame(frame);
}

if (shotName) {
  // Deterministic screenshot: build the scene, freeze it, draw it.
  applyShot(world, ui, shotName);
  ui.screen = shotName === 'title' ? 'title' : 'play';
  render(ctx, world, ui, 1.5);
  window.__shotReady = true;
}

ensureAudio();
requestAnimationFrame(frame);
