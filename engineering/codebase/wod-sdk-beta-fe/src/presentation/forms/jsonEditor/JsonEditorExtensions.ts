import { JsonNumberExtensions } from './JsonNumberExtensions';

/** Defines the kind of a JSON value. */
export const JsonValueType = {
  /** Refers to `null`. */
  Null: 'null',
  /** Refers to an array. */
  Array: 'array',
  /** Refers to an object. */
  Object: 'object',
  /** Refers to a string. */
  String: 'string',
  /** Refers to a number. */
  Number: 'number',
  /** Refers to `true` or `false`. */
  Boolean: 'boolean',
} as const;

export type JsonValueType = (typeof JsonValueType)[keyof typeof JsonValueType];

/** Defines the address of a node inside a document: object keys and array positions, outermost first. */
export type JsonPath = ReadonlyArray<string | number>;

/** Extends a JSON document with the reads and edits its views share. */
export const JsonEditorExtensions = {
  /** Tells the kind of a value. */
  typeOf(value: unknown): JsonValueType {
    if (value === null) return JsonValueType.Null;
    return Array.isArray(value) ? JsonValueType.Array : (typeof value as JsonValueType);
  },

  /** Lists the children of an object or array with their keys; none for any other value. */
  entriesOf(value: unknown): ReadonlyArray<readonly [string | number, unknown]> {
    if (Array.isArray(value)) return (value as ReadonlyArray<unknown>).map((item, index) => [index, item] as const);
    return typeof value === 'object' && value !== null ? Object.entries(value) : [];
  },

  /** Names a node by its path in a way no other node shares, whatever its keys hold. */
  rowIdOf(path: JsonPath): string {
    return JSON.stringify(path);
  },

  /** Writes a path as source: `items[0].name`. */
  pathToString(path: JsonPath): string {
    return path.map((key, depth) => (typeof key === 'number' ? `[${key}]` : depth === 0 ? key : `.${key}`)).join('');
  },

  /** Returns a copy of the document with one node replaced. */
  setAtPath(root: unknown, path: JsonPath, next: unknown): unknown {
    const [head, ...rest] = path;
    if (head === undefined) return next;

    if (Array.isArray(root)) {
      return (root as ReadonlyArray<unknown>).map((item, index) =>
        index === head ? JsonEditorExtensions.setAtPath(item, rest, next) : item,
      );
    }
    if (typeof root === 'object' && root !== null) {
      const object = root as Readonly<Record<string, unknown>>;
      return { ...object, [head]: JsonEditorExtensions.setAtPath(object[head], rest, next) };
    }
    return root;
  },

  /** Reads the text typed for a leaf as a value of the leaf's own kind, or returns `undefined` when it is none. */
  parseLeaf(text: string, current: unknown): unknown {
    switch (JsonEditorExtensions.typeOf(current)) {
      case JsonValueType.String:
        return text;
      case JsonValueType.Number:
        return text.trim() !== '' && JsonNumberExtensions.isExact(text.trim()) ? Number(text) : undefined;
      case JsonValueType.Boolean:
        return text === 'true' ? true : text === 'false' ? false : undefined;
      default:
        return undefined;
    }
  },

  /** Writes a document as text, or as an empty string when it refers to itself. */
  safeStringify(value: unknown, indent: number): string {
    try {
      return JSON.stringify(value, null, indent) ?? '';
    } catch {
      return '';
    }
  },
} as const;
