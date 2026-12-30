import { afterEach, describe, expect, it, vi } from 'vitest';
import { localStorageBroker, textStorageBroker } from '@src/foundation/storage';

afterEach(() => {
  localStorage.clear();
});

describe('textStorageBroker', () => {
  it('stores a string bare and reads it back without parsing', () => {
    expect(textStorageBroker.write('theme', 'dark')).toBe(true);
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(textStorageBroker.read<string>('theme')).toBe('dark');
    expect(localStorageBroker.read('theme')).toBeNull();
  });

  it('refuses a value that is not a string and keeps what is stored', () => {
    localStorage.setItem('count', '1');
    expect(textStorageBroker.write('count', 2)).toBe(false);
    expect(textStorageBroker.read('count')).toBe('1');
  });

  it('removes a key and reports another tab write to it', () => {
    const changed = vi.fn();
    const stop = textStorageBroker.subscribe!('theme', changed);
    window.dispatchEvent(new StorageEvent('storage', { key: 'theme', storageArea: localStorage }));
    stop();
    expect(changed).toHaveBeenCalledOnce();
    localStorage.setItem('theme', 'light');
    expect(textStorageBroker.remove('theme')).toBe(true);
    expect(textStorageBroker.read('theme')).toBeNull();
  });
});
