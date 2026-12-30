// Shallow, one-level and deep structural equality, the deep one safe on circular structures.

import { Equality } from './Equality';
import { ExactNumber } from '../numbers';

/**
 * Compares two arrays element by element with `Object.is`.
 * @param first - The left array.
 * @param second - The right array.
 * @returns `true` when the lengths and every index match.
 */
export function arrayShallowEqual<T>(first: ReadonlyArray<T>, second: ReadonlyArray<T>): boolean {
  if (first === second) return true;
  if (first.length !== second.length) return false;
  for (let index = 0; index < first.length; index++) {
    if (!Object.is(first[index], second[index])) return false;
  }
  return true;
}

/**
 * Compares two arrays or two objects one level deep with `Object.is`.
 * @param first - The left value.
 * @param second - The right value.
 * @returns `true` when equal at one level.
 */
export function shallowEqual(first: unknown, second: unknown): boolean {
  if (Object.is(first, second)) return true;
  if (first === null || second === null) return false;
  if (typeof first !== 'object' || typeof second !== 'object') return false;
  if (Array.isArray(first) || Array.isArray(second)) {
    return Array.isArray(first) && Array.isArray(second) && arrayShallowEqual(first, second);
  }
  return Equality.shallowEquals(first as Record<string, unknown>, second as Record<string, unknown>);
}

/**
 * Compares two values structurally, including dates, patterns, maps, sets and buffers.
 * @remarks Other class instances compare by `Object.is`; a pair already under comparison counts as equal.
 * @param first - The left value.
 * @param second - The right value.
 * @returns `true` when structurally equal.
 */
export function deepEqual(first: unknown, second: unknown): boolean {
  return deepEqualWithin(first, second, new Map<object, Set<object>>());
}

/** Runs one comparison against the set of pairs already under comparison on this walk. */
function deepEqualWithin(first: unknown, second: unknown, seen: Map<object, Set<object>>): boolean {
  if (Object.is(first, second)) return true;
  if (first === null || second === null) return false;
  if (typeof first !== 'object' || typeof second !== 'object') return false;
  if (ExactNumber.isExactNumber(first) || ExactNumber.isExactNumber(second)) {
    return Equality.shallowEquals(first as Record<string, unknown>, second as Record<string, unknown>);
  }

  const partners = seen.get(first);
  if (partners?.has(second)) return true;
  if (partners) partners.add(second);
  else seen.set(first, new Set<object>([second]));

  try {
    return compareObjects(first, second, seen);
  } finally {
    // Track active assumptions only: a successful child may depend on a parent that later fails.
    seen.get(first)?.delete(second);
  }
}

/** Dispatches two non-null objects to the branch that matches their built-in type. */
function compareObjects(first: object, second: object, seen: Map<object, Set<object>>): boolean {
  if (first instanceof Date || second instanceof Date) {
    return first instanceof Date && second instanceof Date && Object.is(first.getTime(), second.getTime());
  }
  if (first instanceof RegExp || second instanceof RegExp) {
    return (
      first instanceof RegExp &&
      second instanceof RegExp &&
      first.source === second.source &&
      first.flags === second.flags
    );
  }
  if (ArrayBuffer.isView(first) || ArrayBuffer.isView(second)) {
    if (!ArrayBuffer.isView(first) || !ArrayBuffer.isView(second)) return false;
    if (first.constructor !== second.constructor) return false;
    return bytesEqual(
      new Uint8Array(first.buffer, first.byteOffset, first.byteLength),
      new Uint8Array(second.buffer, second.byteOffset, second.byteLength),
    );
  }
  if (first instanceof ArrayBuffer || second instanceof ArrayBuffer) {
    if (!(first instanceof ArrayBuffer) || !(second instanceof ArrayBuffer)) return false;
    return bytesEqual(new Uint8Array(first), new Uint8Array(second));
  }
  if (Array.isArray(first) || Array.isArray(second)) {
    if (!Array.isArray(first) || !Array.isArray(second)) return false;
    if (first.length !== second.length) return false;
    for (let index = 0; index < first.length; index++) {
      if (!deepEqualWithin(first[index], second[index], seen)) return false;
    }
    return true;
  }
  if (first instanceof Map || second instanceof Map) {
    if (!(first instanceof Map) || !(second instanceof Map)) return false;
    if (first.size !== second.size) return false;
    return mapsEqual(first, second, seen);
  }
  if (first instanceof Set || second instanceof Set) {
    if (!(first instanceof Set) || !(second instanceof Set)) return false;
    if (first.size !== second.size) return false;
    return setsEqual(first, second, seen);
  }

  const leftPrototype: unknown = Object.getPrototypeOf(first);
  const rightPrototype: unknown = Object.getPrototypeOf(second);
  if (
    (leftPrototype !== null && leftPrototype !== Object.prototype) ||
    (rightPrototype !== null && rightPrototype !== Object.prototype)
  )
    return false;
  const leftKeys = Object.keys(first);
  const rightKeys = Object.keys(second);
  if (leftKeys.length !== rightKeys.length) return false;
  const left = first as Record<string, unknown>;
  const right = second as Record<string, unknown>;
  return leftKeys.every(
    (key) => Object.prototype.hasOwnProperty.call(second, key) && deepEqualWithin(left[key], right[key], seen),
  );
}

/** Compares two byte views of equal-or-different length. */
function bytesEqual(first: Uint8Array, second: Uint8Array): boolean {
  if (first.length !== second.length) return false;
  for (let index = 0; index < first.length; index += 1) {
    if (first[index] !== second[index]) return false;
  }
  return true;
}

/** Matches maps of equal size by shared keys, else entry by entry for object keys. */
function mapsEqual(
  first: ReadonlyMap<unknown, unknown>,
  second: ReadonlyMap<unknown, unknown>,
  seen: Map<object, Set<object>>,
): boolean {
  let hasEveryKey = true;
  for (const key of first.keys()) {
    if (!second.has(key)) {
      hasEveryKey = false;
      break;
    }
  }
  if (hasEveryKey) {
    for (const [key, value] of first) {
      if (!deepEqualWithin(value, second.get(key), seen)) return false;
    }
    return true;
  }

  const unclaimed = [...second.entries()];
  for (const [key, value] of first) {
    const index = unclaimed.findIndex(
      (entry) => deepEqualWithin(key, entry[0], seen) && deepEqualWithin(value, entry[1], seen),
    );
    if (index === -1) return false;
    unclaimed.splice(index, 1);
  }
  return true;
}

/** Settles identical members first, then matches the rest pairwise. */
function setsEqual(first: ReadonlySet<unknown>, second: ReadonlySet<unknown>, seen: Map<object, Set<object>>): boolean {
  const unmatched: Array<unknown> = [];
  for (const member of first) {
    if (!second.has(member)) unmatched.push(member);
  }
  if (unmatched.length === 0) return true;

  const candidates = [...second].filter((member) => !first.has(member));
  if (candidates.length !== unmatched.length) return false;
  for (const member of unmatched) {
    const index = candidates.findIndex((candidate) => deepEqualWithin(member, candidate, seen));
    if (index === -1) return false;
    candidates.splice(index, 1);
  }
  return true;
}
