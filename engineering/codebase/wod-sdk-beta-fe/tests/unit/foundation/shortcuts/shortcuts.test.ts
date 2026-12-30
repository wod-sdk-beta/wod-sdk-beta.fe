import { describe, expect, it } from 'vitest';
import { formatChordString, matchesChord, Modifier, parseChord } from '@src/foundation/shortcuts';

/*
 * Smoke depth, `unit` project (node). Only the pure chord model — `useHotkeys` binds it to the
 * DOM and belongs to the browser tier.
 *
 * `mod` is the whole reason this file exists: a consumer writes `mod+k` once and it has to
 * resolve to ⌘ on Apple and Ctrl elsewhere. The platform is passed explicitly on every
 * assertion, so the suite reads the same on any machine that runs it.
 */

const APPLE = { isApplePlatform: true };
const OTHER = { isApplePlatform: false };

describe('parseChord', () => {
  it('resolves `mod` per platform', () => {
    expect(parseChord('mod+k', APPLE)).toMatchObject({ key: 'k', meta: true, ctrl: false });
    expect(parseChord('mod+k', OTHER)).toMatchObject({ key: 'k', meta: false, ctrl: true });
  });

  it('reads every modifier token and canonicalizes the main key', () => {
    expect(parseChord('ctrl+alt+shift+K', OTHER)).toMatchObject({
      key: 'k',
      ctrl: true,
      alt: true,
      shift: true,
    });
  });

  it('rejects a chord with no non-modifier key', () => {
    expect(() => parseChord('ctrl+shift', OTHER)).toThrow();
  });

  it('exposes the platform-adaptive token by name', () => {
    expect(Modifier.Mod).toBe('mod');
  });
});

describe('matchesChord', () => {
  const chord = parseChord('mod+k', OTHER);

  it('matches an event carrying exactly the required modifiers', () => {
    expect(matchesChord({ key: 'k', ctrlKey: true, metaKey: false, shiftKey: false, altKey: false }, chord)).toBe(true);
  });

  it('rejects an event missing a required modifier', () => {
    expect(matchesChord({ key: 'k', ctrlKey: false, metaKey: false, shiftKey: false, altKey: false }, chord)).toBe(
      false,
    );
  });

  /* An EXTRA modifier is a different chord — otherwise `Ctrl+Shift+K` would fire the `Ctrl+K`
     handler as well as its own. */
  it('rejects an event carrying an extra modifier', () => {
    expect(matchesChord({ key: 'k', ctrlKey: true, metaKey: false, shiftKey: true, altKey: false }, chord)).toBe(false);
  });

  /* `?` is Shift and `/` on a US keyboard, and `/` itself is Shift and `7` on a German one. */
  it('takes a symbol whichever way the keyboard types it', () => {
    const typed = { ctrlKey: false, metaKey: false, shiftKey: true, altKey: false };
    expect(matchesChord({ ...typed, key: '?' }, parseChord('?', OTHER))).toBe(true);
    expect(matchesChord({ ...typed, key: '/' }, parseChord('/', OTHER))).toBe(true);
    expect(matchesChord({ ...typed, key: '+', ctrlKey: true }, parseChord('mod+plus', OTHER))).toBe(true);
    expect(matchesChord({ ...typed, key: '?', shiftKey: false }, parseChord('shift+?', OTHER))).toBe(false);
    expect(matchesChord({ ...typed, key: '3' }, parseChord('3', OTHER))).toBe(false);
    expect(matchesChord({ ...typed, key: ' ' }, parseChord('space', OTHER))).toBe(false);
  });

  /* Option types another character on a Mac: Option and K give `˚`, so the physical key decides. */
  it('matches an Alt chord by its physical key where Option changed the character', () => {
    const held = { ctrlKey: false, metaKey: false, shiftKey: false, altKey: true };
    expect(matchesChord({ ...held, key: '˚', code: 'KeyK' }, parseChord('alt+k', APPLE))).toBe(true);
    expect(matchesChord({ ...held, key: '¡', code: 'Digit1' }, parseChord('alt+1', APPLE))).toBe(true);
    expect(matchesChord({ ...held, key: '˚', code: 'KeyK' }, parseChord('alt+j', APPLE))).toBe(false);
    /* AZERTY: the key at `KeyQ` types `a`, which is the letter the chord names. */
    expect(matchesChord({ ...held, key: 'a', code: 'KeyQ' }, parseChord('alt+q', OTHER))).toBe(false);
  });
});

describe('formatChordString', () => {
  it('renders the symbol form on Apple and the word form elsewhere', () => {
    expect(formatChordString('mod+k', APPLE)).toBe('⌘K');
    expect(formatChordString('mod+k', OTHER)).toBe('Ctrl+K');
  });
});
