# codebase

*Last updated: 2026-12-13*

One current package, one code dir (per [`sdk-structure.md`](../../../../../conventions/development/repo/structure/sdk-structure.md)), plus a legacy React dir.

- [`wod-sdk-beta-fe/`](./wod-sdk-beta-fe/) — the fe sdk, the published Vue package `@wod-sdk-beta/fe`: `src/` (source-only), `tests/`, `apps/` sandboxes (playground, atlas), `scripts/`, and all tool configs beside `package.json`.
- [`wod-front-beta-sdk/`](./wod-front-beta-sdk/) — the legacy React package `@wod-beta/ui`, parked and kept only for the four products that still depend on it, until the last one migrates to Vue (exit and consumers: [`CLAUDE.md`](../../CLAUDE.md#legacy-react-package)): `src/` (source-only), `tests/{unit,stories}`, `.storybook/`, `apps/` sandboxes, and all tool configs beside `package.json`.

Package conventions + layer rules: repo-root [`CLAUDE.md`](../../CLAUDE.md).
