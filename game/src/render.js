// Hollowbrook rendering: every pixel the player sees — the top-down map,
// the buildings, the named colonists at work, the HUD, the panels and the
// screens. Flat hand-drawn vector style, warm earth + moss green.

import { CFG, SEASON_COLORS, JOBS, JOB_ORDER, BUILDINGS, BUILD_ORDER, RESOURCES, seasonDayOf, costString } from './config.js';
import { tileCenter, season, isNight, popCap, resCap, countBuildings } from './world.js';

export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 56 },
  leftPanel: { x: 0, y: 56, w: 176, h: 608 },
  rightPanel: { x: 1104, y: 56, w: 176, h: 608 },
  bottomBar: { x: 0, y: 664, w: 1280, h: 56 },
};

export const BUTTONS = {
  build: { x: 190, y: 672, w: 130, h: 40, label: 'Build  [B]' },
  speed1: { x: 336, y: 672, w: 52, h: 40, label: '1×' },
  speed2: { x: 392, y: 672, w: 52, h: 40, label: '2×' },
  speed3: { x: 448, y: 672, w: 52, h: 40, label: '3×' },
  pause: { x: 516, y: 672, w: 110, h: 40, label: 'Pause' },
  help: { x: 642, y: 672, w: 90, h: 40, label: 'Help  [H]' },
  restart: { x: 748, y: 672, w: 110, h: 40, label: 'Restart  [R]' },
  mute: { x: 874, y: 672, w: 90, h: 40, label: 'Sound' },
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = 'normal') {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function outlineText(ctx, s, x, y, size, color) {
  ctx.font = `bold ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(20,16,10,0.85)';
  ctx.strokeText(s, x, y);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

// ---- map ----

function drawTile(ctx, world, tile, t) {
  const pal = SEASON_COLORS[season(world)];
  const x = CFG.MAP_X + tile.col * CFG.TILE;
  const y = CFG.MAP_Y + tile.row * CFG.TILE;
  if (tile.type === 'water') {
    ctx.fillStyle = pal.water;
    ctx.fillRect(x, y, CFG.TILE, CFG.TILE);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    const off = (t * 12) % 20;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 18 + off * 0.2);
    ctx.quadraticCurveTo(x + 25, y + 12 + off * 0.2, x + 42, y + 18 + off * 0.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 36 - off * 0.2);
    ctx.quadraticCurveTo(x + 25, y + 30 - off * 0.2, x + 42, y + 36 - off * 0.2);
    ctx.stroke();
    return;
  }
  const base = tile.type === 'forest' ? pal.forest : (tile.col + tile.row) % 2 === 0 ? pal.grass : pal.grassAlt;
  ctx.fillStyle = base;
  ctx.fillRect(x, y, CFG.TILE, CFG.TILE);
  if (tile.type === 'rock') {
    ctx.fillStyle = '#8d8a80';
    ctx.fillRect(x, y, CFG.TILE, CFG.TILE);
    ctx.fillStyle = '#a09d92';
    ctx.fillRect(x + 2, y + 2, CFG.TILE - 4, CFG.TILE - 4);
  }
  // subtle per-tile tint
  if (tile.shade > 0.75) {
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(x, y, CFG.TILE, CFG.TILE);
  }
  if (tile.type === 'forest') {
    for (let i = 0; i < tile.trees; i++) {
      const ox = 12 + (i % 2) * 22 + (i === 2 ? 8 : 0);
      const oy = 14 + Math.floor(i / 2) * 20;
      drawTree(ctx, x + ox, y + oy, season(world));
    }
  }
  if (tile.type === 'rock') {
    for (let i = 0; i < tile.stone; i++) {
      const ox = 10 + (i % 3) * 15;
      const oy = 14 + Math.floor(i / 3) * 20;
      ctx.fillStyle = i % 2 ? '#6f6c66' : '#7d7a72';
      ctx.beginPath();
      ctx.moveTo(x + ox - 6, y + oy + 5);
      ctx.lineTo(x + ox, y + oy - 6);
      ctx.lineTo(x + ox + 7, y + oy + 5);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawTree(ctx, x, y, s) {
  const leaf = s === 3 ? '#b9cdd6' : s === 2 ? '#c98a3d' : s === 1 ? '#3f7a34' : '#4e8a3e';
  ctx.fillStyle = '#6b4a2a';
  ctx.fillRect(x - 2, y + 2, 4, 9);
  ctx.fillStyle = leaf;
  ctx.beginPath(); ctx.arc(x, y - 2, 9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x - 6, y + 3, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 6, y + 3, 6, 0, Math.PI * 2); ctx.fill();
}

// ---- buildings ----

function drawBuilding(ctx, world, tile, t) {
  const b = tile.building;
  const x = CFG.MAP_X + tile.col * CFG.TILE;
  const y = CFG.MAP_Y + tile.row * CFG.TILE;
  const cx = x + CFG.TILE / 2;
  const cy = y + CFG.TILE / 2;
  if (!b.done) {
    // Construction site: timber frame + progress bar.
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 8, y + 10, CFG.TILE - 16, CFG.TILE - 18);
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 10); ctx.lineTo(x + CFG.TILE - 8, y + CFG.TILE - 8);
    ctx.moveTo(x + CFG.TILE - 8, y + 10); ctx.lineTo(x + 8, y + CFG.TILE - 8);
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x + 6, y + CFG.TILE - 8, CFG.TILE - 12, 5);
    ctx.fillStyle = '#e0b93c';
    ctx.fillRect(x + 6, y + CFG.TILE - 8, (CFG.TILE - 12) * b.progress, 5);
    return;
  }
  switch (b.kind) {
    case 'cabin': {
      ctx.fillStyle = '#a4713e';
      ctx.fillRect(x + 9, y + 20, 32, 22);
      ctx.fillStyle = '#7a4a22';
      ctx.beginPath();
      ctx.moveTo(x + 5, y + 21); ctx.lineTo(cx, y + 7); ctx.lineTo(x + 45, y + 21);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5a3a1e';
      ctx.fillRect(cx - 4, y + 30, 8, 12);
      ctx.fillStyle = '#ffd977';
      ctx.fillRect(x + 13, y + 25, 6, 6);
      ctx.fillRect(x + 31, y + 25, 6, 6);
      break;
    }
    case 'farm': {
      ctx.fillStyle = '#7a5a34';
      ctx.fillRect(x + 6, y + 8, 38, 34);
      const g = b.growth;
      ctx.strokeStyle = '#5d4326';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(x + 8, y + 16 + i * 10); ctx.lineTo(x + 42, y + 16 + i * 10); ctx.stroke();
      }
      if (g > 0.05) {
        ctx.fillStyle = season(world) === 1 ? '#d9a92e' : '#7ba23f';
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 4; j++) {
            const h = 3 + g * 8;
            ctx.fillRect(x + 11 + j * 9, y + 15 + i * 10 - h, 3, h);
          }
        }
      }
      break;
    }
    case 'lumberyard': {
      ctx.fillStyle = '#8a6d3b';
      ctx.fillRect(x + 7, y + 14, 36, 6);
      ctx.fillRect(x + 10, y + 14, 4, 26);
      ctx.fillRect(x + 36, y + 14, 4, 26);
      ctx.fillStyle = '#a4713e';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.arc(x + 16 + i * 9, y + 36, 5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#e8c07a';
      ctx.beginPath(); ctx.arc(x + 16, y + 36, 2, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'quarryhut': {
      ctx.fillStyle = '#6f7680';
      ctx.fillRect(x + 9, y + 20, 32, 22);
      ctx.fillStyle = '#54595f';
      ctx.beginPath();
      ctx.moveTo(x + 5, y + 21); ctx.lineTo(cx, y + 8); ctx.lineTo(x + 45, y + 21);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#9aa1ab';
      ctx.beginPath(); ctx.arc(x + 36, y + 38, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 28, y + 40, 4, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'kitchen': {
      ctx.fillStyle = '#b0563f';
      ctx.fillRect(x + 9, y + 20, 32, 22);
      ctx.fillStyle = '#7a3a28';
      ctx.beginPath();
      ctx.moveTo(x + 5, y + 21); ctx.lineTo(cx, y + 7); ctx.lineTo(x + 45, y + 21);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a8f98';
      ctx.fillRect(x + 34, y + 6, 6, 12);
      ctx.fillStyle = 'rgba(230,230,230,0.75)';
      const puff = (t * 20) % 24;
      ctx.beginPath(); ctx.arc(x + 37, y + 2 - puff * 0.4, 3 + puff * 0.12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd977';
      ctx.fillRect(x + 13, y + 25, 6, 6);
      break;
    }
    case 'storehouse': {
      ctx.fillStyle = '#7a5a34';
      ctx.fillRect(x + 6, y + 14, 38, 28);
      ctx.fillStyle = '#5d4326';
      ctx.beginPath();
      ctx.moveTo(x + 3, y + 15); ctx.lineTo(cx, y + 4); ctx.lineTo(x + 47, y + 15);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3a2a16';
      ctx.fillRect(cx - 8, y + 26, 16, 16);
      ctx.strokeStyle = '#e0b93c';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - 8, y + 26); ctx.lineTo(cx + 8, y + 42); ctx.stroke();
      break;
    }
    case 'well': {
      ctx.strokeStyle = '#7d8590';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy + 4, 11, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = season(world) === 3 ? '#a9c6d8' : '#4f9cc4';
      ctx.beginPath(); ctx.arc(cx, cy + 4, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#6b4a2a';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x + 12, cy + 2); ctx.lineTo(x + 12, y + 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 38, cy + 2); ctx.lineTo(x + 38, y + 6); ctx.stroke();
      ctx.fillStyle = '#7a4a22';
      ctx.beginPath();
      ctx.moveTo(x + 8, y + 8); ctx.lineTo(cx, y - 1); ctx.lineTo(x + 42, y + 8);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'campfire': {
      ctx.strokeStyle = '#7d8590';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy + 6, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#6b4a2a';
      ctx.fillRect(cx - 9, cy + 2, 18, 4);
      ctx.fillRect(cx - 9, cy + 6, 18, 4);
      const fl = 1 + Math.sin(t * 9) * 0.18;
      ctx.fillStyle = '#e86a1e';
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy + 4);
      ctx.quadraticCurveTo(cx - 8, cy - 12 * fl, cx, cy - 16 * fl);
      ctx.quadraticCurveTo(cx + 8, cy - 12 * fl, cx + 7, cy + 4);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd977';
      ctx.beginPath();
      ctx.moveTo(cx - 4, cy + 4);
      ctx.quadraticCurveTo(cx - 4, cy - 7 * fl, cx, cy - 9 * fl);
      ctx.quadraticCurveTo(cx + 4, cy - 7 * fl, cx + 4, cy + 4);
      ctx.closePath(); ctx.fill();
      break;
    }
    default:
      break;
  }
}

// ---- colonists ----

function drawColonist(ctx, world, c, ui, t) {
  const bob = c.state === 'work' ? Math.sin(c.workAnim * 10) * 1.5 : Math.sin(c.walkPhase) * 1;
  const x = c.x;
  const y = c.y + bob * 0.4;
  // selection ring
  if (ui.selectedId === c.id) {
    ctx.strokeStyle = '#ffd977';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y + 2, 14, 0, Math.PI * 2); ctx.stroke();
  }
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(x, y + 10, 9, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  // body
  ctx.fillStyle = c.color;
  ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.arc(x, y + 3, 9, 0, Math.PI); ctx.fill();
  // face
  ctx.fillStyle = '#f2d5b0';
  ctx.beginPath(); ctx.arc(x, y - 3, 5.5, 0, Math.PI * 2); ctx.fill();
  // work tool swing
  if (c.state === 'work') {
    const ang = Math.sin(c.workAnim * 10) * 0.9 - 0.4;
    ctx.strokeStyle = '#5d4326';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x + 6, y);
    ctx.lineTo(x + 6 + Math.cos(ang) * 12, y + Math.sin(ang) * 12);
    ctx.stroke();
  }
  // carried bundle
  if (c.carry) {
    ctx.fillStyle = c.carry.res === 'wood' ? '#a4713e' : '#8d8a80';
    ctx.fillRect(x - 10, y - 20, 7, 7);
    ctx.fillRect(x - 12, y - 15, 9, 5);
  }
  // name tag
  outlineText(ctx, c.name, x, y - 17, 11, '#ffffff');
  if (c.starving) {
    outlineText(ctx, '!', x + 13, y - 17, 12, '#ff5a4e');
  }
}

// ---- HUD ----

function drawTopBar(ctx, world) {
  const bar = LAYOUT.topBar;
  ctx.fillStyle = '#2e2620';
  ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
  ctx.fillStyle = '#4a3a28';
  ctx.fillRect(0, 54, 1280, 2);
  let x = 16;
  for (const r of RESOURCES) {
    const cap = r.key === 'gold' ? '' : `/${resCap(world)}`;
    text(ctx, `${r.icon} ${world.res[r.key]}${cap}`, x, 30, 17, '#f5efe4', 'left', 'bold');
    x += ctx.measureText(`${r.icon} ${world.res[r.key]}${cap}`).width + 34;
  }
  // Calendar, right side.
  const s = season(world);
  const cal = `☀ ${['Spring', 'Summer', 'Autumn', 'Winter'][s]}  ·  Day ${seasonDayOf(world.day)}/5  ·  Day ${world.day}/20`;
  text(ctx, cal, 1270, 20, 15, '#ffd977', 'right', 'bold');
  const clock = `Day progress ${Math.round(world.dayClock * 100)}%   Speed ${world.speed}×   ❤ ${Math.round(world.morale)}`;
  text(ctx, clock, 1270, 42, 12, '#d8cdb8', 'right');
}

function drawLeftPanel(ctx, world, ui) {
  const p = LAYOUT.leftPanel;
  ctx.fillStyle = '#efe7d6';
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = '#d8cdb8';
  ctx.fillRect(p.w - 2, p.y, 2, p.h);
  text(ctx, `Colonists ${world.colonists.length}/${popCap(world)}`, 12, 76, 14, '#3a2a16', 'left', 'bold');
  let y = 102;
  for (const c of world.colonists) {
    const sel = ui.selectedId === c.id;
    if (sel) {
      ctx.fillStyle = '#ffe9a8';
      rr(ctx, 6, y - 15, p.w - 14, 40, 6);
      ctx.fill();
    }
    ctx.fillStyle = c.color;
    ctx.beginPath(); ctx.arc(20, y + 2, 7, 0, Math.PI * 2); ctx.fill();
    text(ctx, c.name, 32, y - 3, 13, '#2e2620', 'left', 'bold');
    const job = JOBS[c.job] || JOBS.idle;
    const verb = c.state === 'work' ? job.verb : c.state === 'walk' ? 'Walking' : c.state === 'carry' ? 'Carrying' : 'Resting';
    text(ctx, `${job.label} · ${verb}`, 32, y + 13, 11, c.starving ? '#c0392b' : '#6b5a44');
    if (c.starving) text(ctx, 'HUNGRY', 150, y - 3, 10, '#c0392b', 'right', 'bold');
    y += 46;
  }
  text(ctx, 'Click a colonist,', 12, 600, 11, '#8a7a62');
  text(ctx, 'then pick a job →', 12, 616, 11, '#8a7a62');
  text(ctx, 'B opens the build menu.', 12, 634, 11, '#8a7a62');
}

function drawRightPanel(ctx, world, ui) {
  const p = LAYOUT.rightPanel;
  ctx.fillStyle = '#efe7d6';
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = '#d8cdb8';
  ctx.fillRect(p.x, p.y, 2, p.h);
  const sel = world.colonists.find((c) => c.id === ui.selectedId);
  if (sel) {
    text(ctx, sel.name, 1116, 76, 16, '#2e2620', 'left', 'bold');
    const job = JOBS[sel.job] || JOBS.idle;
    text(ctx, `${job.label} · ${sel.state}`, 1116, 98, 12, '#6b5a44');
    text(ctx, sel.starving ? 'Hungry — feed the colony!' : 'Well fed', 1116, 116, 12, sel.starving ? '#c0392b' : '#3f8f5f');
    text(ctx, 'Assign job:', 1116, 140, 12, '#3a2a16', 'left', 'bold');
    ui.jobButtons = [];
    let y = 158;
    for (const key of JOB_ORDER) {
      const j = JOBS[key];
      const r = { x: 1116, y: y - 13, w: 152, h: 26 };
      ui.jobButtons.push({ key, rect: r });
      ctx.fillStyle = sel.job === key ? '#ffd977' : '#fffaf0';
      rr(ctx, r.x, r.y, r.w, r.h, 5);
      ctx.fill();
      ctx.strokeStyle = '#b09a78';
      ctx.lineWidth = 1;
      rr(ctx, r.x, r.y, r.w, r.h, 5);
      ctx.stroke();
      ctx.fillStyle = j.color;
      ctx.beginPath(); ctx.arc(r.x + 12, r.y + 13, 5, 0, Math.PI * 2); ctx.fill();
      text(ctx, j.label, r.x + 24, r.y + 14, 12, '#2e2620');
      y += 32;
    }
    // Trade panel button when caravan is here.
    if (world.tradeOpen) {
      text(ctx, 'The caravan is here!', 1116, y + 12, 12, '#b0703c', 'left', 'bold');
      text(ctx, 'Trade below in the', 1116, y + 28, 11, '#6b5a44');
      text(ctx, 'market panel.', 1116, y + 42, 11, '#6b5a44');
    }
  } else if (ui.selectedTile) {
    const t = ui.selectedTile;
    text(ctx, 'Tile', 1116, 76, 16, '#2e2620', 'left', 'bold');
    const terrain = t.type === 'water' ? 'River' : t.type === 'forest' ? `Forest · ${t.trees} trees` : t.type === 'rock' ? `Rock · ${t.stone} stone` : 'Open grass';
    text(ctx, terrain, 1116, 98, 12, '#6b5a44');
    if (t.building) {
      const b = t.building;
      const label = BUILDINGS[b.kind].label;
      text(ctx, label, 1116, 122, 13, '#2e2620', 'left', 'bold');
      text(ctx, b.done ? 'Finished' : `Building… ${Math.round(b.progress * 100)}%`, 1116, 142, 12, '#6b5a44');
      if (b.kind === 'farm' && b.done) text(ctx, `Crop growth ${Math.round(b.growth * 100)}%`, 1116, 160, 12, '#6b5a44');
      text(ctx, BUILDINGS[b.kind].desc, 1116, 180, 11, '#6b5a44');
    } else if (t.type === 'grass') {
      text(ctx, 'Open ground. Press B', 1116, 122, 12, '#6b5a44');
      text(ctx, 'and build here.', 1116, 138, 12, '#6b5a44');
    }
  } else {
    text(ctx, 'Hollowbrook', 1116, 76, 16, '#2e2620', 'left', 'bold');
    text(ctx, 'A new settlement on', 1116, 100, 12, '#6b5a44');
    text(ctx, 'the river bend.', 1116, 116, 12, '#6b5a44');
    text(ctx, 'Click a colonist to', 1116, 146, 12, '#6b5a44');
    text(ctx, 'give orders. Click', 1116, 162, 12, '#6b5a44');
    text(ctx, 'a tile to inspect it.', 1116, 178, 12, '#6b5a44');
    text(ctx, `Buildings: ${countBuildings(world)}`, 1116, 210, 12, '#2e2620', 'left', 'bold');
    text(ctx, `Score: ${world.score}`, 1116, 228, 12, '#2e2620');
    text(ctx, 'Goal: survive 20 days', 1116, 252, 12, '#6b5a44');
    text(ctx, 'and grow the colony.', 1116, 268, 12, '#6b5a44');
  }
}

function drawBottomBar(ctx, world, ui) {
  const bar = LAYOUT.bottomBar;
  ctx.fillStyle = '#2e2620';
  ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
  ctx.fillStyle = '#4a3a28';
  ctx.fillRect(0, 664, 1280, 2);
  for (const [key, b] of Object.entries(BUTTONS)) {
    const active = (key === 'build' && (ui.buildMenuOpen || ui.placingKind))
      || ((key === 'speed1' && world.speed === 1) || (key === 'speed2' && world.speed === 2) || (key === 'speed3' && world.speed === 3))
      || (key === 'pause' && world.paused);
    ctx.fillStyle = active ? '#ffd977' : '#4a3a28';
    rr(ctx, b.x, b.y, b.w, b.h, 6);
    ctx.fill();
    text(ctx, key === 'pause' ? (world.paused ? 'Resume' : 'Pause') : key === 'mute' ? (ui.muted ? 'Muted' : 'Sound') : b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 13, active ? '#2e2620' : '#f5efe4', 'center', 'bold');
  }
  const hint = ui.placingKind
    ? `Placing ${BUILDINGS[ui.placingKind].label} — click a grass tile, Esc to cancel`
    : world.tradeOpen ? 'Caravan trading open — see the market panel' : 'B build · Space pause · 1/2/3 speed · R restart · H help';
  text(ctx, hint, 1270, 692, 12, '#d8cdb8', 'right');
}

// ---- overlays ----

function drawBuildMenu(ctx, world, ui) {
  ctx.fillStyle = 'rgba(20,16,10,0.55)';
  ctx.fillRect(CFG.MAP_X, CFG.MAP_Y, CFG.COLS * CFG.TILE, CFG.ROWS * CFG.TILE);
  const panel = { x: 300, y: 76, w: 680, h: 444 };
  ctx.fillStyle = '#f5efe4';
  rr(ctx, panel.x, panel.y, panel.w, panel.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 2;
  rr(ctx, panel.x, panel.y, panel.w, panel.h, 10);
  ctx.stroke();
  text(ctx, 'Build — Hollowbrook', panel.x + 24, panel.y + 30, 20, '#2e2620', 'left', 'bold');
  text(ctx, 'Click a building, then click a grass tile on the map.', panel.x + 24, panel.y + 54, 13, '#6b5a44');
  ui.buildCards = [];
  const cardW = 310;
  const cardH = 80;
  BUILD_ORDER.forEach((kind, i) => {
    const b = BUILDINGS[kind];
    const cx = panel.x + 20 + (i % 2) * (cardW + 16);
    const cy = panel.y + 72 + Math.floor(i / 2) * (cardH + 8);
    const afford = Object.entries(b.cost).every(([k, v]) => world.res[k] >= v);
    ui.buildCards.push({ kind, rect: { x: cx, y: cy, w: cardW, h: cardH } });
    ctx.fillStyle = afford ? '#fffaf0' : '#e8e0d0';
    rr(ctx, cx, cy, cardW, cardH, 8);
    ctx.fill();
    ctx.strokeStyle = ui.placingKind === kind ? '#d97b2e' : '#b09a78';
    ctx.lineWidth = ui.placingKind === kind ? 3 : 1;
    rr(ctx, cx, cy, cardW, cardH, 8);
    ctx.stroke();
    ctx.fillStyle = b.color;
    ctx.fillRect(cx + 12, cy + 12, 26, 26);
    text(ctx, b.label, cx + 48, cy + 18, 15, '#2e2620', 'left', 'bold');
    text(ctx, costString(b.cost), cx + 48, cy + 38, 12, afford ? '#3f8f5f' : '#c0392b', 'left', 'bold');
    text(ctx, b.desc, cx + 12, cy + 62, 11, '#6b5a44');
  });
  text(ctx, 'Esc closes · builders finish the work', panel.x + 24, panel.y + panel.h - 18, 12, '#8a7a62');
}

function drawTradePanel(ctx, world, ui) {
  const panel = { x: 380, y: 200, w: 520, h: 280 };
  ctx.fillStyle = 'rgba(20,16,10,0.45)';
  ctx.fillRect(CFG.MAP_X, CFG.MAP_Y, CFG.COLS * CFG.TILE, CFG.ROWS * CFG.TILE);
  ctx.fillStyle = '#f5efe4';
  rr(ctx, panel.x, panel.y, panel.w, panel.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#b0703c';
  ctx.lineWidth = 2;
  rr(ctx, panel.x, panel.y, panel.w, panel.h, 10);
  ctx.stroke();
  text(ctx, '🐪 Caravan Market', panel.x + 24, panel.y + 30, 18, '#2e2620', 'left', 'bold');
  text(ctx, 'The traders leave at dawn. One deal each, while they are here.', panel.x + 24, panel.y + 54, 12, '#6b5a44');
  const trades = [
    { id: 'sellWood', label: 'Sell 10 wood → +8 gold', ok: world.res.wood >= 10 },
    { id: 'sellStone', label: 'Sell 10 stone → +10 gold', ok: world.res.stone >= 10 },
    { id: 'buyFood', label: 'Buy 10 food — 8 gold', ok: world.res.gold >= 8 },
  ];
  ui.tradeButtons = [];
  trades.forEach((tr, i) => {
    const r = { x: panel.x + 24, y: panel.y + 76 + i * 52, w: 472, h: 40 };
    ui.tradeButtons.push({ id: tr.id, rect: r, ok: tr.ok });
    ctx.fillStyle = tr.ok ? '#fffaf0' : '#e8e0d0';
    rr(ctx, r.x, r.y, r.w, r.h, 6);
    ctx.fill();
    ctx.strokeStyle = '#b09a78';
    ctx.lineWidth = 1;
    rr(ctx, r.x, r.y, r.w, r.h, 6);
    ctx.stroke();
    text(ctx, tr.label, r.x + 16, r.y + 21, 14, tr.ok ? '#2e2620' : '#8a7a62', 'left', 'bold');
  });
  const close = { x: panel.x + panel.w - 124, y: panel.y + panel.h - 48, w: 100, h: 32 };
  ui.tradeClose = close;
  ctx.fillStyle = '#4a3a28';
  rr(ctx, close.x, close.y, close.w, close.h, 6);
  ctx.fill();
  text(ctx, 'Close', close.x + 50, close.y + 17, 13, '#f5efe4', 'center', 'bold');
}

function drawToasts(ctx, world) {
  let y = 640;
  for (let i = world.toasts.length - 1; i >= 0; i--) {
    const t = world.toasts[i];
    const alpha = t.t > 7 ? Math.max(0, 1 - (t.t - 7) / 2) : 1;
    ctx.globalAlpha = alpha;
    ctx.font = '12px system-ui, sans-serif';
    const w = Math.min(860, ctx.measureText(t.text).width + 24);
    ctx.fillStyle = 'rgba(30,24,16,0.88)';
    rr(ctx, 186, y - 16, w, 26, 6);
    ctx.fill();
    text(ctx, t.text, 198, y - 2, 12, '#ffe9a8');
    ctx.globalAlpha = 1;
    y -= 32;
  }
}

function drawNight(ctx, world, t) {
  if (!isNight(world)) return;
  const night = world.dayClock > 0.78 ? Math.min(1, (world.dayClock - 0.78) / 0.1) : 1 - world.dayClock / 0.06;
  ctx.fillStyle = `rgba(12,18,46,${0.32 * Math.min(1, night)})`;
  ctx.fillRect(CFG.MAP_X, CFG.MAP_Y, CFG.COLS * CFG.TILE, CFG.ROWS * CFG.TILE);
  // campfire glow punches through the dark
  for (const tile of world.tiles) {
    if (tile.building && tile.building.kind === 'campfire' && tile.building.done) {
      const c = tileCenter(tile.col, tile.row);
      const g = ctx.createRadialGradient(c.x, c.y, 4, c.x, c.y, 90);
      g.addColorStop(0, 'rgba(255,180,80,0.45)');
      g.addColorStop(1, 'rgba(255,180,80,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(c.x, c.y, 90, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawSnow(ctx, world) {
  for (const s of world.snow) {
    ctx.fillStyle = s.leaf ? 'rgba(201,138,61,0.85)' : 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
}

// ---- screens ----

function drawTitle(ctx, world, t) {
  ctx.fillStyle = 'rgba(20,16,10,0.45)';
  ctx.fillRect(CFG.MAP_X, CFG.MAP_Y, CFG.COLS * CFG.TILE, CFG.ROWS * CFG.TILE);
  const cx = CFG.MAP_X + (CFG.COLS * CFG.TILE) / 2;
  outlineText(ctx, 'HOLLOWBROOK', cx, 210, 54, '#ffd977');
  outlineText(ctx, 'A colony sim on the river bend', cx, 258, 18, '#ffffff');
  ctx.fillStyle = 'rgba(245,239,228,0.95)';
  rr(ctx, cx - 260, 300, 520, 150, 10);
  ctx.fill();
  text(ctx, 'Lead four settlers through 20 days and four seasons.', cx, 326, 14, '#2e2620', 'center');
  text(ctx, 'Chop wood · quarry stone · farm the fields · raise cabins', cx, 350, 14, '#2e2620', 'center');
  text(ctx, 'Trade with the caravan · keep the wolves off · don\'t starve', cx, 374, 14, '#2e2620', 'center');
  text(ctx, 'Mouse: select & build      B: build menu      Space: pause', cx, 402, 13, '#6b5a44', 'center');
  text(ctx, '1 / 2 / 3: game speed      R: restart      H: help', cx, 424, 13, '#6b5a44', 'center');
  if (Math.floor(t * 1.6) % 2 === 0) {
    outlineText(ctx, 'PRESS ENTER TO BEGIN', cx, 500, 20, '#ffffff');
  }
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(20,16,10,0.6)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  const panel = { x: 340, y: 110, w: 600, h: 480 };
  ctx.fillStyle = '#f5efe4';
  rr(ctx, panel.x, panel.y, panel.w, panel.h, 10);
  ctx.fill();
  text(ctx, 'How to play Hollowbrook', panel.x + 28, panel.y + 34, 20, '#2e2620', 'left', 'bold');
  const lines = [
    ['Mouse', 'Click a colonist to select them, then a job on the right.'],
    ['Mouse', 'Click a tree, rock, farm or building site to send them there.'],
    ['B', 'Open the build menu, pick a building, click a grass tile.'],
    ['Space', 'Pause / resume.  1 / 2 / 3 set the game speed.'],
    ['R', 'Restart the settlement.  H closes this help.'],
    ['', ''],
    ['Jobs', 'Lumberjack: wood now · Quarry: stone, slow but steady'],
    ['', 'Farmer: food in 2 days, +50% in summer, nothing in winter'],
    ['', 'Builder: finishes buildings · Cook: 2 food → 3 meals'],
    ['', ''],
    ['Survival', 'Each colonist eats 1 food a day (2 in winter).'],
    ['', 'Two hungry days in a row and a colonist walks away.'],
    ['', 'Watch for the caravan (day 6), the cold snap (day 9),'],
    ['', 'the wanderer (day 12) and the wolves (day 15).'],
    ['', ''],
    ['Goal', 'Survive all 20 days and grow: cabins, farms, people.'],
  ];
  let y = panel.y + 66;
  for (const [k, v] of lines) {
    if (k) text(ctx, k, panel.x + 28, y, 13, '#b0703c', 'left', 'bold');
    text(ctx, v, panel.x + 110, y, 13, '#2e2620');
    y += 22;
  }
  text(ctx, 'Press H or Esc to close', panel.x + panel.w / 2, panel.y + panel.h - 22, 13, '#8a7a62', 'center');
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20,16,10,0.5)';
  ctx.fillRect(CFG.MAP_X, CFG.MAP_Y, CFG.COLS * CFG.TILE, CFG.ROWS * CFG.TILE);
  outlineText(ctx, 'PAUSED', CFG.MAP_X + (CFG.COLS * CFG.TILE) / 2, 340, 40, '#ffffff');
  outlineText(ctx, 'Space to resume', CFG.MAP_X + (CFG.COLS * CFG.TILE) / 2, 384, 16, '#ffd977');
}

function drawOver(ctx, world) {
  ctx.fillStyle = 'rgba(20,16,10,0.62)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  const panel = { x: 380, y: 140, w: 520, h: 420 };
  ctx.fillStyle = '#f5efe4';
  rr(ctx, panel.x, panel.y, panel.w, panel.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 2;
  rr(ctx, panel.x, panel.y, panel.w, panel.h, 10);
  ctx.stroke();
  text(ctx, world.won ? 'The colony endures!' : 'Hollowbrook is lost', panel.x + panel.w / 2, panel.y + 40, 22, '#2e2620', 'center', 'bold');
  text(ctx, world.rating, panel.x + panel.w / 2, panel.y + 76, 17, '#b0703c', 'center', 'bold');
  if (world.endReason) text(ctx, world.endReason, panel.x + panel.w / 2, panel.y + 102, 13, '#6b5a44', 'center');
  const rows = [
    ['Days survived', `${Math.min(world.day, CFG.DAYS_TOTAL)} / ${CFG.DAYS_TOTAL}`],
    ['Colonists', `${world.colonists.length} (cap ${popCap(world)})`],
    ['Buildings finished', `${countBuildings(world)}`],
    ['Wood chopped', `${world.stats.chopped}`],
    ['Stone quarried', `${world.stats.quarried}`],
    ['Harvests', `${world.stats.harvested}`],
    ['Meals cooked', `${world.stats.cooked}`],
    ['New neighbours', `${world.stats.joined}`],
    ['Final score', `${world.score}`],
  ];
  let y = panel.y + 136;
  for (const [k, v] of rows) {
    text(ctx, k, panel.x + 40, y, 14, '#6b5a44');
    text(ctx, v, panel.x + panel.w - 40, y, 14, '#2e2620', 'right', 'bold');
    y += 26;
  }
  text(ctx, 'Press R to found a new settlement', panel.x + panel.w / 2, panel.y + panel.h - 24, 13, '#8a7a62', 'center');
}

// ---- main render ----

export function render(ctx, world, ui, t) {
  ctx.clearRect(0, 0, CFG.W, CFG.H);
  ctx.fillStyle = '#2e2620';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  // map frame
  ctx.fillStyle = '#4a3a28';
  ctx.fillRect(CFG.MAP_X - 4, CFG.MAP_Y - 4, CFG.COLS * CFG.TILE + 8, CFG.ROWS * CFG.TILE + 8);
  for (const tile of world.tiles) drawTile(ctx, world, tile, t);
  for (const tile of world.tiles) {
    if (tile.building) drawBuilding(ctx, world, tile, t);
  }
  // placement hover
  if (ui.placingKind && ui.hoverTile) {
    const tile = ui.hoverTile;
    const ok = tile.type === 'grass' && !tile.building;
    ctx.fillStyle = ok ? 'rgba(63,143,95,0.4)' : 'rgba(192,57,43,0.4)';
    ctx.fillRect(CFG.MAP_X + tile.col * CFG.TILE, CFG.MAP_Y + tile.row * CFG.TILE, CFG.TILE, CFG.TILE);
  }
  // selected tile ring
  if (ui.selectedTile) {
    ctx.strokeStyle = '#ffd977';
    ctx.lineWidth = 2;
    ctx.strokeRect(CFG.MAP_X + ui.selectedTile.col * CFG.TILE + 1, CFG.MAP_Y + ui.selectedTile.row * CFG.TILE + 1, CFG.TILE - 2, CFG.TILE - 2);
  }
  // particles under colonists
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  const sorted = [...world.colonists].sort((a, b) => a.y - b.y);
  for (const c of sorted) drawColonist(ctx, world, c, ui, t);
  drawSnow(ctx, world);
  drawNight(ctx, world, t);
  drawTopBar(ctx, world);
  drawLeftPanel(ctx, world, ui);
  drawRightPanel(ctx, world, ui);
  drawBottomBar(ctx, world, ui);
  drawToasts(ctx, world);
  if (ui.buildMenuOpen) drawBuildMenu(ctx, world, ui);
  else if (world.tradeOpen && ui.screen === 'play') drawTradePanel(ctx, world, ui);
  if (ui.screen === 'title') drawTitle(ctx, world, t);
  else if (ui.screen === 'help') drawHelp(ctx);
  else if (ui.screen === 'paused' || world.paused) drawPaused(ctx);
  else if (ui.screen === 'over' || world.over) drawOver(ctx, world);
}
