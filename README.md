# wod-sdk-beta.fe

> ⚠️ **Beta-forever.** No semver, no API stability, no graduation roadmap. Ship fast, fix-forward.

The WoD fe sdk: Vue 3 components, application adapters and browser capabilities, published as
`@wod-sdk-beta/fe` (npm name `ui-vue` through `0.0.17`).

| Package | Code dir | State |
|---|---|---|
| `@wod-sdk-beta/fe` (Vue) | [`engineering/codebase/wod-sdk-beta-fe/`](engineering/codebase/wod-sdk-beta-fe/) | published to GitHub Packages by `release-fe.yml` |
| `@wod-beta/ui` (React) | [`engineering/codebase/wod-front-beta-sdk/`](engineering/codebase/wod-front-beta-sdk/) | legacy, parked: kept for 4 products until they migrate, see [`CLAUDE.md`](CLAUDE.md#legacy-react-package) |

## Install

The package is on GitHub Packages and needs a `read:packages` token even though it is public. In `.npmrc`:

```ini
@wod-sdk-beta:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${WOD_PACKAGES_TOKEN}
```

```bash
pnpm add @wod-sdk-beta/fe vue
```

Entries, optional peers and the runtime support matrix: the [package README](engineering/codebase/wod-sdk-beta-fe/README.md).

## Develop

Commands run from the package dir; the repository root is not a pnpm package.

```bash
cd engineering/codebase/wod-sdk-beta-fe
pnpm install
pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build && pnpm check:package
```

Layout and rules: [`CLAUDE.md`](CLAUDE.md) and [`engineering/engineering.md`](engineering/engineering.md).

## License

MIT
