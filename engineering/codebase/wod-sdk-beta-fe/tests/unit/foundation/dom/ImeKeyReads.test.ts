import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

/*
 * Safari sends the Enter that confirms an IME conversion after the composition, so `event.isComposing` reads `false`
 * on it. Only `KeyExtensions.isComposing` also knows that key; an `InputEvent` has no key and reads its own flag.
 */

const Root = fileURLToPath(new URL('../../../../src/', import.meta.url));
const BareKeyboardRead = /(?<!KeyExtensions|InputEvent\)|inputEvent)\.isComposing\b/u;
const Owner = 'foundation/dom/KeyExtensions.ts';

it('tests a key for an IME conversion through `KeyExtensions` everywhere', () => {
  const findings = readdirSync(Root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(vue|ts)$/u.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name))
    .flatMap((path) =>
      readFileSync(path, 'utf8')
        .split('\n')
        .flatMap((line, index) =>
          BareKeyboardRead.test(line) && relative(Root, path) !== Owner
            ? [`${relative(Root, path)}:${index + 1} ${line.trim()}`]
            : [],
        ),
    );

  expect(findings).toEqual([]);
});
