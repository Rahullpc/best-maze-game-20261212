[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/Rahullpc/best-maze-game-20261212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/Rahullpc/best-maze-game-20261212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

# ARUS BALIK — The Tide Maze

A maze game about a clock you can sail on. Five tidal canals of an
archipelago, one small sailboat — **Sampan Layar** — and a lighthouse at the
far end of every canal, chained shut until its brass keys are found. The
water rises and falls on a 33-second tide clock, two kinds of gate take
turns opening, and the route through the maze changes with the hour of the
tide. Your helmsman's chart fills in as you sail; your run is timed,
step-counted and scored from the first oar stroke to the fifth lighthouse.

Everything is drawn and synthesized in code: no image files, no audio files,
no libraries, no network requests. Daylight turquoise channels between cream
sandbanks and mangrove stands — deliberately the opposite of a dark lantern
labyrinth.

## The counted systems

- **5 named canals**, sailed in order, each from a fixed seed so every run
  sails the same archipelago: Kanal Bakau (21×15), Selat Karang (25×17),
  Muara Berbisik (27×19), Laguna Cermin (31×21), Gerbang Badai (33×23).
- **A 33-second tide clock** with 3 named phases — **SURUT** (13 s),
  **NAIK** (7 s, slack water: both gate kinds open), **PASANG** (13 s) —
  shown on a gauge with a countdown to the next phase. The water itself
  deepens and eats the sandbanks as the tide comes in.
- **2 kinds of tidal gate**: Gerbang Pasang (timber sluice, open at SURUT
  and NAIK) and Gerbang Karang (coral arch, open at NAIK and PASANG),
  3+3 in the first canal growing to 7+7 in the last. Gates are shortcuts
  carved through sandbanks, never the only way through — a BFS solver proves
  every canal finishable in every tide phase, keys and lighthouse included.
- **11 named brass keys** (1, then 2, 2, 3, 3 per canal — Kunci Kuningan
  Bakau, Kunci Kuningan Bisik, Kunci Kuningan Samudra…) that unchain each
  lighthouse. Arrive without them and the chain tells you how many are left.
- **40 pearls** in open shells (5+7+8+9+11), worth 100 points each; keys
  250; a canal clear 1000, plus 5 per percent of chart filled and 10 per
  second under par (pars: 75 / 110 / 140 / 180 / 220 seconds).
- **9 named patrol crabs** — Kepiting Laksamana, Nyonya Capit, Kapten Capit,
  Ratu Capit, Laksamana Capit… — each walking a fixed patrol route. A snap
  bounces the boat away and adds a +5 second penalty, with a cooldown so
  one crab cannot ruin a run.
- **Whirlpool pairs** (0, 1, 1, 2, 2 per canal) that swallow the boat and
  spit it out of the matching mouth across the canal, and **deras currents**
  (3 to 11 per canal) that shove the hull whether the helmsman likes it
  or not.
- **The helmsman's chart**: a parchment minimap that fills cell by cell as
  you explore, with a live percent, boat/key/pearl/lighthouse icons that
  appear once charted, and a compass arrow that always points at the
  lighthouse with the distance in cells.
- **A timed, counted run**: whole-run clock, canal clock, step counter,
  pearls x/40, keys held, chart percent and score in the top bar at all
  times; a canal-clear card with time, steps, pearls, chart percent and
  1–3 stars; a victory card with total time, total steps, pearls, final
  score and a helmsman title (Anak Perahu Pemberani up to Juru Mudi Agung
  Arus Balik).
- **Dense, living banks**: mangrove stands, coral heads, starfish, rocks,
  fisher huts on stilts, shells, seaweed, lily pads and channel buoys,
  placed by a per-cell hash so they never flicker; splash and sparkle
  particles, floating score text, a turning lighthouse beam.
- **Synthesized harbour sound** (WebAudio, no files): oar splashes, pearl
  chimes, a brass key's clink, a crab's snap, gate timbers creaking, a
  whirlpool's swallow, clear and victory fanfares, and a slow wash of
  ambient waves underneath.

## How to play

- **WASD / arrow keys** — row Sampan Layar by hand.
- **Click the water** — chart a course; the boat sails the shortest route
  that respects the gates as they stand, and stops with a warning if a gate
  closes ahead of the bow.
- **Shift** — fast oar, draining the stamina bar.
- **P** pause · **M** mute · **R** restart the canal · **Space / Enter**
  start and advance.

Find every brass key in the canal, gather pearls on the way, mind the tide
gauge and the crabs, then sail to the lighthouse. Five canals, five
lighthouses, one chart worth framing.

## Running it

Static files, no build step. Serve the `game/` folder with any static HTTP
server, or use the bundled one:

```
node serve.ts        # then open the printed port in desktop Chrome
```

`main.ts` is the hand-in program: it copies `game/` and `screenshots/` to
the output directory (`MAKEFUN_OUTPUT_DIR` outside the grader) and writes
`dossier.json` with the vendored make.fun library. The four screenshots are
deterministic renders of the game's own `?shot=cover|title|tide|win` scenes
at 1280×720.

## Source layout

- `game/src/config.js` — every named, counted system in one table.
- `game/src/random.js` — seeded RNG; fixed seeds, reproducible canals.
- `game/src/maze.js` — recursive-backtracker generation, loops, gates,
  placement, BFS pathfinding and the solvability proof.
- `game/src/world.js` — simulation: tide clock, boat, crabs, pickups,
  whirlpools, currents, scoring, chart reveal.
- `game/src/render.js` — the archipelago, drawn in canvas shapes.
- `game/src/hud.js` — top bar, chart, tide gauge, title/clear/victory cards.
- `game/src/audio.js` — synthesized sound. `game/src/input.js` — keyboard
  and mouse. `game/src/shots.js` — screenshot scenes. `game/src/main.js` —
  boot and the frame loop.

MIT licensed; see `LICENSE`.
