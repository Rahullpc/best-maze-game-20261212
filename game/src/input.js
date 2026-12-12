// Keyboard and mouse for the helmsman.
//
// WASD / arrow keys row the boat by hand; a click on the water charts a
// course and the boat sails it. Shift is the fast oar (stamina), P pauses,
// M mutes, R restarts the canal, Space/Enter starts and advances.

import { LAYOUT, STAGE_H, STAGE_W } from './config.js';

const KEY_DIRECTIONS = {
  KeyW: { x: 0, y: -1 }, ArrowUp: { x: 0, y: -1 },
  KeyS: { x: 0, y: 1 }, ArrowDown: { x: 0, y: 1 },
  KeyA: { x: -1, y: 0 }, ArrowLeft: { x: -1, y: 0 },
  KeyD: { x: 1, y: 0 }, ArrowRight: { x: 1, y: 0 },
};

export function createInput(canvas, handlers) {
  const held = new Set();
  const input = { x: 0, y: 0, sprint: false };

  function refresh() {
    input.x = 0;
    input.y = 0;
    for (const code of held) {
      const dir = KEY_DIRECTIONS[code];
      if (dir) {
        input.x += dir.x;
        input.y += dir.y;
      }
    }
    input.sprint = held.has('ShiftLeft') || held.has('ShiftRight');
  }

  window.addEventListener('keydown', (event) => {
    if (KEY_DIRECTIONS[event.code] || event.code === 'Space') event.preventDefault();
    if (event.repeat) return;
    held.add(event.code);
    refresh();
    handlers.onKey(event.code);
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
    refresh();
  });
  window.addEventListener('blur', () => {
    held.clear();
    refresh();
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * STAGE_W;
    const py = ((event.clientY - rect.top) / rect.height) * STAGE_H;
    handlers.onPointer(px, py);
  });

  return input;
}

/** Which maze cell a stage pixel falls in, or null outside the maze board. */
export function mazeCellAtPixel(game, px, py, geometry) {
  const { originX, originY, cell } = geometry;
  const x = Math.floor((px - originX) / cell);
  const y = Math.floor((py - originY) / cell);
  if (x < 0 || y < 0 || x >= game.canal.cols || y >= game.canal.rows) return null;
  return { x, y };
}

export function pointInRect(px, py, rect) {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

export { LAYOUT };
