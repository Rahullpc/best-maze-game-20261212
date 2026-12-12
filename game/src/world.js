// The living archipelago: run state, the tide clock, the boat, the crabs,
// pickups, whirlpools, currents, scoring and the chart that fills as you go.
//
// Screens: 'title' -> 'sailing' -> 'canal-clear' -> ... -> 'victory'.
// Pause is a flag over 'sailing', never a screen of its own.

import { BOAT, CANALS, HELM_TITLES, SCORE, TIDE_PHASES } from './config.js';
import { CELL, bfsPath, cellKey, generateCanal, isSailable } from './maze.js';

export function createGame() {
  const game = {
    screen: 'title',
    paused: false,
    muted: false,
    canalIndex: 0,
    canal: null,
    boat: null,
    tide: { phaseIndex: 0, phaseTime: 0, waterLevel: 0 },
    runTime: 0,       // whole-run clock, the counted run
    canalTime: 0,     // this canal's clock
    steps: 0,         // cells entered, whole run
    canalSteps: 0,
    score: 0,
    canalScore: 0,    // points earned in this canal (refunded on restart)
    pearlsTotal: 0,
    keysHeld: 0,
    explored: new Set(),
    particles: [],
    floaters: [],     // rising "+100" style text
    toast: null,      // { text, until } message line over the maze
    lastClear: null,  // stats of the canal just finished
    animTime: 0,
    events: [],       // sound cues drained by main each frame
    shotMode: false,
  };
  loadCanal(game, 0, { keepRun: false });
  return game;
}

export function gatesOpenNow(game) {
  const phase = TIDE_PHASES[game.tide.phaseIndex];
  return { pasangOpen: phase.pasangOpen, karangOpen: phase.karangOpen };
}

export function tidePhase(game) {
  return TIDE_PHASES[game.tide.phaseIndex];
}

export function tidePhaseRemaining(game) {
  return Math.max(0, tidePhase(game).seconds - game.tide.phaseTime);
}

export function nextTidePhase(game) {
  return TIDE_PHASES[(game.tide.phaseIndex + 1) % TIDE_PHASES.length];
}

/** Set the tide to an exact moment (used by the deterministic screenshots). */
export function setTide(game, phaseId, phaseTime) {
  const index = TIDE_PHASES.findIndex((p) => p.id === phaseId);
  game.tide.phaseIndex = index >= 0 ? index : 0;
  game.tide.phaseTime = phaseTime;
  game.tide.waterLevel = tidePhase(game).water;
}

export function loadCanal(game, index, { keepRun = true } = {}) {
  game.canalIndex = index;
  game.canal = generateCanal(CANALS[index], index);
  game.boat = {
    x: game.canal.start.x + 0.5,
    y: game.canal.start.y + 0.5,
    vx: 0, vy: 0, heading: -Math.PI / 2, sailTrim: 0,
    cellX: game.canal.start.x, cellY: game.canal.start.y,
    stamina: BOAT.staminaMax, invulnerable: 0, whirlpoolCooldown: 0,
    path: [], pathTarget: null, wakeTimer: 0,
  };
  game.canalTime = 0;
  game.canalSteps = 0;
  game.canalScore = 0;
  game.keysHeld = 0;
  game.explored = new Set();
  game.particles = [];
  game.floaters = [];
  game.toast = null;
  if (!keepRun) {
    game.runTime = 0;
    game.steps = 0;
    game.score = 0;
    game.pearlsTotal = 0;
  }
  revealAroundBoat(game);
}

export function startRun(game) {
  loadCanal(game, 0, { keepRun: false });
  setTide(game, 'surut', 0);
  game.screen = 'sailing';
  game.paused = false;
  say(game, `${CANALS[0].name}: cari ${CANALS[0].keys[0]}, lalu berlayar ke mercusuar!`);
  game.events.push('start');
}

export function restartCanal(game) {
  // Refund this canal's points and pearls; the run clock keeps its honesty
  // by also giving back this canal's seconds and steps.
  game.score -= game.canalScore;
  game.pearlsTotal -= game.canal.pearls.filter((p) => p.taken).length;
  game.runTime = Math.max(0, game.runTime - game.canalTime);
  game.steps = Math.max(0, game.steps - game.canalSteps);
  loadCanal(game, game.canalIndex, { keepRun: true });
  game.screen = 'sailing';
  game.paused = false;
  say(game, `${game.canal.def.name} diulang. Arus tidak menyimpan dendam.`);
}

export function say(game, text, seconds = 4.5) {
  game.toast = { text, until: game.animTime + seconds };
}

export function mapPercent(game) {
  const total = game.canal.cols * game.canal.rows;
  return Math.round((game.explored.size / total) * 100);
}

export function pearlsInCanal(game) {
  return game.canal.pearls.filter((p) => p.taken).length;
}

export function revealAroundBoat(game, radius = BOAT.sightRadiusCells) {
  const r = radius;
  const bx = Math.floor(game.boat.x);
  const by = Math.floor(game.boat.y);
  const reach = Math.ceil(r);
  for (let y = by - reach; y <= by + reach; y += 1) {
    for (let x = bx - reach; x <= bx + reach; x += 1) {
      if (x < 0 || y < 0 || x >= game.canal.cols || y >= game.canal.rows) continue;
      const d = Math.hypot(x + 0.5 - game.boat.x, y + 0.5 - game.boat.y);
      if (d <= r + 0.4) game.explored.add(cellKey(x, y));
    }
  }
}

/** Reveal every cell within sight of each cell on a path (screenshot aid). */
export function revealAlongPath(game, path, radius = BOAT.sightRadiusCells) {
  const savedX = game.boat.x;
  const savedY = game.boat.y;
  for (const cell of path) {
    game.boat.x = cell.x + 0.5;
    game.boat.y = cell.y + 0.5;
    revealAroundBoat(game, radius);
  }
  game.boat.x = savedX;
  game.boat.y = savedY;
}

function addScore(game, points, x, y, label) {
  game.score += points;
  game.canalScore += points;
  if (label) game.floaters.push({ x, y, text: label, born: game.animTime, color: '#fff3c4' });
}

function splash(game, x, y, count, color = '#ffffff') {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.6 + Math.random() * 1.6;
    game.particles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 0.4,
      born: game.animTime, life: 0.45 + Math.random() * 0.4, color,
      size: 0.05 + Math.random() * 0.07,
    });
  }
}

/** Click-to-sail: chart a BFS route that respects the gates as they stand. */
export function chartCourseTo(game, cellX, cellY) {
  const gates = gatesOpenNow(game);
  if (!isSailable(game.canal, cellX, cellY, gates)) {
    const cell = game.canal.grid[cellY]?.[cellX];
    if (cell === CELL.PASANG || cell === CELL.KARANG) {
      say(game, cell === CELL.PASANG
        ? 'Gerbang Pasang tertutup — ia membuka saat SURUT dan NAIK.'
        : 'Gerbang Karang tertutup — ia membuka saat NAIK dan PASANG.');
    }
    return false;
  }
  const from = { x: Math.floor(game.boat.x), y: Math.floor(game.boat.y) };
  const path = bfsPath(game.canal, from, { x: cellX, y: cellY }, gates);
  if (!path || path.length < 2) return false;
  game.boat.path = path.slice(1);
  game.boat.pathTarget = { x: cellX, y: cellY };
  game.events.push('chart');
  return true;
}

function boatCollides(game, x, y) {
  const r = BOAT.radiusCells;
  const gates = gatesOpenNow(game);
  const corners = [
    [x - r, y - r], [x + r, y - r], [x - r, y + r], [x + r, y + r],
    [x, y - r], [x, y + r], [x - r, y], [x + r, y],
  ];
  return corners.some(([cx, cy]) => !isSailable(game.canal, Math.floor(cx), Math.floor(cy), gates));
}

function moveBoat(game, input, dt) {
  const boat = game.boat;
  let wantX = input.x;
  let wantY = input.y;

  if (wantX !== 0 || wantY !== 0) {
    boat.path = [];
    boat.pathTarget = null;
  } else if (boat.path.length > 0) {
    const next = boat.path[0];
    const gates = gatesOpenNow(game);
    if (!isSailable(game.canal, next.x, next.y, gates)) {
      boat.path = [];
      boat.pathTarget = null;
      say(game, 'Gerbang menutup di depan haluan! Tunggu fase pasang berikutnya.');
      game.events.push('gateBlocked');
    } else {
      const dx = next.x + 0.5 - boat.x;
      const dy = next.y + 0.5 - boat.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.09) {
        boat.path.shift();
        if (boat.path.length === 0) boat.pathTarget = null;
      } else {
        wantX = dx / dist;
        wantY = dy / dist;
      }
    }
  }

  const sprinting = input.sprint && boat.stamina > 1 && (wantX !== 0 || wantY !== 0);
  if (sprinting) boat.stamina = Math.max(0, boat.stamina - BOAT.staminaDrainPerSecond * dt);
  else boat.stamina = Math.min(BOAT.staminaMax, boat.stamina + BOAT.staminaRegenPerSecond * dt);

  const speed = sprinting ? BOAT.sprintCellsPerSecond : BOAT.cruiseCellsPerSecond;
  const len = Math.hypot(wantX, wantY) || 1;
  let vx = (wantX / len) * speed * (wantX !== 0 || wantY !== 0 ? 1 : 0);
  let vy = (wantY / len) * speed * (wantX !== 0 || wantY !== 0 ? 1 : 0);

  // Deras currents shove the hull whether the helmsman likes it or not.
  const cellX = Math.floor(boat.x);
  const cellY = Math.floor(boat.y);
  const current = game.canal.currents.find((c) => c.x === cellX && c.y === cellY);
  if (current) {
    vx += current.dx * 2.1;
    vy += current.dy * 2.1;
    if (Math.random() < dt * 6) splash(game, boat.x, boat.y, 2, '#dffbff');
  }

  // Axis-separated movement so the hull slides along sandbanks.
  if (!boatCollides(game, boat.x + vx * dt, boat.y)) boat.x += vx * dt;
  if (!boatCollides(game, boat.x, boat.y + vy * dt)) boat.y += vy * dt;
  boat.vx = vx;
  boat.vy = vy;

  if (vx !== 0 || vy !== 0) {
    const target = Math.atan2(vy, vx);
    let turn = target - boat.heading;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    boat.heading += turn * Math.min(1, dt * 10);
    boat.sailTrim = Math.min(1, boat.sailTrim + dt * 3);
    boat.wakeTimer -= dt;
    if (boat.wakeTimer <= 0) {
      boat.wakeTimer = sprinting ? 0.05 : 0.11;
      splash(game, boat.x - Math.cos(boat.heading) * 0.3, boat.y - Math.sin(boat.heading) * 0.3, sprinting ? 3 : 1);
    }
  } else {
    boat.sailTrim = Math.max(0, boat.sailTrim - dt * 2);
  }

  const newCellX = Math.floor(boat.x);
  const newCellY = Math.floor(boat.y);
  if (newCellX !== boat.cellX || newCellY !== boat.cellY) {
    boat.cellX = newCellX;
    boat.cellY = newCellY;
    game.steps += 1;
    game.canalSteps += 1;
    revealAroundBoat(game);
  }
}

function updateTide(game, dt) {
  game.tide.phaseTime += dt;
  const phase = tidePhase(game);
  // Water level eases toward the phase target so shores visibly flood.
  game.tide.waterLevel += (phase.water - game.tide.waterLevel) * Math.min(1, dt * 0.7);
  if (game.tide.phaseTime >= phase.seconds) {
    game.tide.phaseTime -= phase.seconds;
    game.tide.phaseIndex = (game.tide.phaseIndex + 1) % TIDE_PHASES.length;
    const now = tidePhase(game);
    game.events.push('gate');
    if (now.id === 'pasang') say(game, 'PASANG! Gerbang Karang membuka, Gerbang Pasang menutup.');
    else if (now.id === 'surut') say(game, 'SURUT! Gerbang Pasang membuka, Gerbang Karang menutup.');
    else say(game, 'NAIK — air kendur: kedua gerbang terbuka sebentar!');
    // A gate closing on the boat nudges it to the nearest open water.
    const cell = game.canal.grid[Math.floor(game.boat.y)]?.[Math.floor(game.boat.x)];
    const gates = gatesOpenNow(game);
    if ((cell === CELL.PASANG && !gates.pasangOpen) || (cell === CELL.KARANG && !gates.karangOpen)) {
      nudgeToOpenWater(game);
    }
  }
}

function nudgeToOpenWater(game) {
  const gates = gatesOpenNow(game);
  const bx = Math.floor(game.boat.x);
  const by = Math.floor(game.boat.y);
  for (let radius = 1; radius < 5; radius += 1) {
    for (let y = by - radius; y <= by + radius; y += 1) {
      for (let x = bx - radius; x <= bx + radius; x += 1) {
        if (isSailable(game.canal, x, y, gates) && game.canal.grid[y][x] === CELL.WATER) {
          game.boat.x = x + 0.5;
          game.boat.y = y + 0.5;
          game.boat.path = [];
          splash(game, game.boat.x, game.boat.y, 14);
          say(game, 'Gerbang menutup — Sampan Layar terdorong ke air terbuka!');
          return;
        }
      }
    }
  }
}

function updateCrabs(game, dt) {
  for (const crab of game.canal.crabs) {
    crab.snapCooldown = Math.max(0, crab.snapCooldown - dt);
    if (crab.route.length < 2) continue;
    const targetIndex = crab.routeIndex + crab.direction;
    if (targetIndex < 0 || targetIndex >= crab.route.length) {
      crab.direction *= -1;
      continue;
    }
    const target = crab.route[targetIndex];
    const dx = target.x + 0.5 - crab.x;
    const dy = target.y + 0.5 - crab.y;
    const dist = Math.hypot(dx, dy);
    const step = crab.speed * dt;
    if (dist <= step) {
      crab.x = target.x + 0.5;
      crab.y = target.y + 0.5;
      crab.routeIndex = targetIndex;
    } else {
      crab.x += (dx / dist) * step;
      crab.y += (dy / dist) * step;
    }
  }
}

function checkPickupsAndHazards(game) {
  const boat = game.boat;
  const bx = Math.floor(boat.x);
  const by = Math.floor(boat.y);

  for (const pearl of game.canal.pearls) {
    if (!pearl.taken && pearl.x === bx && pearl.y === by) {
      pearl.taken = true;
      game.pearlsTotal += 1;
      addScore(game, SCORE.pearl, pearl.x + 0.5, pearl.y, `+${SCORE.pearl} mutiara`);
      splash(game, pearl.x + 0.5, pearl.y + 0.5, 10, '#ffe9a8');
      game.events.push('pearl');
    }
  }

  for (const key of game.canal.keys) {
    if (!key.taken && key.x === bx && key.y === by) {
      key.taken = true;
      game.keysHeld += 1;
      addScore(game, SCORE.key, key.x + 0.5, key.y, `+${SCORE.key}`);
      splash(game, key.x + 0.5, key.y + 0.5, 16, '#ffd94d');
      const left = game.canal.keys.length - game.keysHeld;
      say(game, left > 0
        ? `${key.name} di tangan! Masih ${left} kunci untuk rantai mercusuar.`
        : `${key.name} di tangan! Rantai mercusuar bisa dibuka — berlayarlah ke cahaya!`);
      game.events.push('key');
    }
  }

  if (boat.whirlpoolCooldown <= 0) {
    const mouth = game.canal.whirlpools.find((w) => w.x === bx && w.y === by);
    if (mouth) {
      splash(game, boat.x, boat.y, 22, '#bff3f2');
      boat.x = mouth.mate.x + 0.5;
      boat.y = mouth.mate.y + 0.5;
      boat.cellX = mouth.mate.x;
      boat.cellY = mouth.mate.y;
      boat.path = [];
      boat.pathTarget = null;
      boat.whirlpoolCooldown = 2.5;
      game.steps += 1;
      game.canalSteps += 1;
      revealAroundBoat(game);
      splash(game, boat.x, boat.y, 22, '#bff3f2');
      say(game, 'Pusaran menelan Sampan Layar dan memuntahkannya di seberang kanal!');
      game.events.push('whirlpool');
    }
  }

  if (boat.invulnerable <= 0) {
    for (const crab of game.canal.crabs) {
      if (crab.snapCooldown > 0) continue;
      const dist = Math.hypot(crab.x - boat.x, crab.y - boat.y);
      if (dist < 0.62) {
        crab.snapCooldown = 2.5;
        boat.invulnerable = 2;
        game.runTime += SCORE.crabPenaltySeconds;
        game.canalTime += SCORE.crabPenaltySeconds;
        const away = Math.atan2(boat.y - crab.y, boat.x - crab.x);
        const pushX = boat.x + Math.cos(away) * 0.9;
        const pushY = boat.y + Math.sin(away) * 0.9;
        if (!boatCollides(game, pushX, pushY)) {
          boat.x = pushX;
          boat.y = pushY;
        }
        boat.path = [];
        game.floaters.push({
          x: boat.x, y: boat.y - 0.4, text: `+${SCORE.crabPenaltySeconds} dtk!`,
          born: game.animTime, color: '#ffb3a7',
        });
        splash(game, boat.x, boat.y, 18, '#ffb3a7');
        say(game, `${crab.name} menjepit lambung! Terpental, penalti +${SCORE.crabPenaltySeconds} detik.`);
        game.events.push('crab');
        break;
      }
    }
  }

  // The lighthouse: chained until every brass key of this canal is held.
  if (bx === game.canal.exit.x && by === game.canal.exit.y) {
    if (game.keysHeld >= game.canal.keys.length) {
      finishCanal(game);
    } else if (!game.toast || game.toast.until < game.animTime) {
      const left = game.canal.keys.length - game.keysHeld;
      say(game, `Rantai mercusuar terkunci: masih butuh ${left} kunci kuningan.`);
      game.events.push('locked');
    }
  }
}

export function starsForCanal(game) {
  const def = game.canal.def;
  let stars = 1;
  if (game.canalTime <= def.parSeconds) stars += 1;
  if (pearlsInCanal(game) >= Math.ceil(def.pearls * 0.7) && game.canalTime <= def.parSeconds * 1.25) stars += 1;
  return stars;
}

function finishCanal(game) {
  const def = game.canal.def;
  const mapBonus = mapPercent(game) * SCORE.mapPercent;
  const parBonus = Math.max(0, Math.round(def.parSeconds - game.canalTime)) * SCORE.parSecond;
  addScore(game, SCORE.canalClear + mapBonus + parBonus, game.canal.exit.x + 0.5, game.canal.exit.y - 0.3,
    `+${SCORE.canalClear + mapBonus + parBonus}`);
  game.lastClear = {
    canalName: def.name,
    canalNumber: game.canalIndex + 1,
    time: game.canalTime,
    steps: game.canalSteps,
    pearls: pearlsInCanal(game),
    pearlsTotal: def.pearls,
    mapPercent: mapPercent(game),
    stars: starsForCanal(game),
    mapBonus,
    parBonus,
    score: game.score,
  };
  for (let i = 0; i < 60; i += 1) {
    splash(game, game.boat.x + (Math.random() - 0.5) * 2, game.boat.y - Math.random(), 1,
      ['#ffd94d', '#ff6b5e', '#37b8c9', '#ffffff'][i % 4]);
  }
  game.events.push(game.canalIndex === CANALS.length - 1 ? 'victory' : 'clear');
  game.screen = game.canalIndex === CANALS.length - 1 ? 'victory' : 'canal-clear';
}

export function advanceFromClear(game) {
  if (game.screen !== 'canal-clear') return;
  loadCanal(game, game.canalIndex + 1, { keepRun: true });
  game.screen = 'sailing';
  say(game, `${game.canal.def.name} — ${game.canal.def.motto}`);
  game.events.push('start');
}

export function helmTitle(score) {
  return HELM_TITLES.find((t) => score >= t.min).title;
}

/** One simulation step. `input` is {x, y, sprint} from keyboard or path. */
export function updateGame(game, input, dt) {
  game.animTime += dt;
  game.particles = game.particles.filter((p) => game.animTime - p.born < p.life);
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 2.2 * dt;
  }
  game.floaters = game.floaters.filter((f) => game.animTime - f.born < 1.6);

  if (game.screen !== 'sailing' || game.paused) return;
  game.runTime += dt;
  game.canalTime += dt;
  game.boat.invulnerable = Math.max(0, game.boat.invulnerable - dt);
  game.boat.whirlpoolCooldown = Math.max(0, game.boat.whirlpoolCooldown - dt);
  updateTide(game, dt);
  moveBoat(game, input, dt);
  updateCrabs(game, dt);
  checkPickupsAndHazards(game);
}
