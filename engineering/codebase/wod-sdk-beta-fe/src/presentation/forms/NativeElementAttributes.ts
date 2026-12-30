import type {
  AnchorHTMLAttributes,
  AudioHTMLAttributes,
  BlockquoteHTMLAttributes,
  ButtonHTMLAttributes,
  FieldsetHTMLAttributes,
  FormHTMLAttributes,
  HTMLAttributes,
  ImgHTMLAttributes,
  LabelHTMLAttributes,
  LiHTMLAttributes,
  OlHTMLAttributes,
  SVGAttributes,
  TdHTMLAttributes,
  ThHTMLAttributes,
  TimeHTMLAttributes,
  VideoHTMLAttributes,
} from 'vue';

/* `vue-tsc` builds each name as a member of every component that takes it, in a product too: keep the lists short. */

/** The global attributes typed on every element; `aria-*` stands beside them. */
type GlobalAttribute = 'dir' | 'hidden' | 'id' | 'lang' | 'role' | 'tabindex' | 'title';

/** The listeners typed on every element: mouse, pointer, keyboard and focus. */
type ElementListener =
  | 'onBlur'
  | 'onClick'
  | 'onContextmenu'
  | 'onDblclick'
  | 'onFocus'
  | 'onFocusin'
  | 'onFocusout'
  | 'onKeydown'
  | 'onKeyup'
  | 'onMousedown'
  | 'onMouseenter'
  | 'onMouseleave'
  | 'onPointerdown'
  | 'onPointerenter'
  | 'onPointerleave'
  | 'onPointerup';

/** The listeners a control, a group of controls or a form adds. */
export type NativeControlListeners = Pick<HTMLAttributes, 'onChange' | 'onInput'>;

/** The listeners an audio or video element adds. */
type MediaListener =
  | 'onAbort'
  | 'onCanplay'
  | 'onCanplaythrough'
  | 'onDurationchange'
  | 'onEmptied'
  | 'onEncrypted'
  | 'onEnded'
  | 'onError'
  | 'onLoadeddata'
  | 'onLoadedmetadata'
  | 'onLoadstart'
  | 'onPause'
  | 'onPlay'
  | 'onPlaying'
  | 'onProgress'
  | 'onRatechange'
  | 'onSeeked'
  | 'onSeeking'
  | 'onStalled'
  | 'onSuspend'
  | 'onTimeupdate'
  | 'onVolumechange'
  | 'onWaiting';

/** Any `aria-*` attribute, as one pattern rather than a member for each. */
export interface NativeAriaAttributes {
  [name: `aria-${string}`]: unknown;
}

/** Type-only fallthrough of any element: its global attributes and common listeners. */
export interface NativeElementAttributes
  extends Pick<HTMLAttributes, GlobalAttribute | ElementListener>, NativeAriaAttributes {}

/** A button's fallthrough; `type` stays component-owned. */
export interface NativeButtonAttributes
  extends NativeElementAttributes, Omit<ButtonHTMLAttributes, keyof HTMLAttributes | 'type'> {}

/** A trigger's fallthrough: a button's, whose `disabled` and `value` the component owns. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- one name, so every trigger shares one type.
export interface NativeTriggerAttributes extends Omit<NativeButtonAttributes, 'disabled' | 'value'> {}

/** A link's fallthrough. */
export interface NativeAnchorAttributes
  extends NativeElementAttributes, Omit<AnchorHTMLAttributes, keyof HTMLAttributes> {}

/** An image's fallthrough. */
export interface NativeImageAttributes
  extends
    NativeElementAttributes,
    Pick<HTMLAttributes, 'onError' | 'onLoad'>,
    Omit<ImgHTMLAttributes, keyof HTMLAttributes> {}

/** An audio element's fallthrough. */
export interface NativeAudioAttributes
  extends
    NativeElementAttributes,
    Pick<HTMLAttributes, MediaListener>,
    Omit<AudioHTMLAttributes, keyof HTMLAttributes> {}

/** A video element's fallthrough. */
export interface NativeVideoAttributes
  extends
    NativeElementAttributes,
    Pick<HTMLAttributes, MediaListener>,
    Omit<VideoHTMLAttributes, keyof HTMLAttributes> {}

/** An `svg`'s fallthrough, its presentation attributes included. */
export interface NativeSvgAttributes extends NativeElementAttributes, Omit<SVGAttributes, keyof HTMLAttributes> {}

/** A body cell's fallthrough: the cells it spans and the headers that name it. */
export interface NativeTableCellAttributes
  extends NativeElementAttributes, Pick<TdHTMLAttributes, 'colspan' | 'headers' | 'rowspan'> {}

/** A header cell's fallthrough: a body cell's, its `scope` and its `abbr`. */
export interface NativeTableHeaderCellAttributes
  extends NativeElementAttributes, Pick<ThHTMLAttributes, 'abbr' | 'colspan' | 'headers' | 'rowspan' | 'scope'> {}

/** A list item's fallthrough, its ordinal `value` included. */
export interface NativeListItemAttributes
  extends NativeElementAttributes, Omit<LiHTMLAttributes, keyof HTMLAttributes> {}

/** An ordered list's fallthrough. */
export interface NativeOrderedListAttributes
  extends NativeElementAttributes, Omit<OlHTMLAttributes, keyof HTMLAttributes> {}

/** A `<time>`'s fallthrough. */
export interface NativeTimeAttributes extends NativeElementAttributes, Omit<TimeHTMLAttributes, keyof HTMLAttributes> {}

/** A label's fallthrough. */
export interface NativeLabelAttributes
  extends NativeElementAttributes, Omit<LabelHTMLAttributes, keyof HTMLAttributes> {}

/** A block quote's fallthrough, its `cite` included. */
export interface NativeBlockquoteAttributes
  extends NativeElementAttributes, Omit<BlockquoteHTMLAttributes, keyof HTMLAttributes> {}

/** A fieldset's fallthrough; `disabled` stays component-owned. */
export interface NativeFieldsetAttributes
  extends
    NativeElementAttributes,
    NativeControlListeners,
    Omit<FieldsetHTMLAttributes, keyof HTMLAttributes | 'disabled'> {}

/** A form's fallthrough. */
export interface NativeFormAttributes
  extends
    NativeElementAttributes,
    NativeControlListeners,
    Pick<HTMLAttributes, 'onReset' | 'onSubmit'>,
    Omit<FormHTMLAttributes, keyof HTMLAttributes> {}
