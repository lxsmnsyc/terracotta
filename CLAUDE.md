# Terracotta

Headless UI components for Solid 2. pnpm monorepo, Node 22.12 or later for the docs site.

## Layout

- `packages/terracotta`: the library. One entry point per component (`terracotta/dialog`, `terracotta/menu`, ...), listed in `package.json` `exports`. No root entry. Source in `src/components`, `src/states` and `src/utils`.
- `docs`: the docs site and landing page (Vite, Solid start mode, prerendered). Prose is in `docs/content`, demos in `docs/src/demos`. Read `docs/README.md` before changing the site.
- `plugin`: the Claude Code plugin. `plugin/skills/terracotta/references` is generated from `docs/content`. Never edit it by hand.
- `examples`: one small app per component.
- `scripts/publish.ts`: the publish step of the release workflow.

## Branches

- `main` is the 2.x line (Solid 2), published under `latest`. The `1.x` branch is the Solid 1 line. Their docs and build settings differ, so a finding on one does not carry over to the other.
- Commit on the branch that is checked out. Create a branch only when asked or when opening a new pull request.

## Build and test

The docs site, the examples and the type checks read the built `dist` of the library. Build it first, and after every change to it:

```bash
pnpm install
pnpm --filter terracotta build
pnpm --filter terracotta test        # vitest, jsdom plus one browser test
pnpm --filter terracotta test:e2e    # playwright
pnpm --filter @terracotta/docs test  # playwright against the docs dev server
pnpm typecheck
pnpm skill:check                     # fails when the plugin copy of docs/content is stale
```

Run `pnpm skill:sync` after any change to `docs/content`, and commit the result.

Vitest does not type-check tests. Before reporting a component as broken from a test, run `npx tsc --noEmit -p test/tsconfig.json` in `packages/terracotta` to rule out a type error in the repro.

## Lint and format

- oxlint and oxfmt. Run them only on the files you changed, and fix only what you added.
- TypeScript style: for-of loops instead of callback Array methods, function declarations whose names start with a verb.

## Design rules

- The library adds no styles and no class names. State reaches CSS through `tc-` attributes.
- Behaviour follows the WAI-ARIA Authoring Practices Guide. Check the APG pattern page before calling keyboard or focus behaviour a bug, or before documenting it.
- Disclosure-based components (`Popover`, `Dialog`, `AlertDialog`, `Disclosure`, `ContextMenu`, `CommandBar`, and the popups of `Listbox`, `Combobox`, `Select` and `Command`) need exactly one of `defaultOpen` or `isOpen`. Neither is a type error, not a bug.

## Releases

- The release workflow tests every pull request into `main` and every push to it, then opens the version pull request or publishes. Publishing uses npm trusted publishing.
- Pull requests open as drafts. CI skips drafts and runs once they are marked ready.
- Add a changeset (`pnpm cs:add`) for any change users of the package see: `patch` for fixes, `minor` for new features. Skip it for docs site, tests and CI changes.

## Docs

- `docs/content` is the source for both the site and the plugin skill.
- Write docs as if `main` is published. No "not released yet" notes.
