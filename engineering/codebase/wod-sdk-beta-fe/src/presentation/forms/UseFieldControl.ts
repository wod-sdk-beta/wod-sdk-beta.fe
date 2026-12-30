import { computed, proxyRefs, useAttrs } from 'vue';
import { AriaAttribute, dataAttr } from '../../foundation/dom';
import { useId } from '../../foundation/identifiers';
import { useFormControl, type FormControlContextValue } from '../../foundation/primitives';
import { useRootAttrs } from '../../foundation/styles';
import { InputState } from './InputStyles';
import { isolateFieldWiring, useFieldLocks, useFieldWiring } from './UseFieldWiring';

/** Defines the props {@link useFieldControl} resolves; each flag needs an `undefined` default. */
export interface FieldControlProps {
  readonly id?: string;
  readonly isDisabled?: boolean;
  readonly isReadOnly?: boolean;
  readonly isRequired?: boolean;
  readonly isInvalid?: boolean;
}

/** Defines how a control takes part in the surrounding `Field`. */
export interface FieldControlOptions {
  /** The attributes the control binds itself, beside `class` and `aria-describedby`; the rest pass through. */
  readonly owned?: ReadonlyArray<string>;

  /** Whether the control embeds other controls, which then leave the field's id, name and state to it. */
  readonly isHost?: boolean;

  /** Whether the control's role has no `aria-readonly`, so a rendered `ReadOnlyHint` describes the state. */
  readonly hasReadOnlyHint?: boolean;
}

/** Defines what a control shows and binds. A live-getter object: read fields off it, never destructure. */
export interface FieldControl {
  /** The surrounding field, or `null` outside one and inside a host. */
  readonly field: FormControlContextValue | null;

  readonly id: string | undefined;

  /** The drawn surface: invalid while the control or its field is. */
  readonly state: InputState;

  readonly isDisabled: boolean;

  readonly isReadOnly: boolean;

  /** Whether the value is locked: disabled or read-only. */
  readonly isInactive: boolean;

  readonly isRequired: boolean;

  /** Whether the control or its field is invalid. */
  readonly isInvalid: boolean;

  /** The caller's `aria-label`. */
  readonly ariaLabel: string | undefined;

  /** The caller's `aria-labelledby`, else the field's label unless an `aria-label` names the control. */
  readonly labelledBy: string | undefined;

  /** The label's id for a native field with an id of its own, which the label's `for` does not point at. */
  readonly ownIdLabel: string | undefined;

  /** The ids of the field's messages, the caller's own description and the read-only hint. */
  readonly describedBy: string | undefined;

  /** The id to render a `ReadOnlyHint` with while the control needs one. */
  readonly readOnlyHintId: string | undefined;

  /** The caller's `form`, for the hidden inputs. */
  readonly formId: string | undefined;

  /** The caller's attributes the control does not own. */
  readonly passthroughAttrs: Readonly<Record<string, unknown>>;

  /** Everything above a native text field binds: id, flags, ARIA and the passthrough attributes. */
  readonly inputAttrs: Readonly<Record<string, unknown>>;

  /** Everything a composite control's root binds: `role="group"`, id, name, state and the passthrough attributes. */
  readonly groupAttrs: Readonly<Record<string, unknown>>;
}

const text = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined);

/** Joins id lists into one `aria-*` value, each id once; `undefined` with none. */
export function joinIds(...lists: ReadonlyArray<string | undefined>): string | undefined {
  const ids = new Set(lists.flatMap((list) => list?.split(/\s+/) ?? []));
  ids.delete('');
  return [...ids].join(' ') || undefined;
}

/** Joins the label's id and the content's, to name a button that shows its own value; `undefined` with no label. */
export function nameWithContent(control: Pick<FieldControl, 'labelledBy'>, contentId: string): string | undefined {
  return control.labelledBy ? joinIds(control.labelledBy, contentId) : undefined;
}

/** Resolves the calling control's id, flags, state and ARIA from its props, attributes and surrounding `Field`. */
export function useFieldControl(props: FieldControlProps, options: FieldControlOptions = {}): FieldControl {
  const attrs = useAttrs();
  /* The locks hold for every control inside a field; a host takes the rest of the wiring from the ones it embeds. */
  const around = useFormControl();
  const field = options.isHost ? (useFieldWiring() ?? null) : around;
  if (options.isHost) isolateFieldWiring(around);
  const locks = useFieldLocks(props);
  const hintId = options.hasReadOnlyHint ? useId('read-only') : undefined;
  const { rest: passthroughAttrs } = useRootAttrs(undefined, [AriaAttribute.DescribedBy, ...(options.owned ?? [])]);

  const id = computed(() => props.id ?? field?.id);
  const isDisabled = computed(() => locks.isDisabled);
  const isReadOnly = computed(() => locks.isReadOnly);
  const isRequired = computed(() => props.isRequired ?? field?.isRequired ?? false);
  const isInvalid = computed(() => props.isInvalid ?? field?.isInvalid ?? false);
  const readOnlyHintId = computed(() => (isReadOnly.value && !isDisabled.value ? hintId : undefined));
  const ariaLabel = computed(() => text(attrs[AriaAttribute.Label]));
  const labelledBy = computed(
    () => text(attrs[AriaAttribute.LabelledBy]) ?? (ariaLabel.value ? undefined : field?.labelledBy),
  );
  const ownIdLabel = computed(() => (field && props.id && props.id !== field.id ? labelledBy.value : undefined));
  const describedBy = computed(() =>
    joinIds(field?.describedBy, text(attrs[AriaAttribute.DescribedBy]), readOnlyHintId.value),
  );

  return proxyRefs({
    field,
    id,
    state: computed(() => (isInvalid.value ? InputState.Invalid : InputState.Default)),
    isDisabled,
    isReadOnly,
    isInactive: computed(() => isDisabled.value || isReadOnly.value),
    isRequired,
    isInvalid,
    ariaLabel,
    labelledBy,
    ownIdLabel,
    describedBy,
    readOnlyHintId,
    formId: computed(() => text(attrs.form)),
    passthroughAttrs,
    inputAttrs: computed(() => ({
      id: id.value,
      disabled: isDisabled.value,
      readonly: isReadOnly.value,
      required: isRequired.value,
      [AriaAttribute.Invalid]: isInvalid.value || undefined,
      [AriaAttribute.LabelledBy]: ownIdLabel.value,
      [AriaAttribute.DescribedBy]: describedBy.value,
      ...passthroughAttrs.value,
    })),
    groupAttrs: computed(() => ({
      id: id.value,
      role: 'group',
      [AriaAttribute.LabelledBy]: labelledBy.value,
      [AriaAttribute.DescribedBy]: describedBy.value,
      [AriaAttribute.Disabled]: isDisabled.value || undefined,
      'data-invalid': dataAttr(isInvalid.value),
      'data-readonly': dataAttr(Boolean(readOnlyHintId.value)),
      ...passthroughAttrs.value,
    })),
  });
}
