import type { IHasItems, TokenPage } from '../foundation/http';

// Paging helpers over the `foundation/http` `Page` and `TokenPage` contracts.

/** Extends the `foundation/http` page contracts for the paging hooks (`getNextPageParam` / `mapPage`). */
export const PageExtensions = {
  /** A `getNextPageParam` for `TokenPage` pages; an absent token stops paging. */
  byPageToken<TItem, TToken = string>(): (lastPage: TokenPage<TItem, TToken>) => TToken | undefined {
    return (lastPage) => lastPage.nextPageToken;
  },

  /** A `mapPage` that reads the items of any `IHasItems` page. */
  pageItems<T>(page: IHasItems<T>): ReadonlyArray<T> {
    return page.items;
  },
} as const;
