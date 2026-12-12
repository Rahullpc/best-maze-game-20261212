// The counted run, made visible: top bar (clocks, steps, pearls, keys, chart
// percent, score), the helmsman's chart filling in as you sail, the tide
// gauge with its three named phases, and the title / clear / victory cards.

import {
  BOAT, CANALS, LAYOUT, PALETTE, SCORE, STAGE_H, STAGE_W, SUBTITLE, TIDE_PHASES, TITLE,
  TOTAL_CRABS, TOTAL_KEYS, TOTAL_PEARLS, formatClock,
} from './config.js';
import { CELL, cellKey } from './maze.js';
import { FONT_TITLE, FONT_UI, drawKeyIcon, rr } from './render.js';
import {
  gatesOpenNow, helmTitle, mapPercent, nextTidePhase, pearlsInCanal,
  tidePhase, tidePhaseRemaining,
} from './world.js';

export const START_BUTTON = { x: 154, y: 540, w: 300, h: 56 };
export const NEXT_BUTTON = { x: 300, y: 520, w: 340, h: 54 };
export const AGAIN_BUTTON = { x: 300, y: 548, w: 340, h: 54 };

function statPill(ctx, x, y, w, label, value, accent = '#ffffff') {
  ctx.fillStyle = 'rgba(255,255,255,0.09)';
  rr(ctx, x, y, w, 44, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1;
  rr(ctx, x, y, w, 44, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#9fd8e8';
  ctx.font = `bold 10px ${FONT_UI}`;
  ctx.fillText(label, x + w / 2, y + 11);
  ctx.fillStyle = accent;
  ctx.font = `bold 19px ${FONT_UI}`;
  ctx.fillText(value, x + w / 2, y + 30);
}

export function drawTopBar(ctx, game) {
  const bar = LAYOUT.topBar;
  const grad = ctx.createLinearGradient(0, 0, 0, bar.h);
  grad.addColorStop(0, '#0e4a63');
  grad.addColorStop(1, '#0a3549');
  ctx.fillStyle = grad;
  ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(0, bar.h - 3, bar.w, 3);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 24px ${FONT_TITLE}`;
  ctx.fillText(TITLE, 16, 20);
  ctx.fillStyle = '#ffd94d';
  ctx.font = `bold 13px ${FONT_UI}`;
  const def = game.canal.def;
  ctx.fillText(`Kanal ${game.canalIndex + 1}/5 · ${def.name}`, 16, 45);

  const pills = [
    ['WAKTU RUN', formatClock(game.runTime), 118],
    ['WAKTU KANAL', formatClock(game.canalTime), 118],
    ['LANGKAH', String(game.steps), 86],
    ['MUTIARA', `${game.pearlsTotal}/${TOTAL_PEARLS}`, 96],
    ['PETA TERISI', `${mapPercent(game)}%`, 100],
    ['SKOR', game.score.toLocaleString('id-ID'), 104],
  ];
  let x = 308;
  for (const [label, value, w] of pills) {
    statPill(ctx, x, 9, w, label, value, label === 'SKOR' ? '#ffd94d' : '#ffffff');
    x += w + 8;
  }
  // Keys held, drawn as brass keys with the canal's quota.
  ctx.fillStyle = 'rgba(255,255,255,0.09)';
  rr(ctx, x, 9, 128, 44, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  rr(ctx, x, 9, 128, 44, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fd8e8';
  ctx.font = `bold 10px ${FONT_UI}`;
  ctx.fillText('KUNCI KUNINGAN', x + 64, 20);
  for (let i = 0; i < game.canal.keys.length; i += 1) {
    ctx.globalAlpha = i < game.keysHeld ? 1 : 0.25;
    drawKeyIcon(ctx, x + 34 + i * 30, 39, 24);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 15px ${FONT_UI}`;
  ctx.textAlign = 'left';
  ctx.fillText(`${game.keysHeld}/${game.canal.keys.length}`, x + 34 + game.canal.keys.length * 30 - 8, 40);
}

function sectionTitle(ctx, x, y, text, rightText = '') {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd94d';
  ctx.font = `bold 14px ${FONT_UI}`;
  ctx.fillText(text, x, y);
  if (rightText) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(rightText, x + LAYOUT.side.w - 32, y);
  }
}

function drawMinimap(ctx, game, x, y, w, h) {
  const { canal } = game;
  const cell = Math.min(w / canal.cols, h / canal.rows);
  const mapW = cell * canal.cols;
  const mapH = cell * canal.rows;
  const ox = x + (w - mapW) / 2;
  const oy = y + (h - mapH) / 2;
  // Parchment chart.
  ctx.fillStyle = PALETTE.parchment;
  rr(ctx, x - 4, y - 4, w + 8, h + 8, 10);
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2;
  rr(ctx, x - 4, y - 4, w + 8, h + 8, 10);
  ctx.stroke();

  const gates = gatesOpenNow(game);
  for (let cy = 0; cy < canal.rows; cy += 1) {
    for (let cx = 0; cx < canal.cols; cx += 1) {
      const px = ox + cx * cell;
      const py = oy + cy * cell;
      if (!game.explored.has(cellKey(cx, cy))) {
        // Unexplored: blank parchment with a faint survey grid.
        ctx.fillStyle = (cx + cy) % 2 === 0 ? '#e9d9b8' : '#e2d0aa';
        ctx.fillRect(px, py, cell, cell);
        continue;
      }
      const kind = canal.grid[cy][cx];
      if (kind === CELL.WALL) ctx.fillStyle = '#7fae6e';
      else if (kind === CELL.PASANG) ctx.fillStyle = gates.pasangOpen ? '#57c7d4' : '#8a5a33';
      else if (kind === CELL.KARANG) ctx.fillStyle = gates.karangOpen ? '#57c7d4' : '#ff8a7a';
      else ctx.fillStyle = '#2fa8c4';
      ctx.fillRect(px, py, Math.ceil(cell), Math.ceil(cell));
    }
  }
  // Icons appear once their cell has been charted.
  for (const key of canal.keys) {
    if (key.taken || !game.explored.has(cellKey(key.x, key.y))) continue;
    ctx.fillStyle = PALETTE.brass;
    ctx.strokeStyle = PALETTE.brassDark;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(ox + (key.x + 0.5) * cell, oy + (key.y + 0.5) * cell, Math.max(3.4, cell * 0.34), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  for (const pearl of canal.pearls) {
    if (pearl.taken || !game.explored.has(cellKey(pearl.x, pearl.y))) continue;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ox + (pearl.x + 0.5) * cell, oy + (pearl.y + 0.5) * cell, Math.max(2, cell * 0.18), 0, Math.PI * 2);
    ctx.fill();
  }
  if (game.explored.has(cellKey(canal.exit.x, canal.exit.y))) {
    const ex = ox + (canal.exit.x + 0.5) * cell;
    const ey = oy + (canal.exit.y + 0.5) * cell;
    ctx.fillStyle = PALETTE.coral;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(ex, ey, Math.max(4.5, cell * 0.44), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.max(8, cell * 0.6)}px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('M', ex, ey + 0.5);
  }
  // The boat, always charted.
  const bx = ox + game.boat.x * cell;
  const by = oy + game.boat.y * cell;
  ctx.strokeStyle = 'rgba(18,48,63,0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(bx, by, Math.max(6, cell * 0.62), 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(game.boat.heading);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cell * 0.5, 0);
  ctx.lineTo(-cell * 0.36, cell * 0.3);
  ctx.lineTo(-cell * 0.36, -cell * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  return mapH;
}

function drawTideGauge(ctx, game, x, y, w) {
  const phase = tidePhase(game);
  const remaining = tidePhaseRemaining(game);
  const gates = gatesOpenNow(game);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 21px ${FONT_UI}`;
  ctx.fillText(phase.name, x, y + 12);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9fd8e8';
  ctx.font = `bold 13px ${FONT_UI}`;
  ctx.fillText(`→ ${nextTidePhase(game).name} dalam ${remaining.toFixed(1)} dtk`, x + w, y + 12);

  // Three named segments; the fill sweeps through the current phase.
  const total = TIDE_PHASES.reduce((s, p) => s + p.seconds, 0);
  let sx = x;
  const segY = y + 28;
  TIDE_PHASES.forEach((p, i) => {
    const segW = (p.seconds / total) * w;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    rr(ctx, sx + 1, segY, segW - 2, 16, 6);
    ctx.fill();
    let fill = 0;
    if (i < game.tide.phaseIndex) fill = 1;
    else if (i === game.tide.phaseIndex) fill = game.tide.phaseTime / p.seconds;
    if (fill > 0) {
      ctx.fillStyle = p.id === 'pasang' ? '#2fa8c4' : p.id === 'naik' ? '#57c7a0' : '#e9b949';
      rr(ctx, sx + 1, segY, Math.max(8, (segW - 2) * fill), 16, 6);
      ctx.fill();
    }
    ctx.fillStyle = i === game.tide.phaseIndex ? '#ffffff' : '#9fd8e8';
    ctx.font = `bold 10px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.fillText(p.name, sx + segW / 2, segY + 26);
    sx += segW;
  });

  const pasangCount = game.canal.gates.filter((g) => g.kind === CELL.PASANG).length;
  const karangCount = game.canal.gates.filter((g) => g.kind === CELL.KARANG).length;
  const rows = [
    [`Gerbang Pasang ×${pasangCount}`, gates.pasangOpen],
    [`Gerbang Karang ×${karangCount}`, gates.karangOpen],
  ];
  rows.forEach(([label, open], i) => {
    const ry = segY + 48 + i * 22;
    ctx.fillStyle = open ? '#57c7a0' : '#ff8a7a';
    ctx.beginPath();
    ctx.arc(x + 7, ry, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 14px ${FONT_UI}`;
    ctx.fillText(label, x + 22, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = open ? '#57c7a0' : '#ff8a7a';
    ctx.fillText(open ? 'TERBUKA' : 'TERTUTUP', x + w, ry);
  });
  return 112;
}

export function drawSidePanel(ctx, game) {
  const side = LAYOUT.side;
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, side.x, side.y, side.w, side.h, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  rr(ctx, side.x, side.y, side.w, side.h, 16);
  ctx.stroke();

  const x = side.x + 16;
  const w = side.w - 32;
  let y = side.y + 20;

  sectionTitle(ctx, x, y, 'PETA JURU MUDI', `${mapPercent(game)}% terisi`);
  y += 14;
  drawMinimap(ctx, game, x, y, w, 194);
  y += 194 + 15;

  // Compass to the lighthouse: the way out is always pointed at.
  const dx = game.canal.exit.x + 0.5 - game.boat.x;
  const dy = game.canal.exit.y + 0.5 - game.boat.y;
  const distCells = Math.round(Math.hypot(dx, dy));
  ctx.save();
  ctx.translate(x + 12, y + 2);
  ctx.rotate(Math.atan2(dy, dx));
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.moveTo(13, 0);
  ctx.lineTo(-8, 7);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-8, -7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 14px ${FONT_UI}`;
  const locked = game.keysHeld < game.canal.keys.length;
  ctx.fillText(
    locked
      ? `Mercusuar ${distCells} sel — rantai butuh ${game.canal.keys.length - game.keysHeld} kunci lagi`
      : `Mercusuar ${distCells} sel — rantai terbuka, berlayar!`,
    x + 34, y + 2,
  );
  y += 24;

  // Objective: this canal's named keys, ticked as they are found.
  ctx.font = `13px ${FONT_UI}`;
  for (const key of game.canal.keys) {
    ctx.fillStyle = key.taken ? '#57c7a0' : '#ffd94d';
    ctx.fillText(key.taken ? '✓' : '○', x + 2, y);
    ctx.fillStyle = key.taken ? '#9fd8e8' : '#ffffff';
    ctx.fillText(key.name, x + 22, y);
    y += 18;
  }
  y += 5;

  sectionTitle(ctx, x, y, 'PASANG SURUT', 'siklus 33 dtk');
  y += 14;
  y += drawTideGauge(ctx, game, x, y, w);
  y += 8;

  // Fast-oar stamina.
  sectionTitle(ctx, x, y, 'DAYUNG CEPAT (Shift)', `${Math.round(game.boat.stamina)}%`);
  y += 14;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  rr(ctx, x, y, w, 12, 6);
  ctx.fill();
  ctx.fillStyle = game.boat.stamina > 25 ? '#57c7a0' : '#ff8a7a';
  if (game.boat.stamina > 1) {
    rr(ctx, x, y, Math.max(10, (w * game.boat.stamina) / BOAT.staminaMax), 12, 6);
    ctx.fill();
  }
  y += 28;

  sectionTitle(ctx, x, y, 'PENANDA KANAL');
  y += 16;
  ctx.font = `13px ${FONT_UI}`;
  const legend = [
    ['#fff7ec', `Mutiara +${SCORE.pearl} · ${pearlsInCanal(game)}/${game.canal.def.pearls} di kanal ini`],
    ['#ff6b5e', `Kepiting patroli: jepitan +${SCORE.crabPenaltySeconds} dtk`],
    ['#bff3f2', 'Pusaran: teleport ke mulut pasangannya'],
    ['#ffffff', 'Arus deras (»»): mendorong perahu'],
  ];
  for (const [color, text] of legend) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + 7, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#eaf6fa';
    ctx.textAlign = 'left';
    ctx.fillText(text, x + 22, y);
    y += 19;
  }
  y += 3;
  ctx.fillStyle = '#9fd8e8';
  ctx.font = `12px ${FONT_UI}`;
  ctx.fillText('WASD/panah: dayung · Klik air: berlayar ke sana', x, y);
  y += 17;
  ctx.fillText('P jeda · M bisu · R ulang kanal', x, y);
}

function drawButton(ctx, rect, label, sublabel) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  rr(ctx, rect.x, rect.y + 4, rect.w, rect.h, 14);
  ctx.fill();
  const grad = ctx.createLinearGradient(0, rect.y, 0, rect.y + rect.h);
  grad.addColorStop(0, '#ff7d6e');
  grad.addColorStop(1, PALETTE.coralDark);
  ctx.fillStyle = grad;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 2;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 21px ${FONT_UI}`;
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 - (sublabel ? 9 : 0));
  if (sublabel) {
    ctx.font = `13px ${FONT_UI}`;
    ctx.fillStyle = '#ffe9e4';
    ctx.fillText(sublabel, rect.x + rect.w / 2, rect.y + rect.h / 2 + 15);
  }
}

function drawTitleCard(ctx, game) {
  // A parchment card over the left of the maze; the canal, the boat and the
  // lighthouse stay visible behind and beside it.
  ctx.fillStyle = 'rgba(10,53,73,0.38)';
  ctx.fillRect(LAYOUT.maze.x - 8, LAYOUT.maze.y - 8, LAYOUT.maze.w + 16, LAYOUT.maze.h + 16);
  const card = { x: 44, y: 104, w: 520, h: 520 };
  ctx.fillStyle = 'rgba(247,234,208,0.96)';
  rr(ctx, card.x, card.y, card.w, card.h, 20);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 3;
  rr(ctx, card.x, card.y, card.w, card.h, 20);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(184,134,11,0.4)';
  ctx.lineWidth = 1.4;
  rr(ctx, card.x + 10, card.y + 10, card.w - 20, card.h - 20, 14);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.deepSea;
  ctx.font = `bold 58px ${FONT_TITLE}`;
  ctx.fillText(TITLE, card.x + card.w / 2, card.y + 58);
  ctx.fillStyle = PALETTE.coralDark;
  ctx.font = `italic bold 24px ${FONT_TITLE}`;
  ctx.fillText(`— ${SUBTITLE} —`, card.x + card.w / 2, card.y + 102);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `16px ${FONT_UI}`;
  ctx.fillText('Labirin kanal pasang-surut kepulauan: air naik, air turun,', card.x + card.w / 2, card.y + 140);
  ctx.fillText('gerbang membuka dan menutup mengikuti jam pasang.', card.x + card.w / 2, card.y + 162);

  const facts = [
    `5 kanal bernama: Kanal Bakau → Gerbang Badai`,
    `${TOTAL_KEYS} kunci kuningan membuka rantai 5 mercusuar`,
    `${TOTAL_PEARLS} mutiara · ${TOTAL_CRABS} kepiting patroli bernama`,
    `Siklus pasang 33 detik: SURUT → NAIK → PASANG`,
    `Peta juru mudi terisi sambil berlayar — kejar 100%`,
  ];
  ctx.textAlign = 'left';
  facts.forEach((fact, i) => {
    const fy = card.y + 202 + i * 30;
    ctx.fillStyle = PALETTE.coral;
    ctx.beginPath();
    ctx.arc(card.x + 52, fy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `bold 15px ${FONT_UI}`;
    ctx.fillText(fact, card.x + 70, fy);
  });

  ctx.fillStyle = '#4a6b7a';
  ctx.font = `14px ${FONT_UI}`;
  ctx.textAlign = 'center';
  ctx.fillText('WASD / panah: dayung · Klik air: berlayar ke sana · Shift: dayung cepat', card.x + card.w / 2, card.y + 372);
  ctx.fillText('P jeda · M bisu · R ulang kanal', card.x + card.w / 2, card.y + 394);

  drawButton(ctx, START_BUTTON, 'MULAI BERLAYAR', 'atau tekan SPASI');
}

function starRow(ctx, cx, cy, stars, size = 30) {
  for (let i = 0; i < 3; i += 1) {
    const sx = cx + (i - 1) * (size * 1.7);
    ctx.save();
    ctx.translate(sx, cy);
    ctx.fillStyle = i < stars ? PALETTE.brass : 'rgba(255,255,255,0.22)';
    ctx.strokeStyle = i < stars ? PALETTE.brassDark : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let p = 0; p < 10; p += 1) {
      const angle = (p / 10) * Math.PI * 2 - Math.PI / 2;
      const r = p % 2 === 0 ? size : size * 0.45;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function statGrid(ctx, cx, y, rows) {
  ctx.textBaseline = 'middle';
  rows.forEach(([label, value], i) => {
    const ry = y + i * 34;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#9fd8e8';
    ctx.font = `bold 15px ${FONT_UI}`;
    ctx.fillText(label, cx - 16, ry);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 19px ${FONT_UI}`;
    ctx.fillText(value, cx + 16, ry);
  });
}

function drawClearCard(ctx, game) {
  const clear = game.lastClear;
  if (!clear) return;
  ctx.fillStyle = 'rgba(10,53,73,0.45)';
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  const card = { x: 170, y: 108, w: 600, h: 500 };
  ctx.fillStyle = 'rgba(14,58,77,0.97)';
  rr(ctx, card.x, card.y, card.w, card.h, 20);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  rr(ctx, card.x, card.y, card.w, card.h, 20);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd94d';
  ctx.font = `bold 15px ${FONT_UI}`;
  ctx.fillText(`KANAL ${clear.canalNumber}/5 SELESAI`, 470, card.y + 36);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 40px ${FONT_TITLE}`;
  ctx.fillText(clear.canalName, 470, card.y + 76);
  starRow(ctx, 470, card.y + 130, clear.stars);
  statGrid(ctx, 470, card.y + 196, [
    ['Waktu kanal', formatClock(clear.time)],
    ['Langkah', String(clear.steps)],
    ['Mutiara', `${clear.pearls}/${clear.pearlsTotal}`],
    ['Peta terisi', `${clear.mapPercent}%  (bonus +${clear.mapBonus})`],
    ['Bonus kecepatan', `+${clear.parBonus}`],
    ['Skor sementara', clear.score.toLocaleString('id-ID')],
  ]);
  const next = CANALS[game.canalIndex + 1];
  drawButton(ctx, NEXT_BUTTON, `LANJUT: ${next ? next.name.toUpperCase() : ''}`, 'atau tekan SPASI');
}

function drawVictoryCard(ctx, game) {
  ctx.fillStyle = 'rgba(10,53,73,0.42)';
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  const card = { x: 150, y: 84, w: 640, h: 540 };
  ctx.fillStyle = 'rgba(14,58,77,0.97)';
  rr(ctx, card.x, card.y, card.w, card.h, 20);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  rr(ctx, card.x, card.y, card.w, card.h, 20);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd94d';
  ctx.font = `bold 16px ${FONT_UI}`;
  ctx.fillText('LIMA KANAL DILAYARI · LIMA MERCUSUAR MENYALA', 470, card.y + 38);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 46px ${FONT_TITLE}`;
  ctx.fillText('Arus Balik Ditaklukkan!', 470, card.y + 84);
  ctx.fillStyle = '#ffd94d';
  ctx.font = `italic bold 24px ${FONT_TITLE}`;
  ctx.fillText(`Gelar: ${helmTitle(game.score)}`, 470, card.y + 128);
  starRow(ctx, 470, card.y + 176, game.lastClear ? game.lastClear.stars : 3);
  statGrid(ctx, 470, card.y + 236, [
    ['Total waktu run', formatClock(game.runTime)],
    ['Total langkah', String(game.steps)],
    ['Mutiara terkumpul', `${game.pearlsTotal}/${TOTAL_PEARLS}`],
    ['Peta kanal terakhir', `${mapPercent(game)}%`],
    ['SKOR AKHIR', game.score.toLocaleString('id-ID')],
  ]);
  drawButton(ctx, AGAIN_BUTTON, 'BERLAYAR LAGI', 'atau tekan R');
}

export function drawOverlays(ctx, game) {
  if (game.screen === 'title') drawTitleCard(ctx, game);
  else if (game.screen === 'canal-clear') drawClearCard(ctx, game);
  else if (game.screen === 'victory') drawVictoryCard(ctx, game);
  if (game.paused && game.screen === 'sailing') {
    ctx.fillStyle = 'rgba(10,53,73,0.5)';
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    ctx.fillStyle = 'rgba(14,58,77,0.97)';
    rr(ctx, 470 - 190, STAGE_H / 2 - 62, 380, 124, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 2.4;
    rr(ctx, 470 - 190, STAGE_H / 2 - 62, 380, 124, 18);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 34px ${FONT_TITLE}`;
    ctx.fillText('JEDA', 470, STAGE_H / 2 - 18);
    ctx.fillStyle = '#9fd8e8';
    ctx.font = `15px ${FONT_UI}`;
    ctx.fillText('Air menunggu. Tekan P untuk lanjut berlayar.', 470, STAGE_H / 2 + 22);
  }
  if (game.muted) {
    ctx.fillStyle = 'rgba(14,58,77,0.9)';
    rr(ctx, STAGE_W - 118, STAGE_H - 40, 104, 28, 14);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 13px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BISU (M)', STAGE_W - 66, STAGE_H - 25);
  }
}
