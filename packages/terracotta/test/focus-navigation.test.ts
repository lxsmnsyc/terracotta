import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { focusFirst, focusLast, focusNext, focusPrev } from '../src/utils/focus-navigation';

// The reference walks a list of indices the plain way: the items after the
// anchor, then (when looping) the items before it, and takes the first one
// that is not disabled. The module does the same with in-place index
// arithmetic and wrap-around, which is where an off-by-one would hide.
function listCandidates(length: number, anchor: number, forward: boolean, loop: boolean): number[] {
  const order: number[] = [];
  for (let offset = 1; offset < length; offset += 1) {
    const index = forward ? anchor + offset : anchor - offset;
    if (index >= 0 && index < length) {
      order.push(index);
    } else if (loop) {
      order.push((index + length) % length);
    }
  }
  return order;
}

function listAll(length: number, forward: boolean): number[] {
  const order: number[] = [];
  for (let offset = 0; offset < length; offset += 1) {
    order.push(forward ? offset : length - 1 - offset);
  }
  return order;
}

function findEnabled(disabled: boolean[], order: number[]): number | undefined {
  for (const index of order) {
    if (!disabled[index]) {
      return index;
    }
  }
  return undefined;
}

type Case = {
  disabled: boolean[];
  anchor: number;
  // Whether the focused element is a child of the item rather than the item.
  inside: boolean;
};

const items = fc.array(fc.boolean(), { minLength: 1, maxLength: 8 });
const caseArbitrary = items.chain((disabled) =>
  fc.record({
    disabled: fc.constant(disabled),
    anchor: fc.integer({ min: 0, max: disabled.length - 1 }),
    inside: fc.boolean(),
  }),
);

function createNodes(disabled: boolean[]): HTMLElement[] {
  const nodes: HTMLElement[] = [];
  for (const isDisabled of disabled) {
    const node = document.createElement('div');
    if (isDisabled) {
      node.setAttribute('tc-disabled', '');
    }
    node.append(document.createElement('span'));
    nodes.push(node);
  }
  return nodes;
}

function getTarget(nodes: HTMLElement[], { anchor, inside }: Case): HTMLElement {
  const node = nodes[anchor];
  const child = node.firstElementChild;
  return inside && child instanceof HTMLElement ? child : node;
}

function getIndex(nodes: HTMLElement[], node: HTMLElement | undefined): number | undefined {
  return node ? nodes.indexOf(node) : undefined;
}

describe('focus-navigation against a reference', () => {
  test.prop([caseArbitrary, fc.boolean()])('focusNext picks the next enabled item', (c, loop) => {
    const nodes = createNodes(c.disabled);
    const expected = findEnabled(c.disabled, listCandidates(nodes.length, c.anchor, true, loop));
    expect(getIndex(nodes, focusNext(nodes, getTarget(nodes, c), loop, true))).toBe(expected);
  });

  test.prop([caseArbitrary, fc.boolean()])(
    'focusPrev picks the previous enabled item',
    (c, loop) => {
      const nodes = createNodes(c.disabled);
      const expected = findEnabled(c.disabled, listCandidates(nodes.length, c.anchor, false, loop));
      expect(getIndex(nodes, focusPrev(nodes, getTarget(nodes, c), loop, true))).toBe(expected);
    },
  );

  test.prop([items])('focusFirst picks the first enabled item', (disabled) => {
    const nodes = createNodes(disabled);
    const expected = findEnabled(disabled, listAll(disabled.length, true));
    expect(getIndex(nodes, focusFirst(nodes, true))).toBe(expected);
  });

  test.prop([items])('focusLast picks the last enabled item', (disabled) => {
    const nodes = createNodes(disabled);
    const expected = findEnabled(disabled, listAll(disabled.length, false));
    expect(getIndex(nodes, focusLast(nodes, true))).toBe(expected);
  });

  test.prop([items, fc.boolean()])(
    'finds nothing for an element outside the list',
    (disabled, loop) => {
      const nodes = createNodes(disabled);
      const outside = document.createElement('div');
      expect(focusNext(nodes, outside, loop, true)).toBeUndefined();
      expect(focusPrev(nodes, outside, loop, true)).toBeUndefined();
    },
  );
});
