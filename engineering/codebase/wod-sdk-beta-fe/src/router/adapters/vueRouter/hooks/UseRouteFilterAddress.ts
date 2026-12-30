import { useRouter } from 'vue-router';

import {
  useFilterAddress,
  useTextFilterAddress,
  type FilterAddress,
  type FilterAddressOptions,
  type TextFilter,
} from '../../../hooks/UseFilterAddress';

/** Configures a filter address kept in the app's router. */
export type RouteFilterAddressOptions = Omit<FilterAddressOptions, 'router'>;

/** Keeps a page's filters in the query of the app's router: `useFilterAddress` with `useRouter()`. */
export function useRouteFilterAddress(filters: FilterAddress, options: RouteFilterAddressOptions = {}): void {
  useFilterAddress(filters, { ...options, router: useRouter() });
}

/** Keeps single-text filters in the query of the app's router: `useTextFilterAddress` with `useRouter()`. */
export function useRouteTextFilterAddress(
  filters: Readonly<Record<string, TextFilter>>,
  options: RouteFilterAddressOptions = {},
): void {
  useTextFilterAddress(filters, { ...options, router: useRouter() });
}
