// The arithmetic behind the two scenes, apart from three.js so it can be tested.
export const ROWS = 10, BALLS = 200;

/** `times` draws of a digit 0–9, each with probability 1/10. */
export const drawDigits = (times, rnd = Math.random) => Array.from({ length: times }, () => Math.floor(rnd() * 10));

/** Largest distance between an observed frequency and 0.1. */
export const worstGap = (counts) => { const n = counts.reduce((a, x) => a + x, 0); return n ? Math.max(...counts.map((c) => Math.abs(c / n - 0.1))) : 0; };

/** P(X = k) for X ~ B(ROWS, p). */
export function binomial(k, p, n = ROWS) {
  let c = 1; for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1);
  return c * p ** k * (1 - p) ** (n - k);
}

/** One path per ball: at[row] = right turns so far; slot = how many balls already lie in its bin. */
export function piles(p, rnd = Math.random) {
  const height = new Array(ROWS + 1).fill(0);
  return Array.from({ length: BALLS }, () => {
    const at = [0]; for (let row = 0; row < ROWS; row++) at.push(at[row] + (rnd() < p ? 1 : 0));
    return { at, slot: height[at[ROWS]]++ };
  });
}
