// The headless session client over the WoD identity baseline, with no UI and no peer dependency.

// Session model + provider
export {
  AuthStatus,
  SignedOutAction,
  type AuthSession,
  type AuthResolveContext,
  type AuthRevalidateOptions,
  type AuthStrategy,
  type AuthStrategyHost,
} from './AuthSession';
export { default as AuthProvider, type AuthProviderProps } from './providers/AuthProvider.vue';
export { useAuth, type AuthApi } from './providers/AuthContext';

// Non-Vue seams — api-client 401s in, router-guard reads out
export {
  createAuthBridge,
  type AuthBridge,
  type AuthBridgeOptions,
  type AuthBridgeOwner,
  type UnauthorizedListener,
  type SessionListener,
  type SessionExpiry,
  type SessionExpiredListener,
} from './AuthBridge';

// Google sign-in lives in `foundation/oauth`; pass its credential to `signIn`.

// Strategies
export {
  createCookieStrategy,
  type CreateCookieStrategyOptions,
  type CookieAuthClient,
  type CookieSignInContext,
} from './CookieStrategy';
export {
  createBearerStrategy,
  type CreateBearerStrategyOptions,
  type BearerStrategy,
  type BearerCredentials,
} from './BearerStrategy';
export { createRedirectStrategy, type CreateRedirectStrategyOptions } from './RedirectStrategy';
export { createMemoryTokenStorage, type TokenStorage } from './TokenStorage';
export { createBffStrategy, type BffStrategy, type CreateBffStrategyOptions } from './BffStrategy';
export {
  BffSessionExtensions,
  decodeBffSession,
  decodeBffSignOut,
  type BffUser,
  type BffPerson,
  type BffOrganization,
  type BffSessionSnapshot,
  type BffSignOut,
} from './BffSession';
export { BffSyncKind, type BffSyncMessage, type BffSyncOptions, type BffRefreshOptions } from './BffSessionSync';
export { useBffAuth, type BffAuthApi } from './UseBffAuth';
