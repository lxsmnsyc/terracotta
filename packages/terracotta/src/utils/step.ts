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
 * Snaps `value` to the grid of `step` counted from `min`, or from 0 without
 * one, and keeps it inside the bounds that are given. Expects `min <= max`
 * when both are given, and `step > 0`.
 */
export function snapToStep(
  value: number,
  min: number | undefined,
  max: number | undefined,
  step: number,
): number {
  // The maximum is always a stop, even when it is not on the step grid, so
  // End reaches it.
  if (max != null && value >= max) {
    return max;
  }
  const base = min ?? 0;
  let snapped = Math.round((value - base) / step) * step + base;
  // A value near the float limit, or a step below about 1e-300, overflows
  // the grid arithmetic to Infinity. Either way the step is smaller than the
  // gap between floats near the value, so the value is already a stop.
  if (!Number.isFinite(snapped)) {
    snapped = value;
  }
  // The grid starts at `base`, so its decimals count as much as the step's.
  let result = Number(snapped.toFixed(Math.max(countDecimals(base), countDecimals(step))));
  // Clamped after rounding: a bound with more than 100 decimals rounds past
  // itself.
  if (min != null && result < min) {
    result = min;
  }
  if (max != null && result > max) {
    result = max;
  }
  return result;
}
