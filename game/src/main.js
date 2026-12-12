// ARUS BALIK — The Tide Maze: boot, the frame loop, and the glue between
// input, simulation, sound and drawing. Everything else lives in its own
// module: config (the counted systems), maze (generation + solver), world
// (simulation), render (the archipelago), hud (chart, gauge, cards),
// audio (synthesized harbour), input, and shots (screenshot scenes).

import { PALETTE, STAGE_H, STAGE_W } from './config.js';
import { ensureAudio, playCue } from './audio.js';
import { AGAIN_BUTTON, NEXT_BUTTON, START_BUTTON, drawOverlays, drawSidePanel, drawTopBar } from './hud.js';
import { createInput, mazeCellAtPixel, pointInRect } from './input.js';
import { drawScene, mazeGeometry } from './render.js';
import { applyShot } from './shots.js';
import {
  advanceFromClear, chartCourseTo, createGame, restartCanal, startRun, updateGame,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = STAGE_W;
canvas.height = STAGE_H;

const game = createGame();
const statusLine = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName) applyShot(game, shotName);

function announce(text) {
  if (statusLine) statusLine.textContent = text;
}

function primaryAction() {
  ensureAudio();
  if (game.screen === 'title') {
    startRun(game);
    announce('Berlayar di Kanal Bakau. Cari kunci kuningan, lalu mercusuar.');
  } else if (game.screen === 'canal-clear') {
    advanceFromClear(game);
    announce(`Masuk ${game.canal.def.name}.`);
  } else if (game.screen === 'victory') {
    startRun(game);
    announce('Run baru dimulai di Kanal Bakau.');
  }
}

const input = createInput(canvas, {
  onKey(code) {
    if (game.shotMode) return;
    if (code === 'Space' || code === 'Enter') {
      if (game.screen !== 'sailing') primaryAction();
    } else if (code === 'KeyP' && game.screen === 'sailing') {
      game.paused = !game.paused;
      announce(game.paused ? 'Jeda.' : 'Lanjut berlayar.');
    } else if (code === 'KeyM') {
      game.muted = !game.muted;
      announce(game.muted ? 'Suara bisu.' : 'Suara menyala.');
    } else if (code === 'KeyR') {
      ensureAudio();
      if (game.screen === 'victory' || game.screen === 'title') primaryAction();
      else {
        restartCanal(game);
        announce(`${game.canal.def.name} diulang.`);
      }
    }
  },
  onPointer(px, py) {
    if (game.shotMode) return;
    ensureAudio();
    if (game.screen === 'title') {
      if (pointInRect(px, py, START_BUTTON)) primaryAction();
      return;
    }
    if (game.screen === 'canal-clear') {
      if (pointInRect(px, py, NEXT_BUTTON)) primaryAction();
      return;
    }
    if (game.screen === 'victory') {
      if (pointInRect(px, py, AGAIN_BUTTON)) primaryAction();
      return;
    }
    if (game.screen === 'sailing' && !game.paused) {
      const cell = mazeCellAtPixel(game, px, py, mazeGeometry(game));
      if (cell) chartCourseTo(game, cell.x, cell.y);
    }
  },
});

function drawFrame() {
  // Sea backdrop behind the panels.
  const sea = ctx.createLinearGradient(0, 0, 0, STAGE_H);
  sea.addColorStop(0, '#0d4a63');
  sea.addColorStop(1, '#08303f');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  drawScene(ctx, game, mazeGeometry(game));
  drawSidePanel(ctx, game);
  drawTopBar(ctx, game);
  drawOverlays(ctx, game);
  void PALETTE;
}

let lastStamp = performance.now();
function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  if (!game.shotMode) {
    updateGame(game, input, dt);
    for (const cue of game.events.splice(0)) playCue(cue, game.muted);
  }
  drawFrame();
  if (game.shotMode && !window.__shotReady) window.__shotReady = true;
  requestAnimationFrame(frame);
}

// A handle for the maker's own playtest: state in, nothing hidden.
window.__arusBalik = game;

drawFrame();
requestAnimationFrame(frame);
