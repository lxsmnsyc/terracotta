# Terracotta

Headless UI components for SolidJS. Terracotta handles state, keyboard
interaction, focus and ARIA wiring. It adds no styles and no class names.
Component state reaches your CSS through `tc-` attributes.

The components follow the [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/).

## Install

```bash
pnpm add terracotta
# or
npm i terracotta
# or
yarn add terracotta
```

Terracotta 2 targets Solid 2 (`^2.0.0`). `solid-js` and `@solidjs/web` are peer
dependencies. For Solid 1, install `terracotta@1` from the
[1.x branch](https://github.com/lxsmnsyc/terracotta/tree/1.x).

## Usage

Every component has its own entry point and is built from parts you compose:

```tsx
import { Disclosure, DisclosureButton, DisclosurePanel } from 'terracotta/disclosure';

function Details() {
  return (
    <Disclosure defaultOpen={false}>
      <DisclosureButton class="trigger">Details</DisclosureButton>
      <DisclosurePanel class="panel">Everything worth knowing.</DisclosurePanel>
    </Disclosure>
  );
}
```

Style it by selecting on state:

```css
.trigger[tc-expanded] {
  font-weight: 600;
}
```

## Documentation

The documentation lives at [terracotta-docs.pages.dev](https://terracotta-docs.pages.dev), with a live demo of every component.

- [Getting started](https://terracotta-docs.pages.dev/guides/getting-started)
- Guides: [rendering](https://terracotta-docs.pages.dev/guides/rendering),
  [state](https://terracotta-docs.pages.dev/guides/state),
  [styling](https://terracotta-docs.pages.dev/guides/styling),
  [keyboard and focus](https://terracotta-docs.pages.dev/guides/keyboard-and-focus),
  [server-side rendering](https://terracotta-docs.pages.dev/guides/ssr)
- [State primitives](https://terracotta-docs.pages.dev/states)

### Components

| | | |
| --- | --- | --- |
| [Accordion](https://terracotta-docs.pages.dev/components/accordion) | [Dialog](https://terracotta-docs.pages.dev/components/dialog) | [Spinbutton](https://terracotta-docs.pages.dev/components/spinbutton) |
| [Alert](https://terracotta-docs.pages.dev/components/alert) | [Disclosure](https://terracotta-docs.pages.dev/components/disclosure) | [Splitter](https://terracotta-docs.pages.dev/components/splitter) |
| [AlertDialog](https://terracotta-docs.pages.dev/components/alert-dialog) | [Feed](https://terracotta-docs.pages.dev/components/feed) | [Switch](https://terracotta-docs.pages.dev/components/switch) |
| [Breadcrumb](https://terracotta-docs.pages.dev/components/breadcrumb) | [Grid](https://terracotta-docs.pages.dev/components/grid) | [Tabs](https://terracotta-docs.pages.dev/components/tabs) |
| [Button](https://terracotta-docs.pages.dev/components/button) | [Listbox](https://terracotta-docs.pages.dev/components/listbox) | [Toast](https://terracotta-docs.pages.dev/components/toast) |
| [Checkbox](https://terracotta-docs.pages.dev/components/checkbox) | [Menu](https://terracotta-docs.pages.dev/components/menu) | [Toggle](https://terracotta-docs.pages.dev/components/toggle) |
| [ColorScheme](https://terracotta-docs.pages.dev/components/color-scheme) | [Meter](https://terracotta-docs.pages.dev/components/meter) | [Toolbar](https://terracotta-docs.pages.dev/components/toolbar) |
| [Combobox](https://terracotta-docs.pages.dev/components/combobox) | [Popover](https://terracotta-docs.pages.dev/components/popover) | [Tooltip](https://terracotta-docs.pages.dev/components/tooltip) |
| [Command](https://terracotta-docs.pages.dev/components/command) | [RadioGroup](https://terracotta-docs.pages.dev/components/radio-group) | [Transition](https://terracotta-docs.pages.dev/components/transition) |
| [CommandBar](https://terracotta-docs.pages.dev/components/command-bar) | [Select](https://terracotta-docs.pages.dev/components/select) | [Tree](https://terracotta-docs.pages.dev/components/tree) |
| [ContextMenu](https://terracotta-docs.pages.dev/components/context-menu) | [Slider](https://terracotta-docs.pages.dev/components/slider) | [TreeGrid](https://terracotta-docs.pages.dev/components/treegrid) |

## Claude Code plugin

The repository is also a Claude Code plugin marketplace. Its skill teaches an
agent the component parts, imports, state and styling attributes:

```text
/plugin marketplace add lxsmnsyc/terracotta
/plugin install terracotta@terracotta
```

## Development

The documentation site in [`docs/`](https://github.com/lxsmnsyc/terracotta/tree/main/docs) uses the library from the
workspace, so build the library first:

```bash
pnpm install
pnpm --filter terracotta build
pnpm --filter @terracotta/docs dev
```

## FAQ

### Is this the official Headless UI for SolidJS?

No. Terracotta started as a port of [Headless UI](https://headlessui.com/), but
it is not an official port, and it has since grown to cover the WAI-ARIA
widgets that Headless UI does not.

### Is it API-compatible with Headless UI?

No. SolidJS and React work differently, so the component APIs differ, and some
Headless UI features have no equivalent here.

## License

MIT © [lxsmnsyc](https://github.com/lxsmnsyc)
