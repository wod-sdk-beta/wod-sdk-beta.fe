import { Shape, Tone } from '@src/foundation/styles';
import type { ChatComposerInputProps } from '@src/presentation/forms/chatComposerInput';
import type { MaskedInputProps } from '@src/presentation/forms/maskedInput';
import type { PasswordInputProps } from '@src/presentation/forms/passwordInput';
import type { PinInputProps } from '@src/presentation/forms/pinInput';
import { SubmitTrigger } from '@src/presentation/forms/chatComposerInput';
import type { SearchInputShape } from '@src/presentation/forms/searchInput';
import type { SearchInputProps } from '@src/presentation/forms/searchInput';
import type { TagsInputProps } from '@src/presentation/forms/tagsInput';
import type { TextAreaInputProps } from '@src/presentation/forms/textAreaInput';
import type { TextInputProps } from '@src/presentation/forms/textInput';

/* Compiled by vue-tsc: the text controls' API. Each `@ts-expect-error` marks an API the SDK dropped or renamed; an
   unused directive means the old API compiles again. */

// The invalid surface is `isInvalid`; `state` is gone.
const invalid: TextInputProps & TextAreaInputProps & SearchInputProps & PasswordInputProps = { isInvalid: true };
const invalidMasked: MaskedInputProps = { mask: '##', isInvalid: true };

// @ts-expect-error `state` was replaced by `isInvalid`
const state: TextInputProps = { state: 'invalid' };

// `autocomplete` has one spelling.
// @ts-expect-error `autoComplete` was removed
const autoComplete: PasswordInputProps = { autoComplete: 'new-password' };

// The text controls take text.
// @ts-expect-error a search query is a string
const searchNumber: SearchInputProps = { modelValue: 1 };

// @ts-expect-error a password is a string
const passwordNumber: PasswordInputProps = { defaultValue: 1 };

// @ts-expect-error a text area holds a string
const textAreaNumber: TextAreaInputProps = { modelValue: 1 };

// The search shape is one of two `Shape` members; `SearchInputShape` is a type with no members of its own.
// @ts-expect-error the members are `Shape.Default` and `Shape.Pill`
const oldShape = SearchInputShape.Pill;
const pill: SearchInputProps = { shape: Shape.Pill };

// @ts-expect-error a search field has no square shape
const square: SearchInputProps = { shape: Shape.Square };

// A PIN cell takes a control size.
// @ts-expect-error `xs` is not a cell size
const pinSize: PinInputProps = { size: 'xs' };

// Tags take a `Tone`.
const tagTone: TagsInputProps = { tagVariant: Tone.Success };

// The send button is turned off, not hidden.
const noSend: ChatComposerInputProps = { showSendButton: false, submitOn: SubmitTrigger.ModEnter, isReadOnly: true };

// @ts-expect-error `isSendButtonHidden` became `showSendButton`
const hiddenSend: ChatComposerInputProps = { isSendButtonHidden: true };

const modEnter: 'modEnter' = SubmitTrigger.ModEnter;

export {
  autoComplete,
  hiddenSend,
  invalid,
  invalidMasked,
  modEnter,
  noSend,
  oldShape,
  passwordNumber,
  pill,
  pinSize,
  searchNumber,
  square,
  state,
  tagTone,
  textAreaNumber,
};
