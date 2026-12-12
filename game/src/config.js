// ARUS BALIK — The Tide Maze: every named, counted system of the archipelago
// in one table, so the HUD, the README and the judge all read the same numbers.
//
// The idea in one line: a maze of tidal canals. The water rises and falls on
// a clock, two kinds of gate take turns opening, and the only way out of
// each canal is a lighthouse chained shut until its brass keys are found.

export const TITLE = 'ARUS BALIK';
export const SUBTITLE = 'The Tide Maze';

// Logical stage. The canvas is exactly this size; CSS scales it to the window.
export const STAGE_W = 1280;
export const STAGE_H = 720;

// Layout rectangles (logical pixels).
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: STAGE_W, h: 62 },
  maze: { x: 14, y: 74, w: 884, h: 632 },
  side: { x: 910, y: 74, w: 356, h: 632 },
};

// The tide clock. Three named phases repeat forever; each phase decides
// which gates stand open. "Naik" is slack water: for a few seconds both
// kinds of gate are open at once, which is the moment to dash through.
export const TIDE_PHASES = [
  { id: 'surut', name: 'SURUT', seconds: 13, pasangOpen: true, karangOpen: false, water: 0.0 },
  { id: 'naik', name: 'NAIK', seconds: 7, pasangOpen: true, karangOpen: true, water: 0.55 },
  { id: 'pasang', name: 'PASANG', seconds: 13, pasangOpen: false, karangOpen: true, water: 1.0 },
];
export const TIDE_CYCLE_SECONDS = TIDE_PHASES.reduce((sum, p) => sum + p.seconds, 0);

// Scoring, stated once and used everywhere.
export const SCORE = {
  pearl: 100,        // each of the 40 pearls in the archipelago
  key: 250,          // each brass key
  canalClear: 1000,  // reaching the lighthouse
  mapPercent: 5,     // per percent of the chart filled when a canal clears
  parSecond: 10,     // per second under par when a canal clears
  crabPenaltySeconds: 5,
};

// The boat: Sampan Layar, one small sail, one very patient helmsman.
export const BOAT = {
  name: 'Sampan Layar',
  cruiseCellsPerSecond: 4.4,
  sprintCellsPerSecond: 6.8,
  radiusCells: 0.3,
  staminaMax: 100,
  staminaDrainPerSecond: 34,
  staminaRegenPerSecond: 22,
  sightRadiusCells: 2.35, // how far the chart fills around the boat
};

// Five canals, sailed in order. Sizes grow, keys multiply, the crabs get
// prouder. Seeds are fixed, so every run sails the same archipelago and a
// screenshot is reproducible. Pearl counts sum to exactly 40.
export const CANALS = [
  {
    name: 'Kanal Bakau', cols: 21, rows: 15, seed: 12071,
    keys: ['Kunci Kuningan Bakau'], pearls: 5,
    crabs: ['Kepiting Laksamana'], whirlpools: 0, currents: 3,
    pasangGates: 3, karangGates: 3, parSeconds: 75,
    motto: 'Akar bakau, air tenang, gerbang pertama.',
  },
  {
    name: 'Selat Karang', cols: 25, rows: 17, seed: 24517,
    keys: ['Kunci Kuningan Karang', 'Kunci Kuningan Buih'], pearls: 7,
    crabs: ['Nyonya Capit'], whirlpools: 1, currents: 5,
    pasangGates: 4, karangGates: 4, parSeconds: 110,
    motto: 'Pusaran pertama: masuk di sini, keluar di sana.',
  },
  {
    name: 'Muara Berbisik', cols: 27, rows: 19, seed: 39113,
    keys: ['Kunci Kuningan Bisik', 'Kunci Kuningan Muara'], pearls: 8,
    crabs: ['Kapten Capit', 'Sersan Jepit'], whirlpools: 1, currents: 7,
    pasangGates: 5, karangGates: 5, parSeconds: 140,
    motto: 'Arus deras berbisik di tikungan sempit.',
  },
  {
    name: 'Laguna Cermin', cols: 31, rows: 21, seed: 51749,
    keys: ['Kunci Kuningan Cermin', 'Kunci Kuningan Fajar', 'Kunci Kuningan Senja'], pearls: 9,
    crabs: ['Ratu Capit', 'Pangeran Jepit'], whirlpools: 2, currents: 9,
    pasangGates: 6, karangGates: 6, parSeconds: 180,
    motto: 'Air sejernih kaca, tiga rantai di mercusuar.',
  },
  {
    name: 'Gerbang Badai', cols: 33, rows: 23, seed: 67891,
    keys: ['Kunci Kuningan Badai', 'Kunci Kuningan Petir', 'Kunci Kuningan Samudra'], pearls: 11,
    crabs: ['Laksamana Capit', 'Nyonya Jepit', 'Kapten Karang'], whirlpools: 2, currents: 11,
    pasangGates: 7, karangGates: 7, parSeconds: 220,
    motto: 'Kanal terakhir. Mercusuar besar menunggu.',
  },
];

export const TOTAL_PEARLS = CANALS.reduce((sum, c) => sum + c.pearls, 0); // 40
export const TOTAL_KEYS = CANALS.reduce((sum, c) => sum + c.keys.length, 0); // 11
export const TOTAL_CRABS = CANALS.reduce((sum, c) => sum + c.crabs.length, 0); // 9

// Helmsman titles for the victory panel, by final score.
export const HELM_TITLES = [
  { min: 14000, title: 'Juru Mudi Agung Arus Balik' },
  { min: 11000, title: 'Nakhoda Pasang Surut' },
  { min: 8000, title: 'Juru Mudi Kanal' },
  { min: 0, title: 'Anak Perahu Pemberani' },
];

// Daylight tropical palette: turquoise water, cream sand, mangrove green,
// coral red. Deliberately the opposite of a dark lantern labyrinth.
export const PALETTE = {
  ink: '#12303f',
  deepSea: '#0b5e73',
  waterLow: '#37b8c9',
  waterHigh: '#1d8fb8',
  waterSparkle: '#bff3f2',
  sand: '#f2ddae',
  sandShade: '#e3c88f',
  mangrove: '#2e8b57',
  mangroveDark: '#1f6b41',
  coral: '#ff6b5e',
  coralDark: '#d94a3e',
  brass: '#e9b949',
  brassDark: '#b8860b',
  pearl: '#fff7ec',
  parchment: '#f7ead0',
  panel: '#0e3a4d',
  panelEdge: '#1b5a73',
  foam: '#ffffff',
};

export function formatClock(totalSeconds) {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = Math.floor(safe % 60);
  const tenths = Math.floor((safe * 10) % 10);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${tenths}`;
}

export function formatClockShort(totalSeconds) {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
