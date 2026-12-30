import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import type * as OAuth from '@src/foundation/oauth';

const ScriptSelector = 'script[src="https://accounts.google.com/gsi/client"]';

let loadGoogleIdentity: typeof OAuth.loadGoogleIdentity;
let provideGoogleIdentity: typeof OAuth.provideGoogleIdentity;

/* The loader caches its client per document, which the files of the dom project share: each test takes a fresh one. */
beforeEach(async () => {
  vi.resetModules();
  ({ loadGoogleIdentity, provideGoogleIdentity } = await import('@src/foundation/oauth'));
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.querySelectorAll(ScriptSelector).forEach((script) => script.remove());
});

describe('Google Identity script tags', () => {
  /** Adds a script tag the way a host page would; its type keeps happy-dom from fetching it. */
  function addHostScript(): HTMLScriptElement {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.type = 'application/json';
    document.head.appendChild(script);
    return script;
  }

  /** Marks every script the loader appends so happy-dom does not fetch it. */
  function keepCreatedScriptsInert(): void {
    const append = document.head.appendChild.bind(document.head);
    vi.spyOn(document.head, 'appendChild').mockImplementation((node) => {
      if (node instanceof HTMLScriptElement) node.type = 'application/json';
      return append(node);
    });
  }

  it('a failed load keeps a script tag the host added', async () => {
    vi.stubGlobal('google', undefined);
    const host = addHostScript();
    const failed = loadGoogleIdentity();
    host.dispatchEvent(new Event('error'));
    await expect(failed).rejects.toThrow('failed to load');
    expect(document.head.contains(host)).toBe(true);
  });

  it('a host script that loads without an accounts.id client is kept', async () => {
    vi.stubGlobal('google', undefined);
    const host = addHostScript();
    const failed = loadGoogleIdentity();
    host.dispatchEvent(new Event('load'));
    await expect(failed).rejects.toThrow('without an accounts.id client');
    expect(document.head.contains(host)).toBe(true);
  });

  it('a host script that never answers is kept after the load timeout', async () => {
    vi.useFakeTimers();
    try {
      vi.stubGlobal('google', undefined);
      const host = addHostScript();
      const failed = loadGoogleIdentity();
      const assertion = expect(failed).rejects.toThrow('failed to load');
      await vi.advanceTimersByTimeAsync(15_000);
      await assertion;
      expect(document.head.contains(host)).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('a script the loader created is removed on failure', async () => {
    vi.stubGlobal('google', undefined);
    keepCreatedScriptsInert();
    const failed = loadGoogleIdentity();
    const created = document.querySelector(ScriptSelector)!;
    created.dispatchEvent(new Event('error'));
    await expect(failed).rejects.toThrow('failed to load');
    expect(document.head.contains(created)).toBe(false);
  });

  it('a script the loader created is removed when it loads without an accounts.id client', async () => {
    vi.stubGlobal('google', undefined);
    keepCreatedScriptsInert();
    const failed = loadGoogleIdentity();
    const created = document.querySelector(ScriptSelector)!;
    created.dispatchEvent(new Event('load'));
    await expect(failed).rejects.toThrow('without an accounts.id client');
    expect(document.head.contains(created)).toBe(false);
  });

  it('nonce is set on the created script', async () => {
    vi.stubGlobal('google', undefined);
    keepCreatedScriptsInert();
    const pending = loadGoogleIdentity({ nonce: 'abc123' });
    const created = document.querySelector<HTMLScriptElement>(ScriptSelector)!;
    expect(created.nonce).toBe('abc123');
    created.dispatchEvent(new Event('error'));
    await expect(pending).rejects.toThrow('failed to load');
  });

  it('no nonce is set when none is given', async () => {
    vi.stubGlobal('google', undefined);
    keepCreatedScriptsInert();
    const pending = loadGoogleIdentity();
    const created = document.querySelector<HTMLScriptElement>(ScriptSelector)!;
    expect(created.nonce || '').toBe('');
    created.dispatchEvent(new Event('error'));
    await expect(pending).rejects.toThrow('failed to load');
  });

  it('the provider passes its nonce to the loader', async () => {
    vi.stubGlobal('google', undefined);
    keepCreatedScriptsInert();
    const wrapper = mount(
      defineComponent({
        setup() {
          provideGoogleIdentity({ clientId: 'id', nonce: 'from-provider', onCredential: vi.fn(), onError: vi.fn() });
          return () => null;
        },
      }),
    );
    await flushPromises();
    const created = document.querySelector<HTMLScriptElement>(ScriptSelector)!;
    expect(created.nonce).toBe('from-provider');
    created.dispatchEvent(new Event('error'));
    await flushPromises();
    wrapper.unmount();
  });

  it('a retry after a failed host tag loads through a script of its own', async () => {
    vi.stubGlobal('google', undefined);
    keepCreatedScriptsInert();
    const host = addHostScript();
    const failed = loadGoogleIdentity();
    host.dispatchEvent(new Event('error'));
    await expect(failed).rejects.toThrow('failed to load');
    const retried = loadGoogleIdentity();
    const scripts = [...document.querySelectorAll(ScriptSelector)];
    expect(scripts).toHaveLength(2);
    const own = scripts.find((script) => script !== host)!;
    const api = { initialize: vi.fn(), renderButton: vi.fn(), prompt: vi.fn(), disableAutoSelect: vi.fn() };
    vi.stubGlobal('google', { accounts: { id: api } });
    own.dispatchEvent(new Event('load'));
    await expect(retried).resolves.toBe(api);
    expect(document.head.contains(host)).toBe(true);
  });
});
