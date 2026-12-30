import clsx, { type ClassValue } from 'clsx';
import { cn as mergeClasses } from 'tailwind-variants';

/** Joins class values, resolving Tailwind conflicts. */
export function cn(...inputs: ReadonlyArray<ClassValue>): string {
  // Variants and caller overrides share one merge engine and its bounded cache.
  return mergeClasses(clsx(inputs)) ?? '';
}
