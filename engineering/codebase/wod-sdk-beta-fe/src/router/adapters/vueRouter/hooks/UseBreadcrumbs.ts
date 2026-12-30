import { computed, type ComputedRef } from 'vue';
import { useRoute } from 'vue-router';

import type { CrumbNode } from '../RouteConfig';
import { resolveMatchedPath, toHandle } from '../RouteHandles';

/** Represents one breadcrumb derived from a matched route's `handle.crumb`. */
export interface RouteBreadcrumb {
  /** The breadcrumb label to render. */
  readonly crumb: CrumbNode;

  /** The matched route's resolved pathname — the crumb's link target. */
  readonly pathname: string;

  /** The matched route's stable identity — its `id` (vue-router `name`), else its path pattern. */
  readonly id: string;
}

/** The breadcrumb trail of the matched routes with `handle.crumb`, following the route. */
export function useBreadcrumbs(): ComputedRef<ReadonlyArray<RouteBreadcrumb>> {
  const route = useRoute();

  return computed(() =>
    route.matched.flatMap((record) => {
      const crumb = toHandle(record.meta)?.crumb;
      if (crumb == null) return [];
      return [
        {
          crumb,
          // A matched record holds the path pattern, so params are filled in.
          pathname: resolveMatchedPath(record.path, route.params),
          id: String(record.name ?? record.path),
        },
      ];
    }),
  );
}
