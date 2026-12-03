// Hollowbrook input: mouse clicks on the map and panels, plus the keyboard
// shortcuts. Clicks are translated to canvas coordinates; the game logic in
// main.js decides what a click means (select, assign, place, trade).

import { CFG } from './config.js';
import { tileAt } from './world.js';
import { ensureAudio } from './audio.js';

export function canvasPos(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * CFG.W,
    y: ((event.clientY - rect.top) / rect.height) * CFG.H,
  };
}

export function inRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

export function attachInput(canvas, hooks) {
  canvas.addEventListener('pointerdown', (event) => {
    ensureAudio();
    const p = canvasPos(canvas, event);
    hooks.onClick(p.x, p.y, event.button);
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    ensureAudio();
    if (key === ' ') { event.preventDefault(); hooks.onKey('space'); }
    else if (key === 'b') hooks.onKey('b');
    else if (key === 'escape') hooks.onKey('esc');
    else if (key === 'r') hooks.onKey('r');
    else if (key === 'h') hooks.onKey('h');
    else if (key === 'enter') hooks.onKey('enter');
    else if (key === 'm') hooks.onKey('m');
    else if (key === '1' || key === '2' || key === '3') hooks.onKey(key);
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = canvasPos(canvas, event);
    hooks.onHover(p.x, p.y);
  });
}

export function mapTileAt(x, y) {
  return tileAt(x, y);
}
