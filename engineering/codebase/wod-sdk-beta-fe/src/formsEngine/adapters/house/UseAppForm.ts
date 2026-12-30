import { onScopeDispose, toValue } from 'vue';

import type { AppForm, AppFormOptionsSource } from '../../AppForm';
import { createFormArrayIdentity } from '../../FormArrayIdentity';
import { submitWithFocus } from '../../FormOperations';
import { createArrayApi, createFieldApis, createFormStateView, createUseFormState } from '../../FormGlue';
import type { ArrayOperation } from '../../Paths';

import { createHouseFormEngine, type HouseFormEngine } from './HouseFormCore';

/** The house `useAppForm` over the micro-store; call it in `setup`, with `form.engine` as the escape hatch. */
export function useAppForm<TValues extends object, TOutput = TValues>(
  options: AppFormOptionsSource<TValues, TOutput>,
): AppForm<TValues, HouseFormEngine<TValues>> {
  const engine = createHouseFormEngine<TValues, TOutput>(() => toValue(options));
  onScopeDispose(engine.dispose, true);
  const identity = createFormArrayIdentity(() => engine.getFormState().values);
  const setValue = (path: string, value: unknown): void => {
    engine.setValue(path, value);
    identity.replace(path);
  };
  const reset = (next?: TValues): void => {
    engine.reset(next);
    identity.reset();
  };

  const getFieldApi = createFieldApis({
    getState: (path) => engine.getFieldState(path),
    setValue,
    blur: (path) => engine.blurField(path),
    isFormDisabled: () => toValue(options).isDisabled ?? false,
  });
  const arrayOperation = (path: string, operation: ArrayOperation): void =>
    identity.operation(path, operation, () => engine.applyArrayOperation(path, operation));

  const state = createFormStateView<TValues>(engine.getFormState);

  let focusEpoch = 0;
  onScopeDispose(() => {
    focusEpoch += 1;
  }, true);
  return {
    field: getFieldApi as AppForm<TValues>['field'],
    state,
    // The same computed `state.values` reads — `form.values` is a shorthand, never a second source.
    get values() {
      return state.values;
    },
    useFormState: createUseFormState<TValues>(engine.getFormState),
    handleSubmit: (event?: Event) => {
      const epoch = ++focusEpoch;
      return submitWithFocus(
        () => engine.submit(),
        () => epoch === focusEpoch,
        event,
        toValue(options).focusRoot?.(),
      );
    },
    validate: (scope) => engine.validate(scope),
    cancelSubmit: () => {
      focusEpoch += 1;
      engine.cancelSubmit();
    },
    invalidateSession: (next) => {
      focusEpoch += 1;
      reset(next);
    },
    setValue,
    array: (path) => createArrayApi(path, identity.keys, arrayOperation),
    reset: (next?: TValues) => {
      focusEpoch += 1;
      reset(next);
    },
    setFieldErrors: (errors: Record<string, ReadonlyArray<string>>) => engine.setFieldErrors(errors),
    clearSubmitError: () => engine.clearSubmitError(),
    engine,
  };
}
