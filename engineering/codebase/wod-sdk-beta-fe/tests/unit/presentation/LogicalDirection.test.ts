import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/*
 * A logical class or property follows the reading direction of the page, a physical one does not. A physical side is
 * right only where the value is a coordinate or the box never mirrors; each such place is in `Allowed` with its reason.
 */

const Root = fileURLToPath(new URL('../../../src/presentation/', import.meta.url));

/** Contains the Tailwind utilities that name a physical side. */
const Utilities = [
  /text-(?:left|right)\b/u,
  /(?:scroll-)?[mp][lr]-(?=\d|\[|\(|\$|auto|px|full)/u,
  /(?:left|right)-(?=\d|\[|\(|\$|auto|px|full)/u,
  /rounded-(?:[lr]|[tb][lr])(?![a-z])/u,
  /border-[lr](?![a-z])/u,
  /(?:float|clear)-(?:left|right)\b/u,
  /origin-(?:(?:top|bottom)-)?(?:left|right)\b/u,
].map((utility) => utility.source);

const Physical: ReadonlyArray<RegExp> = [
  // A utility after any variant, `!` and a minus sign, with its value.
  new RegExp(`(?<![\\w-])-?!?(?:${Utilities.join('|')})[^\\s'"\`]*`, 'gu'),
  // An inline offset given a length.
  /(?<![\w.$-])(?:left|right)\s*:(?=\s*(?:['"`](?:-?\d|calc|var|auto|\$\{)|-?\d|\$\{))/gu,
  // Physical box, alignment and float properties, in CSS text or a style object.
  /(?:margin|padding|border)-(?:left|right)\b|(?:margin|padding|border)(?:Left|Right)\w*(?=\s*[:=])/gu,
  /border(?:Top|Bottom)(?:Left|Right)Radius|border-(?:top|bottom)-(?:left|right)-radius/gu,
  /(?:text-align|textAlign|float|clear)\s*[:=]\s*['"`]?(?:left|right)\b/gu,
  /\.style\.(?:left|right)\b/gu,
];

const Reason = {
  Centred: 'a half offset with a -50% translate centres the box, the same in both directions',
  Anchor: 'the position names a physical corner or edge (`OverlayPosition`)',
  Measured: 'the value is a measured or computed coordinate',
  LeftToRight: 'the box reads left to right in any page',
  Mirrored: 'an `rtl:` class beside it mirrors it',
} as const;

const Allowed: ReadonlyArray<readonly [file: string, tokens: ReadonlyArray<string>, reason: string]> = [
  ['display/marqueeGroup/MarqueeGroup.vue', ['right-0'], Reason.LeftToRight],
  ['display/mediaCard/MediaCard.vue', ['left-1/2'], Reason.Centred],
  ['display/snippetText/SnippetText.variants.ts', ['right-2'], Reason.LeftToRight],
  ['display/snippetText/SnippetText.vue', ['pr-10'], Reason.LeftToRight],
  ['display/tag/Tag.variants.ts', ['left-1/2'], Reason.Centred],
  ['display/timeline/Timeline.variants.ts', ['left-1/2'], Reason.Centred],
  ['feedback/liveCursorIndicator/LiveCursorIndicator.vue', ['left-0'], Reason.Measured],
  ['feedback/toast/Toast.variants.ts', ['left-1/2'], Reason.Centred],
  ['feedback/toast/ToastContent.variants.ts', ['left-1/2'], Reason.Centred],
  ['feedback/toastHost/ToastHostStyles.ts', ['right-(--toast-right-inset)'], Reason.Anchor],
  ['feedback/toastHost/ToastHostStyles.ts', ['left-(--toast-left-inset)', 'left-1/2'], Reason.Anchor],
  ['feedback/toastHost/ToastProgress.vue', ['origin-left', 'origin-right'], Reason.Mirrored],
  ['feedback/undoBar/UndoBar.variants.ts', ['right-4', 'left-4', 'left-1/2'], Reason.Anchor],
  ['forms/CheckedInputStyles.ts', ['left-1/2'], Reason.Centred],
  ['forms/colorArea/ColorArea.vue', ['left:'], Reason.Measured],
  ['forms/colorInput/ColorInput.vue', ['pl-9', 'left-2'], Reason.LeftToRight],
  ['forms/colorSliderInput/ColorSliderInput.vue', ['left:'], Reason.Measured],
  ['forms/colorWheelInput/ColorWheelInput.vue', ['left:'], Reason.Measured],
  ['forms/imageCropEditor/ImageCropEditor.variants.ts', ['-left-1.5', '-right-1.5', 'left-1/2'], Reason.Measured],
  ['forms/imageCropEditor/ImageCropEditor.vue', ['left:'], Reason.Measured],
  ['forms/mentionInput/MentionInput.vue', ['left:'], Reason.Measured],
  ['forms/nodeEditor/NodeEditor.vue', ['origin-top-left', 'left:'], Reason.Measured],
  ['forms/pointInput/PointInput.vue', ['left:'], Reason.Measured],
  ['layout/anchorLayout/AnchorLayout.variants.ts', ['left-1/2'], Reason.Centred],
  ['layout/appFrame/AppFrame.variants.ts', ['left-1/2'], Reason.Centred],
  ['layout/canvasArea/CanvasArea.vue', ['left-0', 'origin-top-left'], Reason.Measured],
  ['nav/contextMenu/ContextMenu.vue', ['left:'], Reason.Measured],
  ['overlays/tourPopover/TourPopoverSpotlight.vue', ['left:', 'right:'], Reason.Measured],
  ['overlays/tourPopover/UseTourPosition.ts', ['left:'], Reason.Measured],
];

/** Blanks the comments, keeping the line count. */
function withoutComments(source: string): string {
  return source.replace(/(?<=^|[\s{(;,=])\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|(?<=^|\s)\/\/.*$/gmu, (comment) =>
    comment.replace(/[^\n]/gu, ''),
  );
}

/** Returns the physical tokens of a source, with their lines. */
function physical(source: string): Array<{ readonly line: number; readonly token: string }> {
  return withoutComments(source)
    .split('\n')
    .flatMap((text, index) =>
      Physical.flatMap((pattern) => [...text.matchAll(pattern)].map((match) => ({ line: index + 1, token: match[0] }))),
    );
}

function sources(directory: string): Array<string> {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.(vue|ts|css)$/u.test(entry.name) ? [path] : [];
  });
}

const found = sources(Root).flatMap((path) =>
  physical(readFileSync(path, 'utf8')).map((hit) => ({ ...hit, file: relative(Root, path) })),
);

const isAllowed = (file: string, token: string): boolean =>
  Allowed.some(([allowedFile, tokens]) => allowedFile === file && tokens.includes(token));

describe('reading direction', () => {
  it('finds physical classes and styles, and passes logical ones and prose', () => {
    const tokens = (source: string): Array<string> => physical(source).map((hit) => hit.token);
    expect(tokens(`'ml-2 sm:-mr-px text-left rounded-l-md border-r pointer-coarse:after:left-1/2'`)).toEqual([
      'ml-2',
      '-mr-px',
      'text-left',
      'rounded-l-md',
      'border-r',
      'left-1/2',
    ]);
    expect(tokens(`{ left: 0, textAlign: 'right', paddingLeft: gap }`)).toEqual([
      'left:',
      'paddingLeft',
      "textAlign: 'right",
    ]);
    expect(tokens(`'ms-2 text-start rounded-lg border-ring start-0 top-right' // right-click`)).toEqual([]);
    expect(tokens(`(left: string, right: number) => ({ left: 'Move node left' })`)).toEqual([]);
  });

  it('keeps every component on logical classes and styles', () => {
    const findings = found.filter((hit) => !isAllowed(hit.file, hit.token));
    expect(findings.map((hit) => `${hit.file}:${hit.line} ${hit.token}`)).toEqual([]);
  });

  it('allows nothing that is no longer there', () => {
    const stale = Allowed.flatMap(([file, tokens]) =>
      tokens
        .filter((token) => !found.some((hit) => hit.file === file && hit.token === token))
        .map((token) => [file, token]),
    );
    expect(stale).toEqual([]);
  });
});
