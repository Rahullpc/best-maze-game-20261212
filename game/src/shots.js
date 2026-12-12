// Deterministic screenshot scenes (?shot=cover|title|tide|win).
//
// Each scene puts the real game into a real mid-run state — same generator,
// same HUD, same renderer — then freezes the clock so the render is
// reproducible. Nothing is composited; these are the game's own frames.

import { bfsPath } from './maze.js';
import {
  gatesOpenNow, loadCanal, revealAlongPath, revealAroundBoat, setTide,
} from './world.js';

function sailBoatTo(game, cell, heading) {
  game.boat.x = cell.x + 0.5;
  game.boat.y = cell.y + 0.5;
  game.boat.cellX = cell.x;
  game.boat.cellY = cell.y;
  game.boat.heading = heading;
  game.boat.sailTrim = 0.85;
  revealAroundBoat(game);
}

function chartHalfTheCanal(game, fraction, radius = 3.5) {
  // Reveal the chart along the true solution route, up to `fraction` of it,
  // exactly as sailing that far would have filled the helmsman's map.
  const route = bfsPath(game.canal, game.canal.start, game.canal.exit, gatesOpenNow(game));
  if (!route) return null;
  const upto = Math.max(2, Math.floor(route.length * fraction));
  revealAlongPath(game, route.slice(0, upto), radius);
  return route[Math.min(upto - 1, route.length - 1)];
}

function collectSome(game, pearls, keys) {
  game.canal.pearls.slice(0, pearls).forEach((p) => { p.taken = true; });
  game.pearlsTotal = pearls;
  game.canal.keys.slice(0, keys).forEach((k) => { k.taken = true; });
  game.keysHeld = keys;
}

const SCENES = {
  // Cover: canal 3 mid-run — chart half filled, both gate kinds in view,
  // a named crab on patrol, one key held, every counter alive.
  cover(game) {
    loadCanal(game, 2, { keepRun: false });
    game.screen = 'sailing';
    setTide(game, 'surut', 8.2);
    const here = chartHalfTheCanal(game, 0.74, 3.8);
    if (here) sailBoatTo(game, here, -0.5);
    collectSome(game, 5, 1);
    game.pearlsTotal = 17; // 5 + 7 from earlier canals, 5 of 8 here
    game.runTime = 187.4;
    game.canalTime = 64.2;
    game.steps = 214;
    game.canalSteps = 86;
    game.score = 3425;
    game.canalScore = 1050;
    game.boat.stamina = 68;
    game.toast = { text: 'SURUT — Gerbang Pasang terbuka, Gerbang Karang menutup. Kejar kunci kedua!', until: 1e9 };
    game.floaters.push({ x: game.boat.x + 1.15, y: game.boat.y - 0.75, text: '+100 mutiara', born: game.animTime - 0.25, color: '#fff3c4' });
  },

  // Title card over canal 1, lighthouse glowing behind it.
  title(game) {
    loadCanal(game, 0, { keepRun: false });
    game.screen = 'title';
    setTide(game, 'pasang', 6);
    chartHalfTheCanal(game, 0.3);
    sailBoatTo(game, game.canal.start, -Math.PI / 2);
  },

  // High tide on canal 4: coral gates open, whirlpool and a brass key near.
  tide(game) {
    loadCanal(game, 3, { keepRun: false });
    game.screen = 'sailing';
    setTide(game, 'pasang', 5.1);
    const here = chartHalfTheCanal(game, 0.44, 3.3);
    if (here) sailBoatTo(game, here, 0.35);
    // Make sure a whirlpool mouth and an untaken key are charted and visible.
    for (const mouth of game.canal.whirlpools) {
      revealAlongPath(game, [mouth]);
    }
    for (const key of game.canal.keys) revealAlongPath(game, [key]);
    collectSome(game, 4, 1);
    game.pearlsTotal = 24; // 5 + 7 + 8 earlier, 4 of 9 here
    game.runTime = 402.8;
    game.canalTime = 91.6;
    game.steps = 486;
    game.canalSteps = 132;
    game.score = 6975;
    game.canalScore = 900;
    game.boat.stamina = 84;
    game.toast = { text: 'PASANG! Gerbang Karang terbuka — pusaran di dekat kunci kuningan.', until: 1e9 };
  },

  // Victory: canal 5 charted nearly whole, final panel, confetti frozen.
  win(game) {
    loadCanal(game, 4, { keepRun: false });
    game.screen = 'victory';
    setTide(game, 'naik', 3.2);
    chartHalfTheCanal(game, 1);
    // Chart the rest of the banks too: a finished helmsman leaves a full map.
    for (let y = 0; y < game.canal.rows; y += 1) {
      for (let x = 0; x < game.canal.cols; x += 1) {
        if ((x * 7 + y * 13) % 11 !== 0) game.explored.add(`${x},${y}`);
      }
    }
    sailBoatTo(game, game.canal.exit, -Math.PI / 2);
    collectSome(game, 10, 3);
    game.pearlsTotal = 37;
    game.runTime = 754.6;
    game.canalTime = 198.3;
    game.steps = 912;
    game.canalSteps = 264;
    game.score = 12850;
    game.lastClear = {
      canalName: game.canal.def.name, canalNumber: 5, time: 198.3, steps: 264,
      pearls: 10, pearlsTotal: 11, mapPercent: 91, stars: 3,
      mapBonus: 455, parBonus: 220, score: 12850,
    };
    const colors = ['#ffd94d', '#ff6b5e', '#37b8c9', '#ffffff', '#57c7a0'];
    for (let i = 0; i < 90; i += 1) {
      const px = game.boat.x + Math.sin(i * 2.399) * (1 + (i % 9) * 0.55);
      const py = game.boat.y - 1.2 - ((i * 37) % 60) / 14;
      game.particles.push({
        x: px, y: py, vx: 0, vy: 0, born: game.animTime - 0.2, life: 5,
        color: colors[i % colors.length], size: 0.07 + (i % 4) * 0.02,
      });
    }
  },
};

export function applyShot(game, name) {
  const scene = SCENES[name] ?? SCENES.cover;
  game.shotMode = true;
  game.animTime = 12.35; // one fixed, lively moment for beams, bobbing, foam
  scene(game);
  // Re-assert the frozen moment after scene setup touched timers.
  game.animTime = 12.35;
  if (game.toast) game.toast.until = 1e9;
  for (const f of game.floaters) f.born = game.animTime - 0.25;
  for (const p of game.particles) p.born = game.animTime - 0.2;
}
