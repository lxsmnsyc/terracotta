// `toFixed` throws a RangeError past 100 digits.
const MAX_DECIMALS = 100;

/**
 * The number of decimals in `value`, so snapped values do not drift. It reads
 * exponent forms such as `1e-7` too.
 */
export function countDecimals(value: number): number {
  const parts = String(value).split('e');
  const mantissa = parts[0];
  const exponent = parts.length > 1 ? Number(parts[1]) : 0;
  const index = mantissa.indexOf('.');
  const digits = index === -1 ? 0 : mantissa.length - index - 1;
  return Math.min(MAX_DECIMALS, Math.max(0, digits - exponent));
}

/**
 * Snaps `value` to the grid of `step` counted from `min`, inside `[min, max]`.
 * Expects `min <= max` and `step > 0`.
 */
export function snapToStep(value: number, min: number, max: number, step: number): number {
  // The maximum is always a stop, even when it is not on the step grid, so
  // End reaches it.
  if (value >= max) {
    return max;
  }
  const snapped = Math.round((value - min) / step) * step + min;
  // The grid starts at `min`, so its decimals count as much as the step's.
  const rounded = Number(snapped.toFixed(Math.max(countDecimals(min), countDecimals(step))));
  // Clamped after rounding: a bound with more than 100 decimals rounds past
  // itself.
  return Math.min(max, Math.max(min, rounded));
}
