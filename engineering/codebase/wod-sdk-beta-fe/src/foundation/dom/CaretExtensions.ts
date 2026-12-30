/** Defines where a text offset renders inside a field, relative to its border box (px). */
export interface CaretOffset {
  /** The distance below the top edge, the field's own scroll applied. */
  readonly top: number;

  /** The distance past the left edge, the field's own scroll applied. */
  readonly left: number;

  /** The height of the line. */
  readonly height: number;
}

/** @internal The textarea styles that move its text, which the mirror copies. */
const MirroredStyles = [
  'boxSizing',
  'width',
  'fontFamily',
  'fontSize',
  'fontWeight',
  'fontStyle',
  'letterSpacing',
  'lineHeight',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'textTransform',
  'textIndent',
  'tabSize',
  'wordSpacing',
] as const;

/** Extends `HTMLTextAreaElement` with the measure of where its text renders. */
export const CaretExtensions = {
  /** Measures where the character at `offset` renders, through a hidden copy of the field; call it in the browser. */
  offsetOf(textarea: HTMLTextAreaElement, offset: number): CaretOffset {
    const owner = textarea.ownerDocument;
    const style = getComputedStyle(textarea);
    const mirror = owner.createElement('div');
    for (const property of MirroredStyles) mirror.style[property] = style[property];
    Object.assign(mirror.style, {
      position: 'absolute',
      visibility: 'hidden',
      whiteSpace: 'pre-wrap',
      overflowWrap: 'break-word',
      top: '0',
      left: '0',
    });
    mirror.textContent = textarea.value.slice(0, offset);
    const marker = owner.createElement('span');
    marker.textContent = textarea.value.slice(offset) || '.';
    mirror.append(marker);
    owner.body.append(mirror);

    const measured = {
      top: marker.offsetTop - textarea.scrollTop,
      left: marker.offsetLeft - textarea.scrollLeft,
      height: Number.parseFloat(style.lineHeight) || marker.offsetHeight,
    };
    mirror.remove();
    return measured;
  },
} as const;
