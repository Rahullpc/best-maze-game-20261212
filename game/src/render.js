// Drawing the archipelago: turquoise channels between cream sandbanks and
// mangrove stands, brass keys, pearls in open shells, proud patrol crabs,
// whirlpools, deras currents, two kinds of tidal gate, and at the far end
// of every canal a red-and-white lighthouse with a turning beam.
//
// Everything is canvas shapes — no image files — and decoration placement is
// hashed per cell, so the chart is dense and alive yet never flickers.

import { LAYOUT, PALETTE } from './config.js';
import { CELL, cellKey } from './maze.js';
import { cellHash } from './random.js';
import { gatesOpenNow } from './world.js';

export const FONT_UI = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';
export const FONT_TITLE = 'Georgia, "Times New Roman", serif';

export function mazeGeometry(game) {
  const { cols, rows } = game.canal;
  const cell = Math.floor(Math.min(LAYOUT.maze.w / cols, LAYOUT.maze.h / rows));
  const boardW = cell * cols;
  const boardH = cell * rows;
  return {
    cell,
    originX: LAYOUT.maze.x + Math.floor((LAYOUT.maze.w - boardW) / 2),
    originY: LAYOUT.maze.y + Math.floor((LAYOUT.maze.h - boardH) / 2),
    boardW,
    boardH,
  };
}

export function rr(ctx, x, y, w, h, radius) {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function lerpColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const mix = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${mix[0]},${mix[1]},${mix[2]})`;
}

function cellCenter(geo, x, y) {
  return { px: geo.originX + (x + 0.5) * geo.cell, py: geo.originY + (y + 0.5) * geo.cell };
}

function drawWater(ctx, game, geo) {
  const { canal } = game;
  const t = game.animTime;
  const base = lerpColor(PALETTE.waterLow, PALETTE.waterHigh, game.tide.waterLevel);
  ctx.fillStyle = base;
  ctx.fillRect(geo.originX, geo.originY, geo.boardW, geo.boardH);
  // Sun glitter: short bright strokes that drift with the tide.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  for (let y = 0; y < canal.rows; y += 1) {
    for (let x = 0; x < canal.cols; x += 1) {
      if (canal.grid[y][x] === CELL.WALL) continue;
      const h = cellHash(x, y, canal.def.seed + 31);
      if (h > 0.55) continue;
      const { px, py } = cellCenter(geo, x, y);
      const drift = Math.sin(t * 1.4 + h * 20) * geo.cell * 0.14;
      const len = geo.cell * (0.22 + h * 0.2);
      ctx.beginPath();
      ctx.moveTo(px - len / 2 + drift, py + (h - 0.3) * geo.cell * 0.5);
      ctx.lineTo(px + len / 2 + drift, py + (h - 0.3) * geo.cell * 0.5);
      ctx.stroke();
    }
  }
}

function drawWallCell(ctx, game, geo, x, y) {
  const { cell } = geo;
  const px = geo.originX + x * cell;
  const py = geo.originY + y * cell;
  const h = cellHash(x, y, game.canal.def.seed + 3);
  // Cream sandbank with a shaded southern edge; high water eats the shore.
  const inset = 1 + game.tide.waterLevel * 2.2;
  ctx.fillStyle = PALETTE.sandShade;
  rr(ctx, px + inset, py + inset + 2, cell - inset * 2, cell - inset * 2, cell * 0.28);
  ctx.fill();
  ctx.fillStyle = h > 0.5 ? PALETTE.sand : '#f6e3b8';
  rr(ctx, px + inset, py + inset, cell - inset * 2, cell - inset * 2, cell * 0.28);
  ctx.fill();
  // Foam lapping the bank.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.4;
  rr(ctx, px + inset - 1, py + inset - 1, cell - inset * 2 + 2, cell - inset * 2 + 2, cell * 0.3);
  ctx.stroke();

  const decor = game.canal.decor.get(cellKey(x, y));
  if (!decor) return;
  const { px: cx, py: cy } = cellCenter(geo, x, y);
  const v = decor.variant;
  if (decor.kind === 'mangrove') {
    // A stand of mangrove: root strokes, then layered green canopy blobs.
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = Math.max(1.4, cell * 0.06);
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(cx + i * cell * 0.16, cy + cell * 0.3);
      ctx.lineTo(cx + i * cell * 0.05, cy + cell * 0.02);
      ctx.stroke();
    }
    const blobs = [[0, -0.14, 0.34], [-0.2, 0.02, 0.26], [0.2, 0.02, 0.26], [0, 0.08, 0.3]];
    for (const [ox, oy, r] of blobs) {
      ctx.fillStyle = PALETTE.mangroveDark;
      ctx.beginPath();
      ctx.arc(cx + ox * cell, cy + oy * cell + 2, r * cell, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.mangrove;
      ctx.beginPath();
      ctx.arc(cx + ox * cell, cy + oy * cell, r * cell, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(cx - cell * 0.1, cy - cell * 0.24, cell * 0.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (decor.kind === 'coral') {
    ctx.strokeStyle = PALETTE.coral;
    ctx.lineWidth = Math.max(2, cell * 0.09);
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i += 1) {
      const lean = (v - 0.5 + i * 0.35 - 0.35) * cell;
      ctx.beginPath();
      ctx.moveTo(cx + (i - 1) * cell * 0.16, cy + cell * 0.28);
      ctx.quadraticCurveTo(cx + lean * 0.4, cy, cx + lean, cy - cell * (0.22 + v * 0.14));
      ctx.stroke();
      ctx.fillStyle = '#ffb3a7';
      ctx.beginPath();
      ctx.arc(cx + lean, cy - cell * (0.22 + v * 0.14), cell * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (decor.kind === 'starfish') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(v * Math.PI);
    ctx.fillStyle = '#ff9e57';
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = (i % 2 === 0 ? 0.3 : 0.14) * cell;
      const sx = Math.cos(angle) * r;
      const sy = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff3e0';
    ctx.beginPath();
    ctx.arc(0, 0, cell * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (decor.kind === 'rock') {
    ctx.fillStyle = '#8d9aa5';
    ctx.beginPath();
    ctx.ellipse(cx, cy + cell * 0.06, cell * 0.3, cell * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#aebbc4';
    ctx.beginPath();
    ctx.ellipse(cx - cell * 0.07, cy - cell * 0.04, cell * 0.2, cell * 0.14, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (decor.kind === 'hut') {
    // A fisher hut on stilts: the archipelago is inhabited.
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = Math.max(1.4, cell * 0.05);
    for (const ox of [-0.18, 0.18]) {
      ctx.beginPath();
      ctx.moveTo(cx + ox * cell, cy + cell * 0.34);
      ctx.lineTo(cx + ox * cell, cy + cell * 0.08);
      ctx.stroke();
    }
    ctx.fillStyle = '#c98d54';
    ctx.fillRect(cx - cell * 0.24, cy - cell * 0.12, cell * 0.48, cell * 0.24);
    ctx.fillStyle = '#8a5a33';
    ctx.beginPath();
    ctx.moveTo(cx - cell * 0.34, cy - cell * 0.12);
    ctx.lineTo(cx, cy - cell * 0.38);
    ctx.lineTo(cx + cell * 0.34, cy - cell * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(cx - cell * 0.06, cy - cell * 0.06, cell * 0.12, cell * 0.12);
  } else {
    // Shells scattered on the sand.
    ctx.fillStyle = '#fff7ec';
    for (let i = 0; i < 3; i += 1) {
      const hx = cellHash(x * 3 + i, y, 91);
      const hy = cellHash(x, y * 3 + i, 97);
      ctx.beginPath();
      ctx.arc(px + cell * (0.25 + hx * 0.5), py + cell * (0.25 + hy * 0.5), cell * 0.06, Math.PI, 0);
      ctx.fill();
    }
  }
}

function drawWaterDecor(ctx, game, geo, x, y) {
  const decor = game.canal.decor.get(cellKey(x, y));
  if (!decor) return;
  const { cell } = geo;
  const { px: cx, py: cy } = cellCenter(geo, x, y);
  const t = game.animTime;
  if (decor.kind === 'seaweed') {
    ctx.strokeStyle = 'rgba(31,107,65,0.75)';
    ctx.lineWidth = Math.max(1.6, cell * 0.07);
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i += 1) {
      const sway = Math.sin(t * 1.8 + x + i) * cell * 0.08;
      ctx.beginPath();
      ctx.moveTo(cx + i * cell * 0.16, cy + cell * 0.3);
      ctx.quadraticCurveTo(cx + i * cell * 0.16 + sway, cy, cx + i * cell * 0.16 - sway, cy - cell * 0.28);
      ctx.stroke();
    }
  } else if (decor.kind === 'lily') {
    ctx.fillStyle = '#3fae6a';
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.26, 0.5, Math.PI * 2 - 0.5);
    ctx.lineTo(cx, cy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffb7d5';
    ctx.beginPath();
    ctx.arc(cx + cell * 0.08, cy - cell * 0.06, cell * 0.09, 0, Math.PI * 2);
    ctx.fill();
  } else if (decor.kind === 'buoy') {
    const bob = Math.sin(t * 2.2 + x * 1.7 + y) * cell * 0.04;
    ctx.fillStyle = PALETTE.coral;
    ctx.beginPath();
    ctx.arc(cx, cy + bob, cell * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - cell * 0.14, cy + bob - cell * 0.045, cell * 0.28, cell * 0.09);
  }
}

function drawGate(ctx, game, geo, gate, open) {
  const { cell } = geo;
  const px = geo.originX + gate.x * cell;
  const py = geo.originY + gate.y * cell;
  const { px: cx, py: cy } = cellCenter(geo, gate.x, gate.y);
  const isPasang = gate.kind === CELL.PASANG;
  const t = game.animTime;
  ctx.save();
  if (open) ctx.globalAlpha = 0.32;
  if (isPasang) {
    // Gerbang Pasang: a timber sluice gate. Open, it sinks beneath the water.
    const sink = open ? cell * 0.34 : 0;
    ctx.fillStyle = '#6e4a26';
    const postW = cell * 0.16;
    if (gate.axis === 'h') {
      ctx.fillRect(px + 1, py + cell * 0.08, postW, cell * 0.84);
      ctx.fillRect(px + cell - postW - 1, py + cell * 0.08, postW, cell * 0.84);
    } else {
      ctx.fillRect(px + cell * 0.08, py + 1, cell * 0.84, postW);
      ctx.fillRect(px + cell * 0.08, py + cell - postW - 1, cell * 0.84, postW);
    }
    ctx.fillStyle = '#a06a35';
    for (let i = 0; i < 3; i += 1) {
      if (gate.axis === 'h') {
        ctx.fillRect(px + postW + 2, py + cell * (0.14 + i * 0.26) + sink, cell - postW * 2 - 4, cell * 0.2);
      } else {
        ctx.fillRect(px + cell * (0.14 + i * 0.26) + sink, py + postW + 2, cell * 0.2, cell - postW * 2 - 4);
      }
    }
    // Wave sign painted on the gate.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.6, cell * 0.06);
    ctx.beginPath();
    for (let i = 0; i <= 12; i += 1) {
      const wx = cx - cell * 0.24 + (i / 12) * cell * 0.48;
      const wy = cy + sink + Math.sin((i / 12) * Math.PI * 2 + t * 2) * cell * 0.05;
      if (i === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
    }
    ctx.stroke();
  } else {
    // Gerbang Karang: a coral arch that only high water can float a boat over.
    const rise = open ? cell * 0.3 : 0;
    ctx.strokeStyle = PALETTE.coralDark;
    ctx.lineWidth = Math.max(2.4, cell * 0.13);
    ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i += 1) {
      const lean = i * cell * 0.14;
      ctx.beginPath();
      ctx.moveTo(cx + lean, cy + cell * 0.4 + rise);
      ctx.quadraticCurveTo(cx + lean * 1.4, cy, cx + lean * 0.6, cy - cell * (0.34 - Math.abs(i) * 0.05) + rise);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffb3a7';
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.arc(cx + i * cell * 0.084, cy - cell * (0.34 - Math.abs(i) * 0.05) + rise, cell * 0.06, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  if (open) {
    // Foam streaming through the open gate.
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 2; i += 1) {
      const off = ((t * 0.7 + i * 0.5) % 1 - 0.5) * cell * 0.7;
      ctx.beginPath();
      if (gate.axis === 'h') {
        ctx.moveTo(cx + off, cy - cell * 0.2);
        ctx.lineTo(cx + off + cell * 0.16, cy - cell * 0.2);
        ctx.moveTo(cx + off, cy + cell * 0.2);
        ctx.lineTo(cx + off + cell * 0.16, cy + cell * 0.2);
      } else {
        ctx.moveTo(cx - cell * 0.2, cy + off);
        ctx.lineTo(cx - cell * 0.2, cy + off + cell * 0.16);
        ctx.moveTo(cx + cell * 0.2, cy + off);
        ctx.lineTo(cx + cell * 0.2, cy + off + cell * 0.16);
      }
      ctx.stroke();
    }
  }
}

function drawWhirlpool(ctx, game, geo, mouth) {
  const { cell } = geo;
  const { px: cx, py: cy } = cellCenter(geo, mouth.x, mouth.y);
  const t = game.animTime;
  ctx.save();
  ctx.translate(cx, cy);
  for (let ring = 0; ring < 3; ring += 1) {
    const r = cell * (0.36 - ring * 0.1);
    ctx.strokeStyle = ring % 2 === 0 ? 'rgba(255,255,255,0.9)' : 'rgba(11,94,115,0.75)';
    ctx.lineWidth = Math.max(2, cell * 0.07);
    ctx.beginPath();
    const start = t * (2.6 + ring * 0.7) + ring * 1.3;
    ctx.arc(0, 0, r, start, start + Math.PI * 1.35);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.deepSea;
  ctx.beginPath();
  ctx.arc(0, 0, cell * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCurrent(ctx, game, geo, current) {
  const { cell } = geo;
  const { px: cx, py: cy } = cellCenter(geo, current.x, current.y);
  const t = game.animTime;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.atan2(current.dy, current.dx));
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = Math.max(2, cell * 0.08);
  ctx.lineCap = 'round';
  for (let i = 0; i < 2; i += 1) {
    const off = (((t * 1.6 + i * 0.5) % 1) - 0.5) * cell * 0.55;
    ctx.beginPath();
    ctx.moveTo(off - cell * 0.12, -cell * 0.16);
    ctx.lineTo(off + cell * 0.1, 0);
    ctx.lineTo(off - cell * 0.12, cell * 0.16);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPearl(ctx, game, geo, pearl) {
  const { cell } = geo;
  const { px: cx, py: cy } = cellCenter(geo, pearl.x, pearl.y);
  const bob = Math.sin(game.animTime * 2.4 + pearl.x) * cell * 0.03;
  const glow = ctx.createRadialGradient(cx, cy + bob, 1, cx, cy + bob, cell * 0.5);
  glow.addColorStop(0, 'rgba(255,240,200,0.85)');
  glow.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy + bob, cell * 0.5, 0, Math.PI * 2);
  ctx.fill();
  // Open shell.
  ctx.fillStyle = '#e8a2b8';
  ctx.beginPath();
  ctx.ellipse(cx, cy + cell * 0.16 + bob, cell * 0.26, cell * 0.13, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#f6c6d4';
  ctx.beginPath();
  ctx.ellipse(cx, cy + cell * 0.14 + bob, cell * 0.26, cell * 0.12, 0, Math.PI, 0);
  ctx.fill();
  // The pearl itself.
  ctx.fillStyle = PALETTE.pearl;
  ctx.beginPath();
  ctx.arc(cx, cy + cell * 0.05 + bob, cell * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.arc(cx - cell * 0.04, cy + bob, cell * 0.045, 0, Math.PI * 2);
  ctx.fill();
}

export function drawKeyIcon(ctx, cx, cy, size, angle = -0.6) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = size * 0.16;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-size * 0.28, 0, size * 0.24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.moveTo(-size * 0.05, 0);
  ctx.lineTo(size * 0.48, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(size * 0.3, 0);
  ctx.lineTo(size * 0.3, size * 0.22);
  ctx.moveTo(size * 0.48, 0);
  ctx.lineTo(size * 0.48, size * 0.28);
  ctx.stroke();
  ctx.restore();
}

function drawKey(ctx, game, geo, key) {
  const { cell } = geo;
  const { px: cx, py: cy } = cellCenter(geo, key.x, key.y);
  const bob = Math.sin(game.animTime * 2.8 + key.y) * cell * 0.05;
  const pulse = 0.5 + Math.sin(game.animTime * 3.2) * 0.12;
  ctx.strokeStyle = 'rgba(233,185,73,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy + bob, cell * pulse * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  const glow = ctx.createRadialGradient(cx, cy + bob, 1, cx, cy + bob, cell * 0.55);
  glow.addColorStop(0, 'rgba(255,217,77,0.75)');
  glow.addColorStop(1, 'rgba(255,217,77,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy + bob, cell * 0.55, 0, Math.PI * 2);
  ctx.fill();
  drawKeyIcon(ctx, cx, cy + bob, cell * 0.72);
}

function drawLighthouse(ctx, game, geo) {
  const { cell } = geo;
  const exit = game.canal.exit;
  const center = cellCenter(geo, exit.x, exit.y);
  const cx = center.px;
  // Keep the whole tower on the board even when the exit hugs the top row.
  const cy = Math.max(center.py, geo.originY + cell * 1.52);
  const t = game.animTime;
  const locked = game.keysHeld < game.canal.keys.length;

  // Halo so the way out is unmistakable in any screenshot.
  const halo = ctx.createRadialGradient(cx, cy - cell * 0.4, 2, cx, cy - cell * 0.4, cell * 1.9);
  halo.addColorStop(0, 'rgba(255,233,168,0.85)');
  halo.addColorStop(1, 'rgba(255,233,168,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy - cell * 0.4, cell * 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Turning beam.
  const beamAngle = t * 0.9;
  ctx.save();
  ctx.translate(cx, cy - cell * 1.02);
  ctx.rotate(beamAngle);
  const beam = ctx.createLinearGradient(0, 0, cell * 3.4, 0);
  beam.addColorStop(0, 'rgba(255,240,180,0.55)');
  beam.addColorStop(1, 'rgba(255,240,180,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(cell * 3.4, -cell * 0.42);
  ctx.lineTo(cell * 3.4, cell * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Rocky islet.
  ctx.fillStyle = '#8d9aa5';
  ctx.beginPath();
  ctx.ellipse(cx, cy + cell * 0.34, cell * 0.46, cell * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.sand;
  ctx.beginPath();
  ctx.ellipse(cx, cy + cell * 0.28, cell * 0.4, cell * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Striped tower, taller than one cell so it towers over the maze.
  const towerW = cell * 0.44;
  const towerTop = cy - cell * 0.92;
  const towerBottom = cy + cell * 0.3;
  const stripes = 4;
  for (let i = 0; i < stripes; i += 1) {
    const y0 = towerTop + ((towerBottom - towerTop) / stripes) * i;
    const y1 = towerTop + ((towerBottom - towerTop) / stripes) * (i + 1);
    const w0 = towerW * (0.78 + 0.22 * (i / stripes));
    const w1 = towerW * (0.78 + 0.22 * ((i + 1) / stripes));
    ctx.fillStyle = i % 2 === 0 ? PALETTE.coral : '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx - w0 / 2, y0);
    ctx.lineTo(cx + w0 / 2, y0);
    ctx.lineTo(cx + w1 / 2, y1);
    ctx.lineTo(cx - w1 / 2, y1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(18,48,63,0.35)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(cx - towerW * 0.39, towerTop, towerW * 0.78, towerBottom - towerTop);
  // Door and window.
  ctx.fillStyle = PALETTE.ink;
  rr(ctx, cx - cell * 0.07, towerBottom - cell * 0.24, cell * 0.14, cell * 0.24, cell * 0.06);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(cx - cell * 0.05, cy - cell * 0.42, cell * 0.1, cell * 0.12);

  // Lamp room and roof.
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(cx - cell * 0.24, towerTop - cell * 0.1, cell * 0.48, cell * 0.1);
  ctx.fillStyle = '#ffe45e';
  ctx.fillRect(cx - cell * 0.15, towerTop - cell * 0.3, cell * 0.3, cell * 0.2);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(cx - cell * 0.15, towerTop - cell * 0.3, cell * 0.3, cell * 0.2);
  ctx.fillStyle = PALETTE.coralDark;
  ctx.beginPath();
  ctx.moveTo(cx - cell * 0.26, towerTop - cell * 0.3);
  ctx.lineTo(cx, towerTop - cell * 0.52);
  ctx.lineTo(cx + cell * 0.26, towerTop - cell * 0.3);
  ctx.closePath();
  ctx.fill();
  // Flag.
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx, towerTop - cell * 0.52);
  ctx.lineTo(cx, towerTop - cell * 0.72);
  ctx.stroke();
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  const wave = Math.sin(t * 5) * cell * 0.03;
  ctx.moveTo(cx, towerTop - cell * 0.72);
  ctx.lineTo(cx + cell * 0.3, towerTop - cell * 0.66 + wave);
  ctx.lineTo(cx, towerTop - cell * 0.58);
  ctx.closePath();
  ctx.fill();

  if (locked) {
    // The brass chain across the islet, with its padlock.
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.lineWidth = Math.max(2.2, cell * 0.08);
    ctx.setLineDash([cell * 0.12, cell * 0.07]);
    ctx.beginPath();
    ctx.arc(cx, cy + cell * 0.18, cell * 0.52, Math.PI * 0.08, Math.PI * 0.92);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.brass;
    rr(ctx, cx - cell * 0.13, cy + cell * 0.52, cell * 0.26, cell * 0.24, 3);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy + cell * 0.52, cell * 0.09, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.arc(cx, cy + cell * 0.63, cell * 0.04, 0, Math.PI * 2);
    ctx.fill();
  }

  // Name plate: the way out, labelled in plain words.
  const label = locked ? 'MERCUSUAR · KELUAR' : 'KELUAR — RANTAI TERBUKA!';
  ctx.font = `bold ${Math.max(11, cell * 0.42)}px ${FONT_UI}`;
  const w = ctx.measureText(label).width + 16;
  const lx = Math.min(Math.max(cx - w / 2, geo.originX + 2), geo.originX + geo.boardW - w - 2);
  const ly = Math.max(geo.originY + 2, towerTop - cell * 1.18);
  ctx.fillStyle = locked ? 'rgba(14,58,77,0.92)' : 'rgba(31,107,65,0.94)';
  rr(ctx, lx, ly, w, 22, 11);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 1.6;
  rr(ctx, lx, ly, w, 22, 11);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, lx + w / 2, ly + 11.5);
}

function drawCrab(ctx, game, geo, crab) {
  const { cell } = geo;
  const px = geo.originX + crab.x * cell;
  const py = geo.originY + crab.y * cell;
  const t = game.animTime;
  const scuttle = Math.sin(t * 9 + crab.phase) * cell * 0.03;
  ctx.save();
  ctx.translate(px, py + scuttle * 0.4);
  // Legs.
  ctx.strokeStyle = PALETTE.coralDark;
  ctx.lineWidth = Math.max(1.8, cell * 0.06);
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i += 1) {
      const lift = Math.sin(t * 11 + crab.phase + i * 1.4 + (side > 0 ? Math.PI : 0)) * cell * 0.05;
      ctx.beginPath();
      ctx.moveTo(side * cell * 0.2, cell * (0.02 + i * 0.1));
      ctx.lineTo(side * cell * 0.42, cell * (0.14 + i * 0.12) + lift);
      ctx.stroke();
    }
  }
  // Claws, snapping.
  const snap = 0.5 + Math.sin(t * 4.5 + crab.phase) * 0.5;
  for (const side of [-1, 1]) {
    ctx.fillStyle = PALETTE.coral;
    ctx.beginPath();
    ctx.ellipse(side * cell * 0.36, -cell * 0.24, cell * 0.15, cell * 0.11, side * -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(side * cell * 0.42, -cell * 0.34 - snap * cell * 0.04, cell * 0.1, cell * 0.07, side * -0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shell.
  ctx.fillStyle = PALETTE.coralDark;
  ctx.beginPath();
  ctx.ellipse(0, cell * 0.05, cell * 0.3, cell * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.ellipse(0, 0, cell * 0.3, cell * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(-cell * 0.09, -cell * 0.09, cell * 0.13, cell * 0.07, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Eye stalks.
  for (const side of [-1, 1]) {
    ctx.strokeStyle = PALETTE.coralDark;
    ctx.lineWidth = Math.max(1.6, cell * 0.05);
    ctx.beginPath();
    ctx.moveTo(side * cell * 0.1, -cell * 0.18);
    ctx.lineTo(side * cell * 0.13, -cell * 0.34);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(side * cell * 0.13, -cell * 0.37, cell * 0.075, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.beginPath();
    ctx.arc(side * cell * 0.13, -cell * 0.37, cell * 0.038, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Name plate: every patrol crab is somebody.
  ctx.font = `bold ${Math.max(10, cell * 0.36)}px ${FONT_UI}`;
  const w = ctx.measureText(crab.name).width + 12;
  const lx = Math.min(Math.max(px - w / 2, geo.originX + 2), geo.originX + geo.boardW - w - 2);
  const ly = Math.max(geo.originY + 2, py - cell * 0.95);
  ctx.fillStyle = 'rgba(160,42,32,0.9)';
  rr(ctx, lx, ly, w, 18, 9);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(crab.name, lx + w / 2, ly + 9.5);
}

function drawBoat(ctx, game, geo) {
  const { cell } = geo;
  const boat = game.boat;
  const px = geo.originX + boat.x * cell;
  const py = geo.originY + boat.y * cell;
  const t = game.animTime;
  const bob = Math.sin(t * 2.6) * cell * 0.03;
  const blink = boat.invulnerable > 0 && Math.floor(t * 10) % 2 === 0;

  // Charted course dots.
  if (boat.path.length > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const step of boat.path) {
      const { px: sx, py: sy } = cellCenter(geo, step.x, step.y);
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(2, cell * 0.07), 0, Math.PI * 2);
      ctx.fill();
    }
    if (boat.pathTarget) {
      const { px: tx, py: ty } = cellCenter(geo, boat.pathTarget.x, boat.pathTarget.y);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tx, ty, cell * (0.3 + Math.sin(t * 5) * 0.05), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // A brass ring so the player's boat is unmistakable at a glance.
  ctx.strokeStyle = 'rgba(255,217,77,0.95)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(px, py + bob, cell * (0.52 + Math.sin(t * 3.4) * 0.045), 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.translate(px, py + bob);
  if (blink) ctx.globalAlpha = 0.45;
  // Soft shadow on the water.
  ctx.fillStyle = 'rgba(11,94,115,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, cell * 0.16, cell * 0.42, cell * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(boat.heading);
  // Hull of Sampan Layar: teak brown, coral trim, pointed bow to +x.
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath();
  ctx.moveTo(cell * 0.52, 0);
  ctx.quadraticCurveTo(cell * 0.2, cell * 0.26, -cell * 0.38, cell * 0.2);
  ctx.lineTo(-cell * 0.46, 0);
  ctx.lineTo(-cell * 0.38, -cell * 0.2);
  ctx.quadraticCurveTo(cell * 0.2, -cell * 0.26, cell * 0.52, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c98d54';
  ctx.beginPath();
  ctx.moveTo(cell * 0.44, 0);
  ctx.quadraticCurveTo(cell * 0.16, cell * 0.18, -cell * 0.32, cell * 0.14);
  ctx.lineTo(-cell * 0.38, 0);
  ctx.lineTo(-cell * 0.32, -cell * 0.14);
  ctx.quadraticCurveTo(cell * 0.16, -cell * 0.18, cell * 0.44, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.coral;
  ctx.lineWidth = Math.max(1.6, cell * 0.05);
  ctx.beginPath();
  ctx.moveTo(cell * 0.52, 0);
  ctx.quadraticCurveTo(cell * 0.2, cell * 0.26, -cell * 0.38, cell * 0.2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cell * 0.52, 0);
  ctx.quadraticCurveTo(cell * 0.2, -cell * 0.26, -cell * 0.38, -cell * 0.2);
  ctx.stroke();
  // Cargo: pearls and keys ride visibly in the stern.
  ctx.fillStyle = PALETTE.pearl;
  ctx.beginPath();
  ctx.arc(-cell * 0.3, cell * 0.07, cell * 0.055, 0, Math.PI * 2);
  ctx.arc(-cell * 0.24, -cell * 0.05, cell * 0.05, 0, Math.PI * 2);
  ctx.fill();
  if (game.keysHeld > 0) drawKeyIcon(ctx, -cell * 0.28, 0, cell * 0.3, 0.4);
  // Mast and sail, belly filled by the wind as speed grows.
  const belly = cell * (0.1 + boat.sailTrim * 0.16);
  ctx.strokeStyle = '#6e4a26';
  ctx.lineWidth = Math.max(2, cell * 0.06);
  ctx.beginPath();
  ctx.moveTo(cell * 0.02, cell * 0.3);
  ctx.lineTo(cell * 0.02, -cell * 0.62);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cell * 0.05, -cell * 0.6);
  ctx.quadraticCurveTo(cell * 0.05 + belly, -cell * 0.28, cell * 0.05, cell * 0.04);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(18,48,63,0.25)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.moveTo(cell * 0.05, -cell * 0.6);
  ctx.quadraticCurveTo(cell * 0.05 + belly * 0.92, -cell * 0.46, cell * 0.05, -cell * 0.34);
  ctx.closePath();
  ctx.fill();
  // Helmsman with a straw hat.
  ctx.fillStyle = '#f2c894';
  ctx.beginPath();
  ctx.arc(-cell * 0.14, cell * 0.1, cell * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e9b949';
  ctx.beginPath();
  ctx.ellipse(-cell * 0.14, cell * 0.1, cell * 0.15, cell * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();
  // Pennant.
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.moveTo(cell * 0.02, -cell * 0.62);
  ctx.lineTo(cell * 0.3, -cell * 0.57 + Math.sin(t * 6) * cell * 0.02);
  ctx.lineTo(cell * 0.02, -cell * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** The whole maze board: water, banks, gates, creatures, boat, effects. */
export function drawScene(ctx, game, geo) {
  const { canal } = game;
  // Board frame.
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, geo.originX - 8, geo.originY - 8, geo.boardW + 16, geo.boardH + 16, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  rr(ctx, geo.originX - 8, geo.originY - 8, geo.boardW + 16, geo.boardH + 16, 16);
  ctx.stroke();

  ctx.save();
  rr(ctx, geo.originX, geo.originY, geo.boardW, geo.boardH, 10);
  ctx.clip();
  drawWater(ctx, game, geo);
  for (const current of canal.currents) drawCurrent(ctx, game, geo, current);
  for (let y = 0; y < canal.rows; y += 1) {
    for (let x = 0; x < canal.cols; x += 1) {
      if (canal.grid[y][x] === CELL.WALL) drawWallCell(ctx, game, geo, x, y);
      else if (canal.grid[y][x] === CELL.WATER) drawWaterDecor(ctx, game, geo, x, y);
    }
  }
  const gates = gatesOpenNow(game);
  for (const gate of canal.gates) {
    drawGate(ctx, game, geo, gate, gate.kind === CELL.PASANG ? gates.pasangOpen : gates.karangOpen);
  }
  for (const mouth of canal.whirlpools) drawWhirlpool(ctx, game, geo, mouth);
  for (const pearl of canal.pearls) if (!pearl.taken) drawPearl(ctx, game, geo, pearl);
  for (const key of canal.keys) if (!key.taken) drawKey(ctx, game, geo, key);
  drawLighthouse(ctx, game, geo);
  for (const crab of canal.crabs) drawCrab(ctx, game, geo, crab);
  drawBoat(ctx, game, geo);

  // Splash and sparkle particles.
  for (const p of game.particles) {
    const age = (game.animTime - p.born) / p.life;
    ctx.globalAlpha = Math.max(0, 1 - age);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(geo.originX + p.x * geo.cell, geo.originY + p.y * geo.cell, p.size * geo.cell, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Floating score text.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of game.floaters) {
    const age = game.animTime - f.born;
    ctx.globalAlpha = Math.max(0, 1 - age / 1.6);
    ctx.font = `bold ${Math.max(14, geo.cell * 0.55)}px ${FONT_UI}`;
    const fx = geo.originX + f.x * geo.cell;
    const fy = geo.originY + f.y * geo.cell - age * 34;
    ctx.strokeStyle = 'rgba(18,48,63,0.85)';
    ctx.lineWidth = 4;
    ctx.strokeText(f.text, fx, fy);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, fx, fy);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Toast message over the bottom of the board.
  if (game.toast && game.toast.until > game.animTime && game.screen === 'sailing') {
    ctx.font = `bold 16px ${FONT_UI}`;
    const w = Math.min(geo.boardW - 24, ctx.measureText(game.toast.text).width + 36);
    const tx = geo.originX + (geo.boardW - w) / 2;
    const ty = geo.originY + geo.boardH - 46;
    ctx.fillStyle = 'rgba(14,58,77,0.93)';
    rr(ctx, tx, ty, w, 34, 17);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 1.6;
    rr(ctx, tx, ty, w, 34, 17);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(game.toast.text, tx + w / 2, ty + 17.5, w - 24);
  }
}
