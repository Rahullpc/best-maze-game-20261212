// Deterministic randomness. Every canal is generated from a fixed seed, so
// the archipelago is identical on every run, every screenshot is
// reproducible, and the solver can prove each canal solvable offline.

/** mulberry32: a tiny, fast, seedable generator with a full 2^32 period. */
export function makeRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [0, bound). */
export function rngInt(rng, bound) {
  return Math.floor(rng() * bound);
}

/** A shuffled copy; the input is left alone. */
export function shuffled(rng, items) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = rngInt(rng, i + 1);
    const held = copy[i];
    copy[i] = copy[j];
    copy[j] = held;
  }
  return copy;
}

/** Pick one item, or undefined for an empty list. */
export function pick(rng, items) {
  if (items.length === 0) return undefined;
  return items[rngInt(rng, items.length)];
}

/** Stable 2D hash in [0,1): decoration placement that never flickers. */
export function cellHash(x, y, salt) {
  let h = (x * 374761393 + y * 668265263 + salt * 2246822519) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
