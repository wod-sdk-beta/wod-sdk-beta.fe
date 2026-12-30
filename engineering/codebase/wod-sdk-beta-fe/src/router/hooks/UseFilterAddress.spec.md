# useFilterAddress and useTextFilterAddress

A page's filters kept in its address, so a reload, Back and a shared link keep them.

Source: [UseFilterAddress.ts](UseFilterAddress.ts) · [UseRouteFilterAddress.ts](../adapters/vueRouter/hooks/UseRouteFilterAddress.ts).

Public imports:

- `import { useTextFilterAddress } from '@wod-sdk-beta/fe/router/hooks';` -- needs no vue-router.
- `import { useRouteTextFilterAddress } from '@wod-sdk-beta/fe/router';` -- passes the app's `useRouter()`.

## Where the filters sit

- With a `router` (`AddressRouter`, the part of vue-router used) they are keys of its query.
- Without one they are keys of the window's own address, written with `history.replaceState` and read on `popstate`.
- Either way no history step is added, and every key the filters do not own is left alone, the hash too.
- A server render does nothing.

## In step

- On setup an address that names a filter is read; one that names none takes the filters already held. While the
  address is not the filters' own (`isActive()` answers `false`) this waits until it is.
- Two writers of one address in the same tick, such as two sets of filters or `useTypedSearchParams`, both land: each
  builds on the query the one before it is still writing.
- A filter change writes the address; `write()` leaves out a filter at its default.
- A link or Back that brings other filters calls `read`, then `onFollowed`. The same values in another order count as
  the same.
- Back onto the page from another one brings the held filters to an address that names none.
- The filters neither follow nor write another page's address, nor any while `isActive()` answers `false`.
- `isClearedOnLeave` takes the keys out of the address when the filters go and their page stays, such as a tab.

## Text filters

`useTextFilterAddress({ key: { state, unset, choices? } })` keeps one text each: trimmed, left out at `unset`, and
read as `unset` when `choices` lacks it.

## Verification

- Focused tests: [FilterAddress.dom.test.ts](../../../tests/unit/router/FilterAddress.dom.test.ts).

## Notes on `UseFilterAddress.ts`

Keeps a page's filters and its address in step, so a reload, Back and a shared link keep them; call it in setup.
On the server it does nothing.

```ts
useFilterAddress({ keys: ['kind'], write: () => ({ kind: kinds.value }), read: (query) => take(query.kind) });
```
