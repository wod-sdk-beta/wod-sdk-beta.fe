<script lang="ts">
import type { NativeHostAttributes } from '../NativeControlAttributes';

/** Defines a postal address. */
export interface Address {
  /** The ISO 3166-1 alpha-2 code, uppercase, or `XX` for a country outside the list. */
  readonly country: string;
  readonly line1: string;
  readonly line2?: string;
  readonly city: string;

  /** The region's code where the country's regions are listed, else the typed name. */
  readonly region: string;
  readonly postalCode: string;
}

/** Defines props for the address editor. */
export interface AddressEditorProps extends /* @vue-ignore */ NativeHostAttributes {
  /** The address, controlled. The `v-model` binding target. */
  readonly modelValue?: Address;

  /** The initial address when uncontrolled. Default an empty one in the United States. */
  readonly defaultValue?: Address;

  /** Disables every part. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the address but blocks changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** Whether the city, region and postal code stack in one column instead of three. Default `false`. */
  readonly isCompact?: boolean;

  /** The prefix the form submits each part under: `{name}.line1` and so on. */
  readonly name?: string;

  /** The root's id. Default the surrounding field's. */
  readonly id?: string;
}

const EmptyAddress: Address = { country: 'US', line1: '', city: '', region: '', postalCode: '' };

/** The length of a listed region's code. */
const RegionCodeLength = 2;

/** Contains the parts in the order a form submits them. */
const Parts: ReadonlyArray<keyof Address> = ['country', 'line1', 'line2', 'city', 'region', 'postalCode'];
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { RegionCodes, useLocale } from '../../../foundation/i18n';
import { useControlled } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import { CountryPickerExtensions, type CountryOption } from '../countryPicker/CountryPickerExtensions';
import CountryPickerOptions from '../countryPicker/CountryPickerOptions.vue';
import Field from '../field/Field.vue';
import HiddenFormInput from '../HiddenFormInput.vue';
import SelectPicker from '../selectPicker/SelectPicker.vue';
import SelectPickerContent from '../selectPicker/SelectPickerContent.vue';
import SelectPickerTrigger from '../selectPicker/SelectPickerTrigger.vue';
import TextInput from '../textInput/TextInput.vue';
import { useFieldControl } from '../UseFieldControl';
import { isolateFieldWiring } from '../UseFieldWiring';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { AddressAutofillExtensions } from './AddressAutofillExtensions';
import { addressFormatOf, OtherCountry } from './AddressFormats';
import AutofillInput from './AutofillInput.vue';

/** Renders the parts of a postal address, whose region and postal code follow the country. */
defineOptions({ name: 'AddressEditor', inheritAttrs: false });

const props = withDefaults(defineProps<AddressEditorProps>(), {
  isDisabled: undefined,
  isReadOnly: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader edits a part. The `v-model` half. */
  'update:modelValue': [address: Address];
}>();

const locale = useLocale();
const el = useTemplateRef<HTMLDivElement>('el');
const formInput = useTemplateRef<FormElementHandle>('formInput');

/* The group is the field's control; each part has a label of its own and takes only the locks. */
const control = useFieldControl(props, { owned: ['form'], isHost: true });
isolateFieldWiring(control);
const { classes } = useRootAttrs(() => 'flex flex-col gap-3');

const controlled = useControlled<Address>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? EmptyAddress,
  onChange: (next) => {
    emit('update:modelValue', next);
  },
});
const address = controlled.value;
const formResetRevision = useNativeFormReset(formInput, controlled.reset);

/** The countries by name in the language of the page, then the one for a country outside the list. */
const countryOptions = computed<ReadonlyArray<CountryOption>>(() => {
  const language = locale.locale.value;
  const other = locale.t('AddressEditor.other', undefined, 'Other');
  return [
    ...CountryPickerExtensions.toSortedOptions(RegionCodes, language),
    { value: OtherCountry, label: other, name: other, flag: '' },
  ];
});

const format = computed(() => addressFormatOf(address.value.country));
/* A country's own message, else the message every country shares; without either, its own English word. */
const regionLabel = computed(() => {
  const shared = locale.t('AddressEditor.region', undefined, format.value.regionLabel ?? 'Region');
  return locale.t(`AddressRegion.${address.value.country}`, undefined, shared);
});
const postalLabel = computed(() => {
  const shared = locale.t('AddressEditor.postalCode', undefined, format.value.postalLabel ?? 'Postal code');
  return locale.t(`AddressPostalCode.${address.value.country}`, undefined, shared);
});
const regionOptions = computed(() => format.value.regions?.map((region) => ({ value: region, label: region })));

function update(patch: Partial<Address>): void {
  if (!control.isInactive) controlled.setValue({ ...address.value, ...patch });
}

/** Changes the country, whose regions are other ones; the current one again changes nothing. */
function setCountry(country: string | null | undefined): void {
  if (country && country !== address.value.country) update({ country, region: '' });
}

/** Takes the country a browser fills in, by its code or by its name in the page's language, the reader's or English. */
function fillCountry(text: string): void {
  setCountry(AddressAutofillExtensions.countryOf(text, [locale.locale.value, ...navigator.languages, 'en']));
}

/** Takes the region a browser fills in, when the country lists it. */
function fillRegion(text: string): void {
  const region = AddressAutofillExtensions.regionOf(text, format.value.regions ?? []);
  if (region && region !== address.value.region) update({ region });
}

/** The rendered root. */
defineExpose({ el });
</script>

<template>
  <div :key="formResetRevision" ref="el" v-bind="control.groupAttrs" :class="classes">
    <Field :label="locale.t('AddressEditor.country', undefined, 'Country')">
      <SelectPicker
        :model-value="address.country || null"
        :options="countryOptions"
        :placeholder="locale.t('CountryPicker.placeholder', undefined, 'Select a country')"
        @update:model-value="setCountry"
      >
        <SelectPickerTrigger />
        <SelectPickerContent
          is-searchable
          :search-placeholder="locale.t('CountryPicker.searchPlaceholder', undefined, 'Search countries…')"
          :no-results-label="locale.t('CountryPicker.noResultsLabel', undefined, 'No countries found')"
        >
          <CountryPickerOptions :options="countryOptions" :preferred-count="0" />
        </SelectPickerContent>
      </SelectPicker>
      <AutofillInput autocomplete="country" :is-disabled="control.isInactive" @fill="fillCountry" />
    </Field>
    <Field :label="locale.t('AddressEditor.addressLine1', undefined, 'Address line 1')">
      <TextInput
        :model-value="address.line1"
        autocomplete="address-line1"
        @update:model-value="update({ line1: $event })"
      />
    </Field>
    <Field>
      <template #label>
        {{ locale.t('AddressEditor.addressLine2', undefined, 'Address line 2') }}
        <span class="text-[10px] text-muted-foreground">
          {{ locale.t('AddressEditor.optional', undefined, '(optional)') }}
        </span>
      </template>
      <TextInput
        :model-value="address.line2 ?? ''"
        autocomplete="address-line2"
        @update:model-value="update({ line2: $event })"
      />
    </Field>
    <div :class="['grid gap-3', props.isCompact ? 'grid-cols-1' : 'grid-cols-3']">
      <Field :label="locale.t('AddressEditor.city', undefined, 'City')">
        <TextInput
          :model-value="address.city"
          autocomplete="address-level2"
          @update:model-value="update({ city: $event })"
        />
      </Field>
      <Field :label="regionLabel">
        <template v-if="regionOptions">
          <SelectPicker
            :options="regionOptions"
            :model-value="address.region || null"
            :get-option-label="(region: string) => region"
            placeholder="—"
            is-clearable
            @update:model-value="update({ region: $event ?? '' })"
          />
          <AutofillInput
            autocomplete="address-level1"
            :max-length="RegionCodeLength"
            :is-disabled="control.isInactive"
            @fill="fillRegion"
          />
        </template>
        <TextInput
          v-else
          :model-value="address.region"
          autocomplete="address-level1"
          @update:model-value="update({ region: $event })"
        />
      </Field>
      <Field :label="postalLabel">
        <TextInput
          :model-value="address.postalCode"
          autocomplete="postal-code"
          @update:model-value="update({ postalCode: $event })"
        />
      </Field>
    </div>
    <template v-if="props.name">
      <HiddenFormInput
        v-for="part in Parts"
        :key="part"
        :control="control"
        :name="`${props.name}.${part}`"
        :value="address[part] ?? ''"
      />
    </template>
    <HiddenFormInput ref="formInput" :control="control" :value="null" />
  </div>
</template>
