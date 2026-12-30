import { shallowRef } from 'vue';

import type { UnreadableText } from '../foundation/primitives/formControlContext';

import type { AppFormState } from './AppForm';
import { includesValidationPath } from './FormOperations';
import { remapPathKey, type ArrayOperation } from './Paths';

/** A reported text and the field it stands in. */
interface Report {
  readonly path: string;
  readonly text: UnreadableText;
  /** Whether an array operation has given the field's row another index. */
  hasMoved: boolean;
}

/** The texts a form's controls show and cannot read; a read subscribes. */
export interface UnreadableTexts {
  /** The messages of one field. */
  readonly messagesAt: (path: string) => ReadonlyArray<string>;
  /** Whether one of the fields shows such a text, or any field without a list. */
  readonly has: (fields?: ReadonlyArray<string>) => boolean;
  /** Records a field's text; the release says whether its row has moved since. */
  readonly report: (path: string, text: UnreadableText) => () => boolean;
  /** Notes which rows an array operation moves: their texts go with them. */
  readonly move: (path: string, operation: ArrayOperation) => void;
  /** Shows the held values again after a write at a path, or everywhere. */
  readonly restore: (path?: string, isChanged?: boolean) => void;
}

const NoMessages: ReadonlyArray<string> = Object.freeze([]);

/** Creates the record of one form; `onRelease` fires as a text goes. */
export function createUnreadableTexts(onRelease: () => void): UnreadableTexts {
  const reports = shallowRef<ReadonlyArray<Report>>([]);
  return {
    messagesAt: (path) => {
      const own = reports.value.filter((report) => report.path === path);
      return own.length > 0 ? own.map(({ text }) => text.message) : NoMessages;
    },
    has: (fields) => reports.value.some(({ path }) => includesValidationPath(path, fields)),
    report: (path, text) => {
      const report: Report = { path, text, hasMoved: false };
      reports.value = [...reports.value, report];
      return () => {
        if (reports.value.includes(report)) {
          reports.value = reports.value.filter((other) => other !== report);
          onRelease();
        }
        return report.hasMoved;
      };
    },
    move: (path, operation) => {
      for (const report of reports.value) {
        if (remapPathKey(report.path, path, operation) !== report.path) report.hasMoved = true;
      }
    },
    restore: (path, isChanged = false) => {
      for (const report of reports.value) {
        /* A control sees a change of its own value; one that is not its own came from another control of the field. */
        if (isChanged && report.path === path) continue;
        if (path === undefined || includesValidationPath(report.path, [path])) report.text.restore();
      }
    },
  };
}

/** Reads a form's state, which is not valid while a control shows text it cannot read. */
export function withUnreadable<TValues>(
  getFormState: () => AppFormState<TValues>,
  unreadable: UnreadableTexts,
): () => AppFormState<TValues> {
  return () => {
    const state = getFormState();
    return state.isValid && unreadable.has() ? { ...state, isValid: false } : state;
  };
}
