import fc from 'fast-check';
import { flush } from 'solid-js';
import { describe, expect, it } from 'vitest';
import type { SelectStateProperties } from '../src/states';
import { createMultipleSelectState, createSingleSelectState } from '../src/states';
import { withRoot } from './reactive';

interface Item {
  id: number;
}

// Three ids, each with a canonical object and a copy. Without `by` only the
// same object matches; with `by` the copy matches its canonical object too.
const IDS = [0, 1, 2];
const CANONICAL: Item[] = [];
const COPIES: Item[] = [];
for (const id of IDS) {
  CANONICAL.push({ id });
  COPIES.push({ id });
}
const ALL = [...CANONICAL, ...COPIES];

function byId(a: Item, b: Item): boolean {
  return a.id === b.id;
}

type Config = {
  toggleable: boolean;
  disabled: boolean;
  withBy: boolean;
};

type Real = {
  state: SelectStateProperties<Item>;
  changes: unknown[];
};

type Model = {
  config: Config;
  selected: Item[];
  active: Item | undefined;
  changes: number;
};

function checkEquals(config: Config, a: Item, b: Item): boolean {
  return config.withBy ? byId(a, b) : a === b;
}

// Single mode: isSelected compares by reference whatever `by` says. This is
// documented in docs/content/states.md.
function checkSingle(model: Model, real: Real): void {
  for (const item of ALL) {
    expect(real.state.isSelected(item)).toBe(model.selected[0] === item);
  }
  expect(real.state.hasSelected()).toBe(model.selected.length > 0);
}

function checkMultiple(model: Model, real: Real): void {
  for (const item of ALL) {
    let expected = false;
    for (const selected of model.selected) {
      if (checkEquals(model.config, item, selected)) {
        expected = true;
      }
    }
    expect(real.state.isSelected(item)).toBe(expected);
  }
  expect(real.state.hasSelected()).toBe(model.selected.length > 0);
}

function checkActive(model: Model, real: Real): void {
  for (const item of ALL) {
    const expected = model.active ? checkEquals(model.config, item, model.active) : false;
    expect(real.state.isActive(item)).toBe(expected);
  }
  expect(real.state.hasActive()).toBe(model.active !== undefined);
  expect(real.changes.length).toBe(model.changes);
}

type Command = fc.Command<Model, Real>;

function checkAll(model: Model, real: Real, multiple: boolean): void {
  if (multiple) {
    checkMultiple(model, real);
  } else {
    checkSingle(model, real);
  }
  checkActive(model, real);
}

function createSelectSingle(item: Item): Command {
  return {
    check: () => true,
    run(model, real): void {
      real.state.select(item);
      flush();
      if (!model.config.disabled) {
        const clears =
          model.config.toggleable &&
          model.selected.length > 0 &&
          checkEquals(model.config, model.selected[0], item);
        model.selected = clears ? [] : [item];
        model.changes += 1;
        expect(real.changes.at(-1)).toBe(clears ? undefined : item);
      }
      checkAll(model, real, false);
    },
    toString: () => `select(${describeItem(item)})`,
  };
}

function createSelectMultiple(item: Item): Command {
  return {
    check: () => true,
    run(model, real): void {
      real.state.select(item);
      flush();
      if (!model.config.disabled) {
        const next: Item[] = [];
        let found = false;
        for (const selected of model.selected) {
          const same = checkEquals(model.config, selected, item);
          found ||= same;
          if (!(same && model.config.toggleable)) {
            next.push(selected);
          }
        }
        if (!found) {
          next.push(item);
        }
        model.selected = next;
        model.changes += 1;
        expect(real.changes.at(-1)).toEqual(next);
      }
      checkAll(model, real, true);
    },
    toString: () => `select(${describeItem(item)})`,
  };
}

function createFocus(item: Item, multiple: boolean): Command {
  return {
    check: () => true,
    run(model, real): void {
      real.state.focus(item);
      flush();
      if (!model.config.disabled) {
        model.active = item;
      }
      checkAll(model, real, multiple);
    },
    toString: () => `focus(${describeItem(item)})`,
  };
}

function createBlur(multiple: boolean): Command {
  return {
    check: () => true,
    run(model, real): void {
      real.state.blur();
      flush();
      if (!model.config.disabled) {
        model.active = undefined;
      }
      checkAll(model, real, multiple);
    },
    toString: () => 'blur()',
  };
}

function describeItem(item: Item): string {
  return `${CANONICAL.includes(item) ? 'item' : 'copy'}${item.id}`;
}

const item = fc.constantFrom(...ALL);
const config = fc.record({
  toggleable: fc.boolean(),
  disabled: fc.boolean(),
  withBy: fc.boolean(),
});
const start = fc.subarray(ALL, { maxLength: 3 });

describe('select state against a model', () => {
  it('single mode', () => {
    const commands = [
      item.map((value) => createSelectSingle(value)),
      item.map((value) => createFocus(value, false)),
      fc.constant(createBlur(false)),
    ];
    fc.assert(
      fc.property(
        config,
        fc.option(item, { nil: undefined }),
        fc.commands(commands),
        (c, first, cmds) => {
          const changes: unknown[] = [];
          const [state, dispose] = withRoot(() =>
            createSingleSelectState<Item>({
              defaultValue: first,
              toggleable: c.toggleable,
              disabled: c.disabled,
              by: c.withBy ? byId : undefined,
              onChange: (value) => {
                changes.push(value);
              },
            }),
          );
          try {
            const model: Model = {
              config: c,
              selected: first === undefined ? [] : [first],
              active: undefined,
              changes: 0,
            };
            fc.modelRun(() => ({ model, real: { state, changes } }), cmds);
          } finally {
            dispose();
          }
        },
      ),
    );
  });

  it('multiple mode', () => {
    const commands = [
      item.map((value) => createSelectMultiple(value)),
      item.map((value) => createFocus(value, true)),
      fc.constant(createBlur(true)),
    ];
    fc.assert(
      fc.property(config, start, fc.commands(commands), (c, first, cmds) => {
        const changes: unknown[] = [];
        const [state, dispose] = withRoot(() =>
          createMultipleSelectState<Item>({
            multiple: true,
            defaultValue: first,
            toggleable: c.toggleable,
            disabled: c.disabled,
            by: c.withBy ? byId : undefined,
            onChange: (value) => {
              changes.push(value);
            },
          }),
        );
        try {
          const model: Model = { config: c, selected: [...first], active: undefined, changes: 0 };
          fc.modelRun(() => ({ model, real: { state, changes } }), cmds);
        } finally {
          dispose();
        }
      }),
    );
  });
});
