<script lang="ts">
import type { IconAdapter } from '../../../foundation/icons';
import {
  Bell,
  Bookmark,
  Calendar,
  Camera,
  Check,
  ChevronDown,
  Clock,
  Cloud,
  Code,
  Coffee,
  Compass,
  Download,
  Edit,
  ExternalLink,
  Eye,
  File,
  Folder,
  Globe,
  Heart,
  Home,
  Image,
  Inbox,
  Info,
  Layers,
  Lightbulb,
  Link2,
  Lock,
  Mail,
  Map,
  MessageCircle,
  Mic,
  Moon,
  Music,
  Paperclip,
  Pencil,
  Phone,
  Pin,
  Play,
  Plus,
  Search,
  Send,
  Settings,
  Share2,
  ShoppingCart,
  Star,
  Sun,
  Tag,
  Trash,
  Upload,
  User,
  Video,
  Wallet,
  Zap,
} from 'lucide-vue-next';
import type { NativeHostAttributes } from '../NativeControlAttributes';

/** Contains the icons the picker offers on its own, by the name it emits. */
const BuiltInIcons: Readonly<Record<string, IconAdapter>> = {
  bell: Bell,
  bookmark: Bookmark,
  calendar: Calendar,
  camera: Camera,
  check: Check,
  'chevron-down': ChevronDown,
  clock: Clock,
  cloud: Cloud,
  code: Code,
  coffee: Coffee,
  compass: Compass,
  download: Download,
  edit: Edit,
  'external-link': ExternalLink,
  eye: Eye,
  file: File,
  folder: Folder,
  globe: Globe,
  heart: Heart,
  home: Home,
  image: Image,
  inbox: Inbox,
  info: Info,
  layers: Layers,
  lightbulb: Lightbulb,
  link: Link2,
  lock: Lock,
  mail: Mail,
  map: Map,
  message: MessageCircle,
  mic: Mic,
  moon: Moon,
  music: Music,
  paperclip: Paperclip,
  pencil: Pencil,
  phone: Phone,
  pin: Pin,
  play: Play,
  plus: Plus,
  search: Search,
  send: Send,
  settings: Settings,
  share: Share2,
  cart: ShoppingCart,
  star: Star,
  sun: Sun,
  tag: Tag,
  trash: Trash,
  upload: Upload,
  user: User,
  video: Video,
  wallet: Wallet,
  zap: Zap,
};

/** Defines props for the icon picker. */
export interface IconPickerProps extends /* @vue-ignore */ NativeHostAttributes {
  /** The picked icon's name, controlled. The `v-model` binding target. */
  readonly modelValue?: string;

  /** The initial name when uncontrolled. */
  readonly defaultValue?: string;

  /** The icons to offer, by the name the picker emits. Default a set of about fifty lucide icons. */
  readonly icons?: Readonly<Record<string, IconAdapter>>;

  /** The number of columns of the grid. Default `8`. */
  readonly columns?: number;

  /** The size of a glyph, in px. Default `20`. */
  readonly size?: number;

  /** The size of an icon's button, in px. Default `36`. */
  readonly iconButtonSize?: number;

  /** The search box's placeholder and accessible name. Default `"Search icons…"`, localized. */
  readonly searchPlaceholder?: string;

  /** The disabled state. Falls back to the surrounding field's state. */
  readonly isDisabled?: boolean;

  /** Prevents changes while keeping the value submitted. Falls back to the surrounding field's state. */
  readonly isReadOnly?: boolean;

  /** The invalid state. Falls back to the surrounding field's state. */
  readonly isInvalid?: boolean;

  /** The hidden input name submitted with the form. */
  readonly name?: string;

  /** The id of the group of icons. Auto-filled from `Field` context when omitted. */
  readonly id?: string;
}
</script>

<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue';
import { ButtonType } from '../../../foundation/dom';
import { useLocale, useLocaleDefaults } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { useControlled } from '../../../foundation/state';
import { FocusRing, Size, cn, useRootAttrs } from '../../../foundation/styles';
import HiddenFormInput from '../HiddenFormInput.vue';
import { OptionSearchExtensions } from '../OptionSearchExtensions';
import type { PickerOption } from '../PickerOption';
import ReadOnlyHint from '../ReadOnlyHint.vue';
import SearchInput from '../searchInput/SearchInput.vue';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';

/** Renders a searchable grid of icons to pick one from by name. */
defineOptions({ name: 'IconPicker', inheritAttrs: false });

const componentProps = withDefaults(defineProps<IconPickerProps>(), {
  icons: () => BuiltInIcons,
  columns: 8,
  size: 20,
  iconButtonSize: 36,
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
  isInvalid: undefined,
});
const props = useLocaleDefaults(componentProps, 'IconPicker', { searchPlaceholder: 'Search icons…' });

const emit = defineEmits<{
  /** Fires when the reader picks an icon, with its name: the `v-model` half. */
  'update:modelValue': [name: string];
}>();

const control = useFieldControl(props, { owned: ['form'], isHost: true, hasReadOnlyHint: true });
const locale = useLocale();

const { classes } = useRootAttrs(() => [
  'flex flex-col gap-2 rounded-md border border-border bg-card p-3 text-card-foreground shadow-sm',
  'readonly:bg-muted readonly:text-muted-foreground',
]);

const controlled = useControlled<string>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? '',
  onChange: (next) => emit('update:modelValue', next),
});
const picked = controlled.value;

const query = shallowRef('');
const options = computed<ReadonlyArray<PickerOption<string>>>(() =>
  Object.entries(props.icons).map(([name, icon]) => ({ value: name, label: name, icon })),
);
const matches = computed(() => OptionSearchExtensions.filter(options.value, query.value, locale.locale.value));

function pick(name: string): void {
  if (!control.isInactive) controlled.setValue(name);
}

/** Whether the icons stay in reach but do not react. */
const isLocked = computed(() => control.readOnlyHintId !== undefined);

const buttonClass = (name: string): string =>
  cn(
    'inline-flex items-center justify-center rounded-md border border-transparent text-muted-foreground',
    'transition-colors hover:bg-muted active:bg-muted hover:text-foreground active:text-foreground',
    FocusRing.Ring,
    isLocked.value && 'cursor-default hover:bg-transparent active:bg-transparent',
    isLocked.value && 'hover:text-muted-foreground active:text-muted-foreground',
    isLocked.value && 'focus-visible:ring-1 focus-visible:ring-muted-foreground',
    picked.value === name && 'border-primary bg-primary text-primary-foreground hover:bg-primary active:bg-primary',
    picked.value === name && isLocked.value && 'hover:text-primary-foreground active:text-primary-foreground',
  );

const root = useTemplateRef<HTMLDivElement>('root');

/** The rendered panel. */
defineExpose({ el: root });

const formInput = useTemplateRef<FormElementHandle>('formInput');
const formResetRevision = useNativeFormReset(formInput, controlled.reset);
</script>

<template>
  <div
    :key="formResetRevision"
    ref="root"
    :data-readonly="isLocked || undefined"
    :class="classes"
    v-bind="control.passthroughAttrs"
  >
    <!-- A search changes nothing, so a read-only picker keeps it. -->
    <SearchInput
      v-model="query"
      :size="Size.Sm"
      :aria-label="props.searchPlaceholder"
      :placeholder="props.searchPlaceholder"
      :is-disabled="control.isDisabled"
      :is-read-only="false"
    />
    <!-- A group of buttons, not an ARIA grid: the arrows do not walk it in two directions. -->
    <div
      role="group"
      :id="control.id"
      :aria-label="control.labelledBy ? undefined : locale.t('IconPicker.icons', undefined, 'Icons')"
      :aria-labelledby="control.labelledBy"
      :aria-describedby="control.describedBy"
      :data-invalid="control.isInvalid || undefined"
      class="grid max-h-60 gap-1 overflow-y-auto"
      :style="{ gridTemplateColumns: `repeat(${props.columns}, ${props.iconButtonSize}px)` }"
    >
      <button
        v-for="option in matches"
        :key="option.value"
        :type="ButtonType.Button"
        :aria-pressed="picked === option.value"
        :aria-label="String(option.label)"
        :disabled="control.isDisabled"
        :style="{ width: `${props.iconButtonSize}px`, height: `${props.iconButtonSize}px` }"
        :class="buttonClass(option.value)"
        @click="pick(option.value)"
      >
        <Icon v-if="option.icon" :icon="option.icon" :size="props.size" />
      </button>
      <div v-if="matches.length === 0" class="col-span-full px-2 py-6 text-center text-xs text-muted-foreground">
        {{ locale.t('IconPicker.noIconsMatch', undefined, 'No icons match.') }}
      </div>
    </div>
    <ReadOnlyHint v-if="control.readOnlyHintId" :id="control.readOnlyHintId" />
    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="picked" />
  </div>
</template>
