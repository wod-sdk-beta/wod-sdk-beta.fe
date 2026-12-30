import {
  createApiClient,
  HttpStatus,
  ReturnUrlExtensions,
  type ApiAntiforgeryOptions,
  type ApiClientOptions,
} from '../foundation/http';
import { joinUrl } from '../foundation/http/JoinUrl';
import { AppErrorFactory, ResultExtensions, type AppError, type Result } from '../foundation/results';
import type { SessionExpiredListener } from './AuthBridge';
import type { AuthResolveContext, AuthStrategy, AuthStrategyHost } from './AuthSession';
import { decodeBffSignOut, decodeBffSession, type BffUser } from './BffSession';
import {
  BffSyncKind,
  connectBffSession,
  type BffRefreshOptions,
  type BffSessionLink,
  type BffSyncOptions,
} from './BffSessionSync';

/** Defines the options for {@link createBffStrategy}. */
export interface CreateBffStrategyOptions {
  /** The route prefix of the BFF's auth endpoints. Default `/api/identity`. */
  readonly prefix?: string;

  /** The origin the auth endpoints live on. Default `''`: the SPA's own origin, the BFF's served shape. */
  readonly baseUrl?: string;

  /** The request header the CSRF token travels in. Default `X-Csrf-Token`. */
  readonly csrfHeaderName?: string;

  /** Sent with every auth request. Default is the browser's `same-origin`. */
  readonly credentials?: RequestCredentials;

  /** Replaces `fetch` — a mocked one in tests. */
  readonly fetch?: typeof globalThis.fetch;

  /** Navigates the page. Default `window.location.assign`; inject to drive the strategy without a DOM. */
  readonly navigate?: (url: string) => void;

  /** Cross-tab sync. Default on, over `BroadcastChannel` with a `storage`-event fallback; `false` turns it off. */
  readonly sync?: BffSyncOptions | false;

  /** Session refresh before `expiresAt` and on focus. Default on; `false` turns it off. */
  readonly refresh?: BffRefreshOptions | false;

  /** The clock refresh scheduling reads. Default `Date.now`. */
  readonly now?: () => number;
}

/** Defines the BFF strategy — an {@link AuthStrategy} plus the pieces the rest of the app wires. */
export interface BffStrategy extends AuthStrategy<BffUser, string | undefined> {
  /** For `createApiClient({ antiforgery })`; the CSRF token is read per request. */
  readonly antiforgery: ApiAntiforgeryOptions;

  /** Reads the current CSRF token; `null` while signed out. */
  readonly getCsrfToken: () => string | null;

  /** Builds `{prefix}/sign-in?returnUrl=…` for a local path; a path that is not local falls back to `/`. */
  readonly signInUrl: (returnUrl?: string) => string;

  /** Sends the person to sign-in from their page; subscribe it with `bridge.subscribeExpired`. */
  readonly redirectToSignIn: SessionExpiredListener;
}

/**
 * Creates the BFF session strategy for an SPA on its BFF's origin, over the BFF's session routes.
 * @remarks Give the app's client {@link BffStrategy.antiforgery} so its writes carry the CSRF token.
 */
export function createBffStrategy(options: CreateBffStrategyOptions = {}): BffStrategy {
  const {
    prefix = '/api/identity',
    baseUrl = '',
    csrfHeaderName = 'X-Csrf-Token',
    sync = {},
    refresh = {},
    now = () => Date.now(),
  } = options;
  const root = prefix.endsWith('/') ? prefix.slice(0, -1) : prefix;

  let csrfToken: string | null = null;
  let generation = 0;
  let link: BffSessionLink | undefined;

  const antiforgery: ApiAntiforgeryOptions = { headerName: csrfHeaderName, getToken: () => csrfToken };
  const clientOptions: ApiClientOptions = {
    baseUrl,
    antiforgery,
    ...(options.credentials !== undefined ? { credentials: options.credentials } : {}),
    ...(options.fetch !== undefined ? { fetch: options.fetch } : {}),
  };
  const client = createApiClient(clientOptions);
  const cancelled = () => ResultExtensions.fail(AppErrorFactory.cancelled());

  const navigate =
    options.navigate ??
    ((url: string) => {
      if (typeof window === 'undefined') {
        throw new Error('createBffStrategy: navigating needs a browser. Pass `navigate` to drive it elsewhere.');
      }
      window.location.assign(url);
    });
  // Joined as the HTTP client joins its paths, so sign-in and the session read share one address.
  const signInRoute = joinUrl(baseUrl, `${root}/sign-in`);
  const signInUrl = (returnUrl: string = ReturnUrlExtensions.current()): string =>
    `${signInRoute}?returnUrl=${encodeURIComponent(ReturnUrlExtensions.isLocal(returnUrl) ? returnUrl : '/')}`;

  return {
    antiforgery,
    getCsrfToken: () => csrfToken,
    signInUrl,
    redirectToSignIn: ({ returnUrl }) => navigate(signInUrl(returnUrl)),

    async resolveUser(context: AuthResolveContext): Promise<Result<BffUser | null, AppError>> {
      const current = ++generation;
      const outcome = await client.get(`${root}/session`, { ...context, decode: decodeBffSession });
      if (current !== generation || context.signal?.aborted) return cancelled();
      if (!outcome.ok) {
        // A BFF answers a signed-out `GET /session` with 200; a 401 from a proxy in front still means signed out.
        if (outcome.failure.status !== HttpStatus.Unauthorized) return outcome;
        csrfToken = null;
        return ResultExtensions.ok(null);
      }
      csrfToken = outcome.value.csrfToken;
      return ResultExtensions.ok(outcome.value.user);
    },

    // Returns void on purpose: the session stays as it is while the browser navigates to the BFF.
    signIn(returnUrl?: string): Result<void, AppError> {
      const target = returnUrl ?? ReturnUrlExtensions.current();
      if (!ReturnUrlExtensions.isLocal(target)) return ResultExtensions.fail(AppErrorFactory.validation());
      if (!options.navigate && typeof window === 'undefined')
        return ResultExtensions.fail(AppErrorFactory.unavailable());
      navigate(signInUrl(target));
      return ResultExtensions.ok(undefined);
    },

    async signOut(context: AuthResolveContext): Promise<Result<void, AppError>> {
      ++generation;
      try {
        // The token is read when the request is sent, so it must outlive the call and clear only afterwards.
        const outcome = await client.post(`${root}/sign-out`, { ...context, decode: decodeBffSignOut });
        if (!outcome.ok) {
          // A 401 means the server session was already gone: signed out either way, with no provider session to end.
          return outcome.failure.status === HttpStatus.Unauthorized ? ResultExtensions.ok(undefined) : outcome;
        }
        navigate(outcome.value.endSessionUrl);
        return ResultExtensions.ok(undefined);
      } finally {
        csrfToken = null;
        // Told after the server answered: a hint sent earlier would let a tab read the session before it ended.
        link?.announce(BffSyncKind.SignedOut);
      }
    },

    onUnauthorized(): void {
      generation += 1;
      csrfToken = null;
      // The session expired, which is not a sign-out: the other tabs expire too.
      link?.announce(BffSyncKind.Expired);
    },

    connect(host: AuthStrategyHost<BffUser>): () => void {
      link?.dispose();
      const own = connectBffSession(host, { sync, refresh, now, getGeneration: () => generation });
      link = own;
      return () => {
        own.dispose();
        if (link === own) link = undefined;
      };
    },
  };
}
