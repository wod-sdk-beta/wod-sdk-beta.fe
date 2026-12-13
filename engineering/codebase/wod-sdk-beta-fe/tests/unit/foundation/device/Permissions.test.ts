import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as device from '@src/foundation/device';
import { PermissionQueryState, queryPermission, subscribeToPermissionChange } from '@src/foundation/device/Permissions';

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubPermissions(query: (descriptor: { name: string }) => Promise<unknown>) {
  vi.stubGlobal('navigator', { permissions: { query } });
}

describe('queryPermission', () => {
  it('reads the Permissions API state from foundation/device', async () => {
    const query = vi.fn(async () => ({ state: 'granted' }));
    stubPermissions(query);
    expect(await queryPermission('geolocation')).toBe(PermissionQueryState.Granted);
    expect(query).toHaveBeenCalledWith({ name: 'geolocation' });
  });

  it('answers unsupported when the name is refused or the state is off-spec', async () => {
    stubPermissions(async () => {
      throw new TypeError('unknown permission name');
    });
    expect(await queryPermission('accelerometer')).toBe(PermissionQueryState.Unsupported);
    stubPermissions(async () => ({ state: 'sideways' }));
    expect(await queryPermission('geolocation')).toBe(PermissionQueryState.Unsupported);
  });

  it('answers unsupported where there is no Permissions API', async () => {
    vi.stubGlobal('navigator', {});
    expect(await queryPermission('geolocation')).toBe(PermissionQueryState.Unsupported);
  });
});

describe('subscribeToPermissionChange', () => {
  it('hears the current state, then every change, and nothing after unsubscribing', async () => {
    const status = new EventTarget() as EventTarget & { state: string };
    status.state = 'prompt';
    stubPermissions(async () => status);
    const heard: string[] = [];
    const stop = subscribeToPermissionChange('geolocation', (state) => heard.push(state));
    await vi.waitFor(() => expect(heard).toEqual(['prompt']));
    status.state = 'granted';
    status.dispatchEvent(new Event('change'));
    expect(heard).toEqual(['prompt', 'granted']);
    stop();
    status.state = 'denied';
    status.dispatchEvent(new Event('change'));
    expect(heard).toEqual(['prompt', 'granted']);
  });
});

describe('the device barrel', () => {
  it('exports the permission reads', () => {
    expect(typeof device.queryPermission).toBe('function');
    expect(typeof device.usePermissionState).toBe('function');
  });
});

describe('permission readers', () => {
  const source = (file: string) => readFileSync(new URL(`../../../../src/foundation/${file}`, import.meta.url), 'utf8');

  it('clipboard and geolocation read permissions through device', () => {
    for (const file of ['clipboard/ClipboardPermission.ts', 'geolocation/GeolocationPermission.ts']) {
      expect(source(file), file).toMatch(/from '\.\.\/device'/);
      expect(source(file), file).not.toMatch(/notifications/);
    }
  });
});
