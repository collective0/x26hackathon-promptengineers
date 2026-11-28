/** Small wording helpers shared by the planner components. */

export const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
export const upperFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const roundTo = (n: number, step: number) => Math.round(n / step) * step;

/** "1 week", "1.5 weeks", "12 weeks" */
export const weeks = (n: number) => `${n} ${n === 1 ? "week" : "weeks"}`;

/**
 * Keyboard focus keeps the pill shape. The global focus style sets its own
 * corner radius, so pills and round buttons restore theirs explicitly.
 */
export const CHIP = "chip focus-visible:rounded-full!";
