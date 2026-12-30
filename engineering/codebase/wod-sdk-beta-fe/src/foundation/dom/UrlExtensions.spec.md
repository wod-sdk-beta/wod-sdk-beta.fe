# URL policy

Source: [UrlExtensions.ts](UrlExtensions.ts). Public import: `@wod-sdk-beta/fe/foundation/dom`.

| Read             | Accepts                                                         | Returns               |
| ---------------- | --------------------------------------------------------------- | --------------------- |
| `safeNavigation` | `http`, `https`, `mailto`, `tel` and relative destinations      | The value as written  |
| `safeResource`   | `http`, `https`, `blob` and relative destinations               | The value as written  |
| `safeWeb`        | An absolute `http(s)://` address with a host and no credentials | The normalized `href` |

- Anything else yields `undefined`.
- `safeNavigation` and `safeResource` guard a DOM attribute; `safeWeb` guards an address another party gave, where a
  relative path would point into this app.
