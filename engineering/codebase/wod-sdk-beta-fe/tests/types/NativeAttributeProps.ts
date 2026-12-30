import { Gap } from '@src/foundation/styles';
import type { ButtonGroupProps } from '@src/presentation/actions/buttonGroup';
import type { AudioPlayerProps } from '@src/presentation/display/audioPlayer';
import type { CardLinkProps, CardProps } from '@src/presentation/display/card';
import type { ImagePreviewProps } from '@src/presentation/display/imagePreview';
import type { LabelTextProps } from '@src/presentation/display/labelText';
import type { QuoteTextProps } from '@src/presentation/display/quoteText';
import type { RadiusGlyphProps } from '@src/presentation/display/radiusGlyph';
import type { RelativeTimeProps } from '@src/presentation/display/relativeTime';
import type { TableCellProps, TableHeaderCellProps } from '@src/presentation/display/table';
import type { TimelineItemProps, TimelineProps } from '@src/presentation/display/timeline';
import type { VideoPlayerProps } from '@src/presentation/display/videoPlayer';
import type { ChatComposerInputProps } from '@src/presentation/forms/chatComposerInput';
import type { CheckboxFieldProps } from '@src/presentation/forms/checkboxField';
import type { CheckboxGroupProps } from '@src/presentation/forms/checkboxGroup';
import type { CheckboxInputProps } from '@src/presentation/forms/checkboxInput';
import type { CodeEditorProps } from '@src/presentation/forms/codeEditor';
import type { FilePickerProps } from '@src/presentation/forms/filePicker';
import type { FileUploadPickerProps } from '@src/presentation/forms/fileUploadPicker';
import type { RadioFieldProps } from '@src/presentation/forms/radioField';
import type { SliderInputProps } from '@src/presentation/forms/sliderInput';
import type { SwitchFieldProps } from '@src/presentation/forms/switchField';
import type { TimePickerProps } from '@src/presentation/forms/timePicker';
import type { HStackLayoutProps } from '@src/presentation/layout/hStackLayout';

/* Compiled by vue-tsc: one case per native kind. A component takes the attributes of the element they reach; each
   `@ts-expect-error` marks a name it owns under a prop, or one the element has not, so an unused one means it came
   back. */

const change = (event: Event): void => void event;

// Any element: the global attributes, `aria-*` and the common listeners.
const card: CardProps = { id: 'a', title: 't', role: 'note', tabindex: 0, onClick: change };
const group: ButtonGroupProps = { id: 'a', title: 't' };
const stack: HStackLayoutProps = { id: 'a', title: 't', gap: Gap.Step4 };
const named: CardProps = { 'aria-label': 'a', lang: 'en', dir: 'ltr', hidden: true, onKeydown: change };
// @ts-expect-error each name costs every component a member, so a rarer global attribute is not typed
const rare: CardProps = { accesskey: 'a' };
// @ts-expect-error a rarer listener is not typed either
const wheel: CardProps = { onWheel: change };
// @ts-expect-error `color` is the `tone`
const cardColor: CardProps = { color: 'red' };
// @ts-expect-error an element has no `colspan`
const cardSpan: CardProps = { colspan: 2 };

// Checkbox and radio: what the box submits.
const submitted = { name: 'topics', form: 'editor', autofocus: true, title: 't', onChange: change };
const box: CheckboxInputProps = { ...submitted, value: 'news' };
const boxRow: CheckboxFieldProps = { ...submitted, value: 'news' };
const radioRow: RadioFieldProps = { ...submitted, value: 'news' };
const switchRow: SwitchFieldProps = { ...submitted, value: 'news' };
// @ts-expect-error the type is the control's own
const boxType: CheckboxFieldProps = { type: 'text' };
// @ts-expect-error `checked` is `modelValue`
const boxChecked: CheckboxFieldProps = { checked: true };
// @ts-expect-error `disabled` is `isDisabled`
const boxDisabled: CheckboxFieldProps = { disabled: true };
// @ts-expect-error `required` is `isRequired`
const boxRequired: CheckboxInputProps = { required: true };

// File inputs: what the dialog takes.
const picker: FilePickerProps = { accept: 'application/json', capture: 'user', multiple: true, name: 'file' };
const zone: FileUploadPickerProps = { accept: '.pdf', multiple: true, capture: 'environment', form: 'editor' };
// @ts-expect-error the zone empties its input, so it takes no `name`
const zoneName: FileUploadPickerProps = { name: 'file' };
// @ts-expect-error the type is the control's own
const pickerType: FilePickerProps = { type: 'text' };

// Table cells: the grid they span and the headers they make.
const cell: TableCellProps = { colspan: 2, rowspan: 2, headers: 'h' };
const header: TableHeaderCellProps = { scope: 'row', abbr: 'a', colspan: 2, rowspan: 2, headers: 'h' };
// @ts-expect-error a body cell heads nothing
const cellScope: TableCellProps = { scope: 'row' };

// Buttons: `type` is theirs, and `disabled` is `isDisabled` where they declare it.
const time: TimePickerProps = { id: 'a', title: 't', form: 'editor', autofocus: true, onClick: change };
// @ts-expect-error the type is the control's own
const timeType: TimePickerProps = { type: 'submit' };
// @ts-expect-error `disabled` is `isDisabled`
const timeDisabled: TimePickerProps = { disabled: true };

// A composite control: its root's attributes, and the `form` of its hidden inputs.
const boxes: CheckboxGroupProps = { name: 'topics', form: 'editor', title: 't', onChange: change, onInput: change };

// Text inputs and areas outside the dedicated text controls.
const slider: SliderInputProps = { name: 'level', form: 'editor', list: 'ticks' };
const code: CodeEditorProps = { name: 'source', rows: 4, spellcheck: false };
const composer: ChatComposerInputProps = { action: '/send', method: 'post', novalidate: true };

// Links, images and media.
const link: CardLinkProps = { href: '/a', target: '_blank', rel: 'noopener', download: 'a.pdf' };
const image: ImagePreviewProps = { src: 'a.png', alt: 'A', loading: 'lazy', width: 10, onLoad: change };
const audio: AudioPlayerProps = { src: 'a.mp3', preload: 'none', crossorigin: 'anonymous', onTimeupdate: change };
const video: VideoPlayerProps = { src: 'a.mp4', preload: 'none', playsinline: true, onVolumechange: change };
// @ts-expect-error `autoplay` is `autoPlay`
const audioAutoplay: AudioPlayerProps = { src: 'a.mp3', autoplay: true };

// Elements with a few attributes of their own.
const item: TimelineItemProps = { value: 3 };
const list: TimelineProps = { start: 3, reversed: true };
const stamp: RelativeTimeProps = { value: 0, datetime: '2026-01-01' };
const label: LabelTextProps = { for: 'a' };
const quote: QuoteTextProps = { cite: '/source' };
const glyph: RadiusGlyphProps = { extent: 0.5, id: 'a', viewBox: '0 0 1 1' };

void [
  card,
  group,
  stack,
  named,
  rare,
  wheel,
  cardColor,
  cardSpan,
  box,
  boxRow,
  radioRow,
  switchRow,
  boxType,
  boxChecked,
  boxDisabled,
  boxRequired,
  picker,
  zone,
  zoneName,
  pickerType,
  cell,
  header,
  cellScope,
  time,
  timeType,
  timeDisabled,
  boxes,
  slider,
  code,
  composer,
  link,
  image,
  audio,
  video,
  audioAutoplay,
  item,
  list,
  stamp,
  label,
  quote,
  glyph,
];
