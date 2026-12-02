// A small seeded random source (mulberry32) so a fixed seed always deals the
// same waves. The live game seeds it from the clock; screenshot and test
// runs pass a fixed seed and get the same frames every time.

/** A seed from the clock, kept inside mulberry32's 32-bit range. */
export function seedFromClock() {
  return Date.now() % 2147483647;
}

export function createRandom(seed) {
  let state = seed >>> 0;
  if (state === 0) state = 0x9e3779b9;
  return {
    /** A float in [0, 1). */
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    /** A float in [min, max). */
    range(min, max) {
      return min + this.next() * (max - min);
    },
    /** An integer in [min, max]. */
    int(min, max) {
      return Math.floor(this.range(min, max + 1));
    },
    /** One element of an array, uniformly. */
    pick(items) {
      return items[Math.floor(this.next() * items.length)];
    },
    /** True with probability p. */
    chance(p) {
      return this.next() < p;
    },
  };
}
