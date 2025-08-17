/**
 * A simple pseudorandom number generator using the Mulberry32 algorithm.
 * This ensures that the simulation can be deterministic if given the same seed.
 */
export class PRNG {
  private seed: number;

  constructor(seedStr: string) {
    this.seed = this.hashString(seedStr);
  }

  private hashString(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0; // Convert to 32bit integer
    }
    return hash;
  }

  /**
   * Returns a pseudorandom float between 0 (inclusive) and 1 (exclusive).
   */
  nextFloat(): number {
    let t = (this.seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /**
   * Returns a pseudorandom float from a standard normal distribution (Box-Muller transform).
   */
  nextGaussian(): number {
    let u = 0, v = 0;
    while (u === 0) u = this.nextFloat(); //Converting [0,1) to (0,1)
    while (v === 0) v = this.nextFloat();
    return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  }

  /**
   * Returns a random integer between min (inclusive) and max (exclusive).
   */
  nextInt(min: number, max: number): number {
    return Math.floor(this.nextFloat() * (max - min) + min);
  }
}
