import {
  inject,
  provide,
  shallowRef,
  type InjectionKey,
  onScopeDispose,
  readonly,
  ref,
  shallowReadonly,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue';

import { onClientReady } from '../dom';

/** The GIS client script, loaded once per document. */
const GoogleIdentityScriptSrc = 'https://accounts.google.com/gsi/client';

/** The longest wait for the script (ms). */
const LoadTimeoutMs = 15_000;

/** Defines the load state of the Google Identity Services client. */
export const GoogleIdentityStatus = {
  /** Refers to no client id: nothing is loaded and the caller renders nothing. */
  Unresolved: 'unresolved',

  /** Refers to the script being in flight. */
  Loading: 'loading',

  /** Refers to an initialized client, able to render a button or raise a prompt. */
  Ready: 'ready',

  /** Refers to a failed load or `initialize`. */
  Failed: 'failed',
} as const;

export type GoogleIdentityStatus = (typeof GoogleIdentityStatus)[keyof typeof GoogleIdentityStatus];

/** Defines the credential GIS hands back after a successful sign-in. */
export interface GoogleCredentialResponse {
  /** The ID token for the backend to verify; absent on a dismissed prompt. */
  readonly credential?: string;

  /** How the credential was picked, in GIS's own words such as `btn`. */
  readonly select_by?: string;
}

// Google's wire contract, kept verbatim: GIS silently ignores a renamed key.

/** Defines how GIS draws its sign-in button. */
export interface GoogleButtonOptions {
  /** The button surface, `outline` by default. */
  readonly theme?: 'outline' | 'filled_blue' | 'filled_black';

  /** The button height, `large` by default. */
  readonly size?: 'large' | 'medium' | 'small';

  /** The label wording. */
  readonly text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';

  /** The button shape. */
  readonly shape?: 'rectangular' | 'pill' | 'circle' | 'square';

  /** The rendered width in px. GIS caps this at 400. */
  readonly width?: number;

  /** The logo placement. */
  readonly logo_alignment?: 'left' | 'center';

  /** The BCP 47 locale of the button text, the browser's by default. */
  readonly locale?: string;
}

/** Defines the part of `window.google.accounts.id` this module calls. */
interface GoogleAccountsId {
  /** Configures the client. */
  initialize(config: Record<string, unknown>): void;
  /** Draws the button into an element. */
  renderButton(target: HTMLElement, options: GoogleButtonOptions): void;
  /** Raises the One Tap prompt. */
  prompt(): void;
  /** Drops the automatic sign-in grant. */
  disableAutoSelect(): void;
}

declare global {
  var google: { accounts?: { id?: GoogleAccountsId } } | undefined;
}

/** One load per document; a failed one is dropped so a later mount can retry. */
const scriptPromises = new WeakMap<Document, Promise<GoogleAccountsId>>();

/** The provider that configured GIS in each document. */
const documentOwners = new WeakMap<Document, symbol>();

/** The host's own tags that failed: an errored script never fires again, so a retry skips it. */
const failedHostScripts = new WeakSet<HTMLScriptElement>();

/** The injection key of the owner. */
const GoogleIdentityKey: InjectionKey<GoogleIdentityApi> = Symbol('google-identity');

/** Defines the options of {@link loadGoogleIdentity}. */
export interface LoadGoogleIdentityOptions {
  /** The CSP nonce of the script the loader creates. */
  readonly nonce?: string;
}

/**
 * Loads the GIS client once and returns its `accounts.id`; a failure is not cached, so a retry loads again.
 *
 * @remarks Rejects without a document; a host's own `<script>` is awaited and never removed.
 */
export function loadGoogleIdentity(options: LoadGoogleIdentityOptions = {}): Promise<GoogleAccountsId> {
  if (typeof document === 'undefined') {
    return Promise.reject(new Error('Google Identity Services needs a document.'));
  }

  const loaded = globalThis.google?.accounts?.id;
  if (loaded) return Promise.resolve(loaded);
  const cached = scriptPromises.get(document);
  if (cached) return cached;

  const ownerDocument = document;
  const scriptPromise = new Promise<GoogleAccountsId>((resolve, reject) => {
    const existing =
      [...document.querySelectorAll<HTMLScriptElement>(`script[src="${GoogleIdentityScriptSrc}"]`)].find(
        (candidate) => !failedHostScripts.has(candidate),
      ) ?? null;
    const script = existing ?? document.createElement('script');
    const discard = (): void => {
      if (existing) failedHostScripts.add(existing);
      else script.remove();
    };

    const cleanup = (): void => {
      clearTimeout(timer);
      script.removeEventListener('load', settle);
      script.removeEventListener('error', fail);
    };
    const fail = (): void => {
      cleanup();
      discard();
      reject(new Error('Google Identity Services failed to load.'));
    };
    const settle = (): void => {
      cleanup();
      const api = globalThis.google?.accounts?.id;
      if (api) resolve(api);
      else {
        discard();
        reject(new Error('Google Identity Services loaded without an accounts.id client.'));
      }
    };

    const timer = setTimeout(fail, LoadTimeoutMs);
    script.addEventListener('load', settle, { once: true });
    script.addEventListener('error', fail, { once: true });

    if (!existing) {
      script.src = GoogleIdentityScriptSrc;
      script.async = true;
      script.defer = true;
      if (options.nonce) script.nonce = options.nonce;
      document.head.appendChild(script);
    }
  });

  scriptPromises.set(ownerDocument, scriptPromise);
  // A rejected load must not stay cached.
  void scriptPromise.catch(() => {
    if (scriptPromises.get(ownerDocument) === scriptPromise) scriptPromises.delete(ownerDocument);
  });

  return scriptPromise;
}

/** Defines the options of {@link provideGoogleIdentity}. */
export interface ProvideGoogleIdentityOptions {
  /** The OAuth client id; without one the status stays `unresolved` and nothing loads. */
  readonly clientId: MaybeRefOrGetter<string | undefined>;

  /** The CSP nonce of the script the loader creates. */
  readonly nonce?: string;

  /** Receives the ID token on a successful sign-in. */
  readonly onCredential: (credential: string, response: GoogleCredentialResponse) => void;

  /** Receives a load or `initialize` failure, after the status is `failed`. */
  readonly onError?: (error: Error) => void;

  /** Lets GIS sign a returning user in without a click; off by default. */
  readonly autoSelect?: MaybeRefOrGetter<boolean | undefined>;

  /** Dismisses the One Tap prompt on an outside click; on by default. */
  readonly cancelOnTapOutside?: MaybeRefOrGetter<boolean | undefined>;
}

/** Defines the handle of {@link useGoogleIdentity}. */
export interface GoogleIdentityApi {
  /** The current load state. */
  readonly status: Readonly<Ref<GoogleIdentityStatus>>;

  /** The load or `initialize` failure, or `null`. */
  readonly error: Readonly<Ref<Error | null>>;

  /** Draws Google's button into an element; nothing before `ready`. */
  readonly renderButton: (target: HTMLElement, options?: GoogleButtonOptions) => void;

  /** Raises the One Tap prompt; nothing before `ready`. */
  readonly prompt: () => void;

  /** Clears the automatic sign-in grant; call it on sign-out. */
  readonly disableAutoSelect: () => void;
}

/**
 * Provides the one Google Identity owner of the app: it loads GIS, initializes it and hands over the ID token.
 *
 * @param options The client id as a ref or getter, re-initialized when it changes, and the callbacks.
 * @remarks Renders nothing and calls no backend; verifying the token is the app's.
 */
export function provideGoogleIdentity(options: ProvideGoogleIdentityOptions): GoogleIdentityApi {
  const status = ref<GoogleIdentityStatus>(GoogleIdentityStatus.Unresolved);
  const error = ref<Error | null>(null);
  const client = shallowRef<GoogleAccountsId | null>(null);
  const owner = Symbol('google-owner');
  let ownerDocument: Document | undefined;

  let disposed = false;
  let generation = 0;

  function fail(cause: Error): void {
    if (disposed) return;
    client.value = null;
    error.value = cause;
    status.value = GoogleIdentityStatus.Failed;
    options.onError?.(cause);
  }

  async function initialize(clientId: string | undefined): Promise<void> {
    const current = ++generation;
    ownerDocument = document;
    const activeOwner = documentOwners.get(ownerDocument);
    if (activeOwner && activeOwner !== owner) {
      fail(new Error('Google Identity already has an app-level owner in this document.'));
      return;
    }
    documentOwners.set(ownerDocument, owner);
    const isCurrent = (): boolean => !disposed && current === generation && toValue(options.clientId) === clientId;
    client.value = null;
    if (!clientId) {
      client.value = null;
      error.value = null;
      status.value = GoogleIdentityStatus.Unresolved;
      return;
    }

    status.value = GoogleIdentityStatus.Loading;
    error.value = null;

    try {
      const api = await loadGoogleIdentity(options.nonce ? { nonce: options.nonce } : {});

      // The client id may have changed, or the scope ended, while the script loaded.
      if (!isCurrent()) return;

      api.initialize({
        client_id: clientId,
        callback: (response: GoogleCredentialResponse) => {
          if (isCurrent() && response.credential) options.onCredential(response.credential, response);
        },
        auto_select: toValue(options.autoSelect) ?? false,
        cancel_on_tap_outside: toValue(options.cancelOnTapOutside) ?? true,
      });

      client.value = api;
      status.value = GoogleIdentityStatus.Ready;
    } catch (cause) {
      if (isCurrent()) fail(cause instanceof Error ? cause : new Error('Google Identity Services failed to load.'));
    }
  }

  // Client only: `initialize` needs `document`. A component waits for mount, an `effectScope` does not.
  onClientReady(() => {
    watch(
      // One source each: a getter that re-runs with the same value must not initialize again.
      [() => toValue(options.clientId), () => toValue(options.autoSelect), () => toValue(options.cancelOnTapOutside)],
      ([clientId]) => void initialize(clientId),
      { immediate: true, flush: 'sync' },
    );
  });

  onScopeDispose(() => {
    disposed = true;
    generation += 1;
    if (ownerDocument && documentOwners.get(ownerDocument) === owner) documentOwners.delete(ownerDocument);
    client.value = null;
  });

  const handle: GoogleIdentityApi = {
    status: readonly(status),
    error: shallowReadonly(error),
    renderButton: (target, buttonOptions) => client.value?.renderButton(target, buttonOptions ?? {}),
    prompt: () => client.value?.prompt(),
    disableAutoSelect: () => client.value?.disableAutoSelect(),
  };
  provide(GoogleIdentityKey, handle);
  return handle;
}

/** Returns the owner an ancestor provided; it throws without one. */
export function useGoogleIdentity(): GoogleIdentityApi {
  const owner = inject(GoogleIdentityKey, null);
  if (!owner) throw new Error('useGoogleIdentity requires provideGoogleIdentity in an ancestor.');
  return owner;
}
