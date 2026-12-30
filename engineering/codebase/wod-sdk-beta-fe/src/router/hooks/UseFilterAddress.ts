import { onBeforeUnmount, onScopeDispose, shallowRef, watch, type Ref } from 'vue';

import { replaceQuery } from '../QueryWrites';

/** Defines an address's query as repeated keys; a key without a value is left out. */
export type AddressQuery = Readonly<Record<string, ReadonlyArray<string>>>;

/** Defines the query values a page's filters write; a key left out, empty or `undefined` holds nothing. */
export type FilterQuery = Readonly<Record<string, string | ReadonlyArray<string> | undefined>>;

/** Defines a page's filters, as its address holds them. */
export interface FilterAddress {
  /** The query keys the filters own; every other key of the address is left alone. */
  readonly keys: ReadonlyArray<string>;

  /** Returns the filters as query values; leave out one at its default, so a plain address means no filter. */
  write(): FilterQuery;

  /** Takes the filters an address holds; a key it does not hold means the default. */
  read(query: AddressQuery): void;

  /** Whether the open address is the filters' own; while `false` they neither follow nor write it. Default always. */
  isActive?(): boolean;

  /** Runs after an address brought other filters, by Back or a link; never for the first read. */
  onFollowed?(): void;
}

/** Defines the part of Vue Router the filters use. */
export interface AddressRouter {
  /** The route shown now. */
  readonly currentRoute: Readonly<
    Ref<{
      readonly query: Readonly<Record<string, unknown>>;
      readonly hash?: string;
      readonly matched: ReadonlyArray<unknown>;
    }>
  >;

  /** Puts another address in place of the shown one. */
  replace(to: { query: Record<string, string | null | Array<string | null>>; hash?: string }): Promise<unknown>;
}

/** Configures where the filters are kept. */
export interface FilterAddressOptions {
  /** The app's router; without one the filters sit in the window's own address. */
  readonly router?: AddressRouter;

  /** Whether the keys leave the address when the filters go but their page stays, like a tab. Default `false`. */
  readonly isClearedOnLeave?: boolean;
}

/** Defines one filter that holds a single text. */
export interface TextFilter {
  /** The text held. */
  readonly state: Ref<string>;

  /** The text that means the filter is not set. */
  readonly unset: string;

  /** Every text it takes; an address with another reads as not set. Left out, any text is taken. */
  readonly choices?: ReadonlyArray<string>;
}

/** @internal An address the filters are kept in. */
interface AddressBar {
  /** Reads the query; reactive, so a watcher runs again once the address moves. */
  read(): AddressQuery;
  /** Whether the page the filters opened on is the one shown. */
  isHere(): boolean;
  /** Puts `owned` in place of what the filters' keys hold, adding no step to the history. */
  replace(owned: FilterQuery): Promise<unknown> | void;
}

/** Reads the query's non-empty texts, whether a key holds one, repeats or stands bare. */
function queryOf(raw: Readonly<Record<string, unknown>>): AddressQuery {
  return Object.fromEntries(
    Object.entries(raw)
      .map(([key, value]) => {
        const values: ReadonlyArray<unknown> = Array.isArray(value) ? value : [value];
        return [key, values.filter((part): part is string => typeof part === 'string' && part !== '')] as const;
      })
      .filter(([, values]) => values.length > 0),
  );
}

/** Keeps the filters in the app router's query, on the page they opened on. */
function routerBar(router: AddressRouter, keys: ReadonlyArray<string>): AddressBar {
  const { currentRoute } = router;
  const page = currentRoute.value.matched.at(-1);
  return {
    read: () => queryOf(currentRoute.value.query),
    isHere: () => currentRoute.value.matched.at(-1) === page,
    replace(owned) {
      const written = Object.entries(owned).flatMap(([key, value]) =>
        value?.length ? [[key, typeof value === 'string' ? value : [...value]] as const] : [],
      );
      return replaceQuery(router, (query) => ({
        ...Object.fromEntries(Object.entries(query).filter(([key]) => !keys.includes(key))),
        ...Object.fromEntries(written),
      }));
    },
  };
}

/** Keeps the filters in the window's own query, through the History API. */
function windowBar(keys: ReadonlyArray<string>): AddressBar {
  /* Counts the address's moves, which the window tells of but does not hold as state. */
  const moves = shallowRef(0);
  const onMove = (): void => {
    moves.value += 1;
  };
  window.addEventListener('popstate', onMove);
  onScopeDispose(() => window.removeEventListener('popstate', onMove));
  return {
    read() {
      void moves.value;
      const params = new URLSearchParams(window.location.search);
      return queryOf(Object.fromEntries([...new Set(params.keys())].map((key) => [key, params.getAll(key)])));
    },
    isHere: () => true,
    replace(owned) {
      const url = new URL(window.location.href);
      for (const key of keys) url.searchParams.delete(key);
      for (const [key, values] of Object.entries(queryOf(owned))) {
        for (const value of values) url.searchParams.append(key, value);
      }
      window.history.replaceState(window.history.state, '', url);
      onMove();
    },
  };
}

/** Keeps filters and the address in step, so reload, Back and shared links keep them; no-op on the server. */
export function useFilterAddress(filters: FilterAddress, options: FilterAddressOptions = {}): void {
  if (typeof window === 'undefined') return;

  const { keys } = filters;
  const bar = options.router ? routerBar(options.router, keys) : windowBar(keys);

  /* The owned keys' values as one text to compare, in any order. */
  const comparable = (query: AddressQuery): string =>
    JSON.stringify(
      [...keys]
        .sort()
        .map((key) => [key, [...(query[key] ?? [])].sort()] as const)
        .filter(([, values]) => values.length > 0),
    );
  const isHere = (): boolean => bar.isHere() && (filters.isActive?.() ?? true);
  const held = (): string => comparable(queryOf(filters.write()));
  const addressed = (): string => comparable(bar.read());
  const nothing = comparable({});
  let writing = 0;
  /* The address the filters were last in place on; none until it is first their own. */
  let last: string | undefined;

  function write(owned = filters.write()): void {
    writing += 1;
    void Promise.resolve(bar.replace(owned)).finally(() => {
      writing -= 1;
    });
  }

  /** Takes the filters the first address names, or gives it the ones held. */
  function open(): void {
    last = addressed();
    if (last !== nothing) filters.read(bar.read());
    else if (held() !== nothing) write();
  }

  if (isHere()) open();

  watch(held, () => {
    if (last !== undefined && isHere() && addressed() !== held()) write();
  });
  watch([addressed, isHere], ([address, isShown], [, wasShown]) => {
    if (!isShown) return;
    if (last === undefined) return open();
    const left = last;
    last = address;
    if (writing > 0 || address === held()) return;
    // Back on an entry left before the filters reached it, or on one that names none: it takes the filters held.
    if (!wasShown && (address === left || address === nothing)) return write();
    filters.read(bar.read());
    filters.onFollowed?.();
  });
  onBeforeUnmount(() => {
    if (options.isClearedOnLeave && isHere() && addressed() !== nothing) write({});
  });
}

/** Keeps single-text filters in the address, trimmed and left out at their `unset` text. */
export function useTextFilterAddress(
  filters: Readonly<Record<string, TextFilter>>,
  options: FilterAddressOptions = {},
): void {
  const entries = Object.entries(filters);
  useFilterAddress(
    {
      keys: Object.keys(filters),
      write: () =>
        Object.fromEntries(
          entries
            .map(([key, { state, unset }]) => [key, state.value.trim(), unset] as const)
            .filter(([, value, unset]) => value !== unset)
            .map(([key, value]) => [key, value]),
        ),
      read(query) {
        for (const [key, { state, unset, choices }] of entries) {
          const value = query[key]?.[0]?.trim() || unset;
          state.value = !choices || choices.includes(value) ? value : unset;
        }
      },
    },
    options,
  );
}
