# Validator

Composable Result-returning validation with independent Standard Schema input and output types.

## Object boundaries

- Declared properties read only their own input data; inherited values never satisfy required fields.
- Missing optional properties remain absent; explicit undefined remains present.
- Unknown own properties are stripped by `object`; `record` retains validated own enumerable keys.
- Prototype-named keys are ordinary own data and cannot mutate the output prototype.

## Defaults

- `default(value)` accepts scalar values and immutable SDK ExactNumber values.
- Mutable objects, arrays, dates and functions require `defaultFactory(() => freshValue)`.
- The factory runs once for a missing value or undefined transform output, never for supplied valid input.
- The factory returns already-parsed output and owns creating fresh mutable state for each invocation.
- Null is not missing. Factory exceptions/undefined output indicate caller errors.
- Defaults widen input to include undefined and remove undefined from output.

## Model schemas

- `modelSchema<Model>(shape)` builds the schema of a declared contract model: the shape needs one validator for every
  member, optional ones included, so a forgotten member does not compile. Undeclared members are dropped.
- `optionalMember(schema)` accepts a member a service may leave out; `null` reads as left out (`undefined`).
- Pair it with `ApiDecoderExtensions.fromSchema` to decode a wire answer.

## Exact numbers

- `exactNumber()` accepts only an SDK ExactNumber.
- `.min(exact)`, `.max(exact)`, and `.integer()` retain the exact validator chain.
- Comparisons and message operands never convert through native number.

## Email

- `email(message?)` is a pragmatic shape check, not RFC 5322: one `@`, no whitespace, and a dotted domain whose labels
  are not empty. `a@b.co` and `a.b@c.d.e` pass; `a@.b`, `a@b.` and `a@b..c` fail.
- An address over 254 characters fails before the pattern runs, so a long input that cannot match answers at once
  (a 40k-character input takes well under 50 ms).
- A failure carries code `email` and params `{ pattern }`; chain `.required()` first for an empty-string message.

## Phone

- `phone({ countries, isOptional, message })` accepts an E.164 string whose national digits match its country's
  numbering plan in `foundation/phone`: the exact `PhoneFormats` length (`+998` takes 9), else 4 to 15 digits less
  the dial code.
- A wrong length fails with code `phone` and params `{ country, dial, length }` or `{ country, dial, min, max }`; the
  default catalogue renders `must have 9 digits after +998`.
- A value that is not `+` and digits, or whose dial code names none of `countries`, fails with code `phone` alone.
- An empty string fails as `required` unless `isOptional`; the phone control emits `''` for a cleared field.

## Required

- `string().required(message?)` fails an empty or whitespace-only string with code `required` (default message `is required`, the server's `NotEmpty`), before any other rule of the validator runs: an empty `email().required()` reads `required`, never the email format.
- It wraps the chain, so it returns a plain `StringValidator`: chain a subclass's own methods before it. Rules chained after it (`.min(3)`) still run on a non-blank value.
- A non-string reaches the inner parse and fails with the `type` code. The value passes untrimmed; trimming stays the caller's choice.
- `isRequired` on `Field` (the a11y flag) and `required()` (the rule) are separate: `Field` never reads the schema.

## Messages

- `RuleCodes.ts` holds the vocabulary (`ValidationCode`, its list `ValidationCodes`, `ValidationUnit`, `FieldIssue`) and the FluentValidation alias tables (`FluentValidationCodes`, `FluentValidationParameters`) and imports nothing; `Messages.ts` re-exports them and `foundation/http` reads them from `RuleCodes.ts`, so a problem-body read never loads `foundation/numbers`.
- Code aliases, parameter aliases, catalogues and labels use own-key lookups.
- Unknown codes remain strings and fall back to their source message.
- ExactNumber diagnostic operands retain their original numeric token in messages.
- Empty, throwing or non-string custom message renderers fall back to the source message.

## Design

- Rules collect every issue rather than stopping at the first; recursion follows the schema, so a circular input is safe.
- `union` reports one issue naming the alternatives, not every branch's failures.
- Object outputs are written with `defineProperty`, so a `__proto__` key stays data.
- A message names the received type, never the value: a hostile value can throw in a template, and a rejected token
  must not reach a log.
- Each layer validates its own scope; client and server share the code vocabulary, not the rules. An unknown code
  renders the server's own message.
- `url()` uses the `URL` constructor, not a regex. Zod and the like stay optional consumer peers for large schemas.

## Verification

`tests/unit/foundation/validators/BoundarySafety.test.ts` verifies prototype-named data,
independent default results, callback counts, transformed input/output types and lossless HTTP diagnostics.
`tests/unit/foundation/validators/ExactNumber.test.ts` verifies exact integer boundaries and decimal rejection.
`tests/unit/foundation/validators/Phone.test.ts` verifies the phone lengths, codes, params and catalogue rendering.
`tests/unit/foundation/validators/ModelSchema.test.ts` verifies the model schema and the optional member.
`tests/unit/foundation/validators/Required.test.ts` verifies the `required` code and message, whitespace, the untrimmed value, chain order and a non-string.
