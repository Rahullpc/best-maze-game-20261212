// Canal generation and pathfinding.
//
// A canal is a grid of cells: sand-and-mangrove walls, open water, and two
// kinds of tidal gate. The maze itself is carved by a seeded recursive
// backtracker, then a few extra loops are knocked through so the chart has
// choices, not just one corridor. Gates are carved into walls that already
// have water on both sides: they are shortcuts that open and close with the
// tide, never the only way through. That one design rule is what makes
// every canal solvable at every moment of the tide clock, and the solver
// below proves it for all five canals.

import { makeRng, rngInt, shuffled, cellHash } from './random.js';

export const CELL = { WALL: 'wall', WATER: 'water', PASANG: 'pasang', KARANG: 'karang' };

const DIRS = [
  { dx: 1, dy: 0, name: 'east' },
  { dx: -1, dy: 0, name: 'west' },
  { dx: 0, dy: 1, name: 'south' },
  { dx: 0, dy: -1, name: 'north' },
];

export function cellKey(x, y) {
  return `${x},${y}`;
}

/** Is this cell sailable right now, given which gates the tide holds open? */
export function isSailable(canal, x, y, gates) {
  if (x < 0 || y < 0 || x >= canal.cols || y >= canal.rows) return false;
  const cell = canal.grid[y][x];
  if (cell === CELL.WATER) return true;
  if (cell === CELL.PASANG) return gates.pasangOpen;
  if (cell === CELL.KARANG) return gates.karangOpen;
  return false;
}

/** Breadth-first distances over sailable cells. Returns a Map "x,y" -> steps. */
export function bfsDistances(canal, from, gates) {
  const dist = new Map([[cellKey(from.x, from.y), 0]]);
  const queue = [from];
  for (let head = 0; head < queue.length; head += 1) {
    const cur = queue[head];
    const d = dist.get(cellKey(cur.x, cur.y));
    for (const dir of DIRS) {
      const nx = cur.x + dir.dx;
      const ny = cur.y + dir.dy;
      const key = cellKey(nx, ny);
      if (!dist.has(key) && isSailable(canal, nx, ny, gates)) {
        dist.set(key, d + 1);
        queue.push({ x: nx, y: ny });
      }
    }
  }
  return dist;
}

/** Shortest sailable path from `from` to `to` (both inclusive), or null. */
export function bfsPath(canal, from, to, gates) {
  if (!isSailable(canal, to.x, to.y, gates)) return null;
  const cameFrom = new Map([[cellKey(from.x, from.y), null]]);
  const queue = [from];
  for (let head = 0; head < queue.length; head += 1) {
    const cur = queue[head];
    if (cur.x === to.x && cur.y === to.y) break;
    for (const dir of DIRS) {
      const nx = cur.x + dir.dx;
      const ny = cur.y + dir.dy;
      const key = cellKey(nx, ny);
      if (!cameFrom.has(key) && isSailable(canal, nx, ny, gates)) {
        cameFrom.set(key, cur);
        queue.push({ x: nx, y: ny });
      }
    }
  }
  if (!cameFrom.has(cellKey(to.x, to.y))) return null;
  const path = [];
  let cur = to;
  while (cur) {
    path.push(cur);
    cur = cameFrom.get(cellKey(cur.x, cur.y));
  }
  return path.reverse();
}

/**
 * Prove a canal can always be finished: with both gate kinds shut (the
 * worst the tide can do) every key and the lighthouse must still be
 * reachable from the start, and with both open the same must hold.
 */
export function verifyCanalSolvable(canal) {
  const reports = [];
  for (const gates of [
    { pasangOpen: false, karangOpen: false },
    { pasangOpen: true, karangOpen: false },
    { pasangOpen: false, karangOpen: true },
    { pasangOpen: true, karangOpen: true },
  ]) {
    const dist = bfsDistances(canal, canal.start, gates);
    const missing = [];
    for (const key of canal.keys) {
      if (!dist.has(cellKey(key.x, key.y))) missing.push(key.name);
    }
    if (!dist.has(cellKey(canal.exit.x, canal.exit.y))) missing.push('mercusuar');
    reports.push({ gates, reachable: dist.size, missing });
  }
  return { solvable: reports.every((r) => r.missing.length === 0), reports };
}

function carveMaze(cols, rows, rng) {
  const grid = Array.from({ length: rows }, () => Array(cols).fill(CELL.WALL));
  const stack = [{ x: 1, y: 1 }];
  grid[1][1] = CELL.WATER;
  const visited = new Set(['1,1']);
  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const options = DIRS
      .map((d) => ({ x: cur.x + d.dx * 2, y: cur.y + d.dy * 2, wx: cur.x + d.dx, wy: cur.y + d.dy }))
      .filter((n) => n.x > 0 && n.y > 0 && n.x < cols - 1 && n.y < rows - 1 && !visited.has(cellKey(n.x, n.y)));
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const next = options[rngInt(rng, options.length)];
    grid[next.wy][next.wx] = CELL.WATER;
    grid[next.y][next.x] = CELL.WATER;
    visited.add(cellKey(next.x, next.y));
    stack.push({ x: next.x, y: next.y });
  }
  return grid;
}

/** Interior walls with water on two opposite sides: loop and gate material. */
function bridgeWalls(grid, cols, rows) {
  const found = [];
  for (let y = 1; y < rows - 1; y += 1) {
    for (let x = 1; x < cols - 1; x += 1) {
      if (grid[y][x] !== CELL.WALL) continue;
      const horizontal = grid[y][x - 1] === CELL.WATER && grid[y][x + 1] === CELL.WATER;
      const vertical = grid[y - 1][x] === CELL.WATER && grid[y + 1][x] === CELL.WATER;
      if (horizontal || vertical) found.push({ x, y, axis: horizontal ? 'h' : 'v' });
    }
  }
  return found;
}

function spacedPicks(rng, candidates, count, minGap, taken) {
  const picks = [];
  const pool = shuffled(rng, candidates);
  for (const gap of [minGap, Math.max(2, minGap - 2), 2, 0]) {
    for (const cell of pool) {
      if (picks.length >= count) break;
      if (taken.has(cellKey(cell.x, cell.y))) continue;
      const farEnough = picks.every(
        (p) => Math.abs(p.x - cell.x) + Math.abs(p.y - cell.y) >= gap,
      );
      if (farEnough) {
        picks.push(cell);
        taken.add(cellKey(cell.x, cell.y));
      }
    }
    if (picks.length >= count) break;
  }
  return picks;
}

/**
 * Build one canal from its config row: maze, gates, keys, pearls, crabs,
 * whirlpools, currents and decoration, all from the canal's fixed seed.
 */
export function generateCanal(def, index) {
  const rng = makeRng(def.seed);
  const { cols, rows } = def;
  const grid = carveMaze(cols, rows, rng);

  // Knock a few loops through so the chart offers real route choices.
  const bridges = shuffled(rng, bridgeWalls(grid, cols, rows));
  const loopCount = Math.floor(cols * rows * 0.028);
  let loops = 0;
  for (const wall of bridges) {
    if (loops >= loopCount) break;
    grid[wall.y][wall.x] = CELL.WATER;
    loops += 1;
  }

  const start = { x: 1, y: rows - 2 };
  const canal = { def, index, cols, rows, grid, start, exit: null, keys: [], pearls: [], crabs: [], whirlpools: [], currents: [], gates: [], decor: new Map() };

  // The lighthouse stands on the water cell farthest from the start.
  const bothShut = { pasangOpen: false, karangOpen: false };
  const distFromStart = bfsDistances(canal, start, bothShut);
  let farthest = start;
  let farthestDist = -1;
  for (const [key, d] of distFromStart) {
    if (d > farthestDist) {
      farthestDist = d;
      const [x, y] = key.split(',').map(Number);
      farthest = { x, y };
    }
  }
  canal.exit = farthest;
  canal.solutionSteps = farthestDist;

  // Tidal gates: remaining bridge walls, spaced apart, away from the ends.
  const gateCandidates = bridgeWalls(grid, cols, rows).filter((w) => {
    const nearStart = Math.abs(w.x - start.x) + Math.abs(w.y - start.y) <= 3;
    const nearExit = Math.abs(w.x - farthest.x) + Math.abs(w.y - farthest.y) <= 3;
    return !nearStart && !nearExit;
  });
  const taken = new Set([cellKey(start.x, start.y), cellKey(farthest.x, farthest.y)]);
  const gateCells = spacedPicks(rng, gateCandidates, def.pasangGates + def.karangGates, 5, taken);
  gateCells.forEach((cell, i) => {
    const kind = i % 2 === 0 ? CELL.PASANG : CELL.KARANG;
    // Keep the promised counts even if spacing ran short.
    const pasangSoFar = canal.gates.filter((g) => g.kind === CELL.PASANG).length;
    const finalKind = pasangSoFar >= def.pasangGates ? CELL.KARANG
      : canal.gates.length - pasangSoFar >= def.karangGates ? CELL.PASANG : kind;
    grid[cell.y][cell.x] = finalKind;
    canal.gates.push({ x: cell.x, y: cell.y, kind: finalKind, axis: cell.axis });
  });

  // Everything placed from here sits on open water, far from the start,
  // spaced so a screenshot reads as a chart full of named things.
  const waterCells = [];
  for (let y = 1; y < rows - 1; y += 1) {
    for (let x = 1; x < cols - 1; x += 1) {
      if (grid[y][x] === CELL.WATER) waterCells.push({ x, y, dist: distFromStart.get(cellKey(x, y)) ?? 0 });
    }
  }
  const farWater = waterCells.filter((c) => c.dist >= Math.floor(farthestDist * 0.45));
  const midWater = waterCells.filter((c) => c.dist >= 5);

  const keyCells = spacedPicks(rng, farWater, def.keys.length, 7, taken);
  canal.keys = keyCells.map((cell, i) => ({ x: cell.x, y: cell.y, name: def.keys[i], taken: false }));

  const pearlCells = spacedPicks(rng, midWater, def.pearls, 4, taken);
  canal.pearls = pearlCells.map((cell) => ({ x: cell.x, y: cell.y, taken: false }));

  // Whirlpool pairs: two distant mouths, each spitting the boat out of the other.
  for (let pair = 0; pair < def.whirlpools; pair += 1) {
    const mouths = spacedPicks(rng, farWater, 2, 12, taken);
    if (mouths.length === 2) {
      canal.whirlpools.push(
        { x: mouths[0].x, y: mouths[0].y, pairId: pair, mate: mouths[1] },
        { x: mouths[1].x, y: mouths[1].y, pairId: pair, mate: mouths[0] },
      );
    }
  }

  // Currents: water cells that shove the boat toward a neighbouring channel.
  const currentCells = spacedPicks(rng, midWater, def.currents, 4, taken);
  canal.currents = currentCells.map((cell) => {
    const exits = DIRS.filter((d) => grid[cell.y + d.dy]?.[cell.x + d.dx] === CELL.WATER);
    const dir = exits.length > 0 ? exits[rngInt(rng, exits.length)] : DIRS[0];
    return { x: cell.x, y: cell.y, dx: dir.dx, dy: dir.dy };
  });

  // Crab patrols: a home cell and a far endpoint, walked back and forth
  // along the shortest sailable route between them.
  const crabHomes = spacedPicks(rng, midWater, def.crabs.length, 8, taken);
  canal.crabs = crabHomes.map((home, i) => {
    const dist = bfsDistances(canal, home, bothShut);
    const endpoints = [...dist.entries()]
      .filter(([, d]) => d >= 6 && d <= 11)
      .map(([key]) => {
        const [x, y] = key.split(',').map(Number);
        return { x, y };
      });
    const far = endpoints.length > 0 ? endpoints[rngInt(rng, endpoints.length)] : home;
    const route = bfsPath(canal, home, far, bothShut) ?? [home];
    return {
      name: def.crabs[i], home, route, routeIndex: 0, direction: 1,
      x: home.x + 0.5, y: home.y + 0.5, speed: 1.15 + index * 0.12 + i * 0.08,
      snapCooldown: 0, phase: rng() * Math.PI * 2,
    };
  });

  // Decoration, hashed per cell so it is dense, named and never flickers:
  // mangrove stands, coral heads, starfish, rocks and fisher huts on land;
  // seaweed, lily pads and channel buoys on water.
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const h = cellHash(x, y, def.seed);
      if (grid[y][x] === CELL.WALL) {
        const kind = h < 0.42 ? 'mangrove' : h < 0.58 ? 'coral' : h < 0.7 ? 'starfish' : h < 0.8 ? 'rock' : h < 0.86 ? 'hut' : 'shells';
        canal.decor.set(cellKey(x, y), { kind, variant: cellHash(x, y, def.seed + 7) });
      } else if (grid[y][x] === CELL.WATER && h < 0.3) {
        const kind = h < 0.14 ? 'seaweed' : h < 0.23 ? 'lily' : 'buoy';
        canal.decor.set(cellKey(x, y), { kind, variant: cellHash(x, y, def.seed + 13) });
      }
    }
  }

  canal.waterCellCount = waterCells.length;
  return canal;
}
