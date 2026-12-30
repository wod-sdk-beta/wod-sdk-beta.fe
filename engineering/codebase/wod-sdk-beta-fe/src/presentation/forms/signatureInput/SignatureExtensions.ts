import { NumberExtensions } from '../../../foundation/numbers/NumberExtensions';

/** Defines one sampled pen position, in CSS pixels from the pad's top-left corner. */
export interface SignaturePoint {
  readonly x: number;
  readonly y: number;
}

/** Defines one pen stroke: the positions sampled from a press to its release. */
export type SignatureStroke = ReadonlyArray<SignaturePoint>;

/** Defines the ink a signature is drawn in. */
export interface SignatureInk {
  /** Any CSS color. */
  readonly color: string;

  /** The stroke width in CSS pixels. */
  readonly penWidth: number;
}

const coordinate = (value: number): number => NumberExtensions.round(value, 1);

/** Extends pen strokes with their SVG and canvas renderings. */
export const SignatureExtensions = {
  /** Writes strokes as an SVG data URL, sized to the pad's box, else to the ink. A dot is a zero-length line. */
  toSvg(
    strokes: ReadonlyArray<SignatureStroke>,
    ink: SignatureInk,
    box?: { readonly width: number; readonly height: number },
  ): string {
    const points = strokes.flat();
    const width = Math.ceil(box?.width || Math.max(...points.map((point) => point.x)) + ink.penWidth);
    const height = Math.ceil(box?.height || Math.max(...points.map((point) => point.y)) + ink.penWidth);
    const paths = strokes
      .map(([first, ...others]) => {
        if (!first) return '';
        const tail = (others.length > 0 ? others : [first]).map(
          (point) => `L${coordinate(point.x)} ${coordinate(point.y)}`,
        );
        return `<path d="M${coordinate(first.x)} ${coordinate(first.y)} ${tail.join(' ')}"/>`;
      })
      .join('');
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" ` +
      `height="${height}"><g fill="none" stroke="${ink.color}" stroke-width="${ink.penWidth}" ` +
      `stroke-linecap="round" stroke-linejoin="round">${paths}</g></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  },

  /** Draws one stroke in the given ink: a dot for a single sample, else a round-jointed polyline. */
  drawStroke(context: CanvasRenderingContext2D, stroke: SignatureStroke, ink: SignatureInk): void {
    const [first, ...others] = stroke;
    if (!first) return;
    context.strokeStyle = ink.color;
    context.fillStyle = ink.color;
    context.lineWidth = ink.penWidth;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.beginPath();
    if (others.length === 0) {
      context.arc(first.x, first.y, ink.penWidth / 2, 0, Math.PI * 2);
      context.fill();
      return;
    }
    context.moveTo(first.x, first.y);
    for (const point of others) context.lineTo(point.x, point.y);
    context.stroke();
  },
} as const;
