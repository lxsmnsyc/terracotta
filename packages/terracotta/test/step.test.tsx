import { fc, test } from '@fast-check/vitest';
import type { JSX } from '@solidjs/web';
import { cleanup, fireEvent, render, screen } from '@solidjs/testing-library';
import { describe, expect, it } from 'vitest';
import { Slider, SliderThumb, SliderTrack } from '../src/components/slider';
import { Spinbutton, SpinbuttonInput } from '../src/components/spinbutton';
import { countDecimals, snapToStep } from '../src/utils/step';

// Decimal steps and bounds are where float drift shows up, so the generators
// mix them in next to arbitrary doubles.
const step = fc.oneof(
  {
    weight: 3,
    arbitrary: fc.constantFrom(0.1, 0.2, 0.3, 0.01, 0.05, 0.25, 2.5, 1, 7, 1e-7, 0.1 + 0.2),
  },
  { weight: 1, arbitrary: fc.double({ min: 1e-6, max: 1e3, noNaN: true }) },
);
// A bound with more than 100 decimals cannot be printed by toFixed, so the
// generated ones stay clear of subnormals. An example below covers them.
const bound = fc.oneof(
  fc.constantFrom(0, 0.1, -0.3, 1.15, -5, 0.05, 100),
  fc
    .double({ min: -1e4, max: 1e4, noNaN: true })
    .map((value) => (Math.abs(value) < 1e-9 ? 0 : value)),
);
const span = fc.oneof(
  fc.constantFrom(0, 1, 0.7, 10.05, 100),
  fc.double({ min: 0, max: 1e4, noNaN: true }),
);
const grid = fc.record({ min: bound, span, step }).map(({ min, span: size, step: unit }) => ({
  min,
  max: min + size,
  step: unit,
}));

type Grid = { min: number; max: number; step: number };

// Adding 0 turns -0 into 0: aria-valuenow cannot carry the sign, and the
// step laws do not care about it.
function snapOn(value: number, { min, max, step: unit }: Grid): number {
  return snapToStep(value, min, max, unit) + 0;
}

function generateValueNear({ min, max }: Grid): fc.Arbitrary<number> {
  const reach = max - min + 1;
  return fc.oneof(
    fc.constantFrom(min, max),
    fc.double({ min: min - reach, max: max + reach, noNaN: true }),
  );
}

function generateGridAndValue(): fc.Arbitrary<[Grid, number]> {
  return grid.chain((g) => fc.tuple(fc.constant(g), generateValueNear(g)));
}

describe('countDecimals', () => {
  test.prop([fc.double({ noNaN: true, noDefaultInfinity: true })])(
    'gives a digit count toFixed accepts and that keeps the value',
    (value) => {
      const digits = countDecimals(value);
      expect(digits).toBeGreaterThanOrEqual(0);
      expect(digits).toBeLessThanOrEqual(100);
      if (digits < 100) {
        // toFixed drops the sign of -0.
        expect(Number(value.toFixed(digits))).toBe(value + 0);
      }
    },
  );

  it('stops at the 100 digits toFixed allows', () => {
    expect(countDecimals(1e-101)).toBe(100);
  });
});

describe('snapToStep', () => {
  test.prop([generateGridAndValue()])('stays inside the range', ([g, value]) => {
    const result = snapOn(value, g);
    expect(result).toBeGreaterThanOrEqual(g.min);
    expect(result).toBeLessThanOrEqual(g.max);
  });

  test.prop([generateGridAndValue()])('lands on the grid or on the maximum', ([g, value]) => {
    const result = snapOn(value, g);
    if (result !== g.max) {
      const steps = (result - g.min) / g.step;
      // Subtracting two values near 1e4 keeps only their last bits right, so
      // the allowed error grows with their size and shrinks with the step.
      const ulps = (Math.max(Math.abs(result), Math.abs(g.min), 1) * Number.EPSILON * 8) / g.step;
      expect(Math.abs(steps - Math.round(steps))).toBeLessThanOrEqual(1e-9 + ulps);
    }
  });

  test.prop([generateGridAndValue()])(
    'keeps no more decimals than the minimum and the step',
    ([g, value]) => {
      const result = snapOn(value, g);
      if (result !== g.max) {
        const allowed = Math.max(countDecimals(g.min), countDecimals(g.step));
        expect(countDecimals(result)).toBeLessThanOrEqual(allowed);
      }
    },
  );

  test.prop([grid, fc.integer({ min: 0, max: 60 })])(
    'keeps no more decimals after many steps',
    (g, count) => {
      let current = g.min;
      for (let i = 0; i < count; i += 1) {
        current = snapOn(current + g.step, g);
      }
      if (current !== g.max) {
        const allowed = Math.max(countDecimals(g.min), countDecimals(g.step));
        expect(countDecimals(current)).toBeLessThanOrEqual(allowed);
      }
    },
  );

  test.prop([generateGridAndValue()])('changes nothing when applied twice', ([g, value]) => {
    const once = snapOn(value, g);
    expect(snapOn(once, g)).toBe(once);
  });

  test.prop([
    grid.chain((g) => fc.tuple(fc.constant(g), generateValueNear(g), generateValueNear(g))),
  ])('keeps the order of its inputs', ([g, a, b]) => {
    const [low, high] = a <= b ? [a, b] : [b, a];
    expect(snapOn(low, g)).toBeLessThanOrEqual(snapOn(high, g));
  });

  test.prop([grid, fc.integer({ min: 0, max: 60 })])(
    'reaches the same value one step at a time as in one jump',
    (g, count) => {
      let current = g.min;
      for (let i = 0; i < count; i += 1) {
        current = snapOn(current + g.step, g);
      }
      expect(current).toBe(snapOn(g.min + count * g.step, g));
    },
  );

  test.prop([grid, fc.integer({ min: 0, max: 60 })])(
    'steps back down to the minimum without drifting',
    (g, count) => {
      fc.pre(g.min + count * g.step < g.max);
      let current = g.min;
      for (let i = 0; i < count; i += 1) {
        current = snapOn(current + g.step, g);
      }
      for (let i = 0; i < count; i += 1) {
        current = snapOn(current - g.step, g);
      }
      expect(current).toBe(g.min + 0);
    },
  );

  it('stays inside a range whose bounds have more than 100 decimals', () => {
    const min = 5e-324;
    expect(snapToStep(0, min, 1, 0.1)).toBe(min);
    expect(snapToStep(-1, -min, 1, 0.1)).toBeGreaterThanOrEqual(-min);
    expect(snapToStep(-1, min, undefined, 0.1)).toBe(min);
  });

  it('keeps the value when the grid arithmetic overflows', () => {
    // 0.5 / 5e-324 is Infinity, which used to land the value on the maximum.
    expect(snapToStep(0.5, 0, 1, 5e-324)).toBe(0.5);
    expect(snapToStep(1.797693134862316e307, undefined, undefined, 0.1)).toBe(
      1.797693134862316e307,
    );
  });
});

type OpenGrid = { min: number | undefined; max: number | undefined; step: number };

// Spinbutton bounds are optional, so each side may be left out.
const openGrid = fc
  .tuple(grid, fc.boolean(), fc.boolean())
  .map(([g, hasMin, hasMax]): OpenGrid => ({
    min: hasMin ? g.min : undefined,
    max: hasMax ? g.max : undefined,
    step: g.step,
  }));

function generateValueNearOpen(g: OpenGrid): fc.Arbitrary<number> {
  const low = (g.min ?? g.max ?? 0) - 1e4;
  const high = (g.max ?? g.min ?? 0) + 1e4;
  return fc.double({ min: low, max: high, noNaN: true });
}

function generateOpenGridAndValues(): fc.Arbitrary<[OpenGrid, number, number]> {
  return openGrid.chain((g) =>
    fc.tuple(fc.constant(g), generateValueNearOpen(g), generateValueNearOpen(g)),
  );
}

function snapOpen(value: number, g: OpenGrid): number {
  return snapToStep(value, g.min, g.max, g.step) + 0;
}

describe('snapToStep with optional bounds', () => {
  test.prop([generateOpenGridAndValues()])('stays inside the bounds it is given', ([g, value]) => {
    const result = snapOpen(value, g);
    if (g.min != null) {
      expect(result).toBeGreaterThanOrEqual(g.min);
    }
    if (g.max != null) {
      expect(result).toBeLessThanOrEqual(g.max);
    }
  });

  test.prop([generateOpenGridAndValues()])(
    'counts the grid from the minimum, or from 0 without one',
    ([g, value]) => {
      const result = snapOpen(value, g);
      if (result !== g.max && result !== g.min) {
        const base = g.min ?? 0;
        const steps = (result - base) / g.step;
        const ulps = (Math.max(Math.abs(result), Math.abs(base), 1) * Number.EPSILON * 8) / g.step;
        expect(Math.abs(steps - Math.round(steps))).toBeLessThanOrEqual(1e-9 + ulps);
      }
    },
  );

  test.prop([generateOpenGridAndValues()])(
    'keeps no more decimals than the base and the step',
    ([g, value]) => {
      const result = snapOpen(value, g);
      if (result !== g.max) {
        const allowed = Math.max(countDecimals(g.min ?? 0), countDecimals(g.step));
        expect(countDecimals(result)).toBeLessThanOrEqual(allowed);
      }
    },
  );

  test.prop([generateOpenGridAndValues()])('changes nothing when applied twice', ([g, value]) => {
    const once = snapOpen(value, g);
    expect(snapOpen(once, g)).toBe(once);
  });

  test.prop([generateOpenGridAndValues()])('keeps the order of its inputs', ([g, a, b]) => {
    const [low, high] = a <= b ? [a, b] : [b, a];
    expect(snapOpen(low, g)).toBeLessThanOrEqual(snapOpen(high, g));
  });
});

// Called inside the Slider, so each thumb finds its context.
function renderThumbs(count: number): JSX.Element[] {
  const thumbs: JSX.Element[] = [];
  for (let index = 0; index < count; index += 1) {
    thumbs.push(<SliderThumb index={index} aria-label={`Thumb ${index}`} />);
  }
  return thumbs;
}

describe('Slider values', () => {
  test.prop([
    grid.chain((g) =>
      fc.tuple(fc.constant(g), fc.array(generateValueNear(g), { minLength: 1, maxLength: 4 })),
    ),
  ])('start sorted, inside the range and snapped', ([g, values]) => {
    const expected: number[] = [];
    for (const value of values) {
      expected.push(snapOn(value, g));
    }
    expected.sort((a, b) => a - b);
    try {
      render(() => (
        <Slider defaultValue={values} min={g.min} max={g.max} step={g.step}>
          <SliderTrack>{renderThumbs(values.length)}</SliderTrack>
        </Slider>
      ));
      const shown: number[] = [];
      for (const thumb of screen.getAllByRole('slider')) {
        shown.push(Number(thumb.getAttribute('aria-valuenow')));
      }
      expect(shown).toEqual(expected);
    } finally {
      cleanup();
    }
  });

  it('renders with a step too small for toFixed', () => {
    render(() => (
      <Slider defaultValue={50} step={1e-101}>
        <SliderTrack>
          <SliderThumb aria-label="Volume" />
        </SliderTrack>
      </Slider>
    ));
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', '50');
  });
});

// Text a person could type or paste: numbers in every notation, and noise.
const typed = fc.oneof(
  fc.string(),
  fc.double().map(String),
  fc.integer().map(String),
  fc.constantFrom(
    '',
    ' ',
    '-',
    '.',
    '1.',
    '-0',
    '1e400',
    '-1e400',
    'Infinity',
    'NaN',
    '0x10',
    '1_000',
    '1,5',
  ),
  // Near the float limit, where the grid arithmetic overflows.
  fc.double({ min: 1e306, max: Number.MAX_VALUE, noNaN: true }).map(String),
  fc.double({ min: -Number.MAX_VALUE, max: -1e306, noNaN: true }).map(String),
);

describe('Spinbutton values', () => {
  it('stays inside a minimum with more than 100 decimals', () => {
    render(() => (
      <Spinbutton defaultValue={0} min={5e-324} max={1} step={0.1}>
        <SpinbuttonInput aria-label="Quantity" />
      </Spinbutton>
    ));
    expect(screen.getByRole('spinbutton')).toHaveAttribute('aria-valuenow', '5e-324');
  });

  test.prop([openGrid, fc.array(typed, { minLength: 1, maxLength: 3 })])(
    'stay finite and inside the bounds whatever text is committed',
    (g, texts) => {
      try {
        render(() => (
          <Spinbutton defaultValue={g.min ?? 0} min={g.min} max={g.max} step={g.step}>
            <SpinbuttonInput aria-label="Quantity" />
          </Spinbutton>
        ));
        const field = screen.getByRole('spinbutton');
        if (!(field instanceof HTMLInputElement)) {
          throw new Error('Expected an input');
        }
        for (const text of texts) {
          field.focus();
          field.value = text;
          fireEvent.input(field);
          field.blur();
          const value = Number(field.getAttribute('aria-valuenow'));
          expect(Number.isFinite(value)).toBe(true);
          if (g.min != null) {
            expect(value).toBeGreaterThanOrEqual(g.min);
          }
          if (g.max != null) {
            expect(value).toBeLessThanOrEqual(g.max);
          }
        }
      } finally {
        cleanup();
      }
    },
  );

  it('renders with a step too small for toFixed', () => {
    render(() => (
      <Spinbutton defaultValue={5} step={1e-101}>
        <SpinbuttonInput aria-label="Quantity" />
      </Spinbutton>
    ));
    expect(screen.getByRole('spinbutton')).toHaveAttribute('aria-valuenow', '5');
  });
});
