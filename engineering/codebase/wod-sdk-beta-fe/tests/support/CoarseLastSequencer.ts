import { readFileSync } from 'node:fs';
import { BaseSequencer, type TestSpecification } from 'vitest/node';

/*
 * Chromium on Linux cannot hand the pointer back (see `CoarsePointer.ts`): after the first touch-emulation call of
 * either kind a Playwright page reports `(hover: none)` and `(pointer: none)` until it closes, and every file that runs
 * on that page afterwards loses Tailwind's `hover:` variants. A browser project feeds its pages from one queue in
 * sorted order, so with the coarse-pointer files last, nothing but another coarse-pointer file runs after one.
 */
const CoarsePointerImport = /support\/CoarsePointer['"]/;

function usesCoarsePointer(specification: TestSpecification): boolean {
  const file = specification.moduleId;
  if (!/\.(browser|component)\.test\.ts$/.test(file)) return false;
  return CoarsePointerImport.test(readFileSync(file, 'utf8'));
}

/** A Fisher-Yates shuffle driven by the seed, so one seed always gives one order. */
function shuffled(files: ReadonlyArray<TestSpecification>, seed: number): Array<TestSpecification> {
  const result = [...files];
  let state = (seed % 2147483646) + 1;
  for (let index = result.length - 1; index > 0; index -= 1) {
    state = (state * 48271) % 2147483647;
    const other = state % (index + 1);
    [result[index], result[other]] = [result[other]!, result[index]!];
  }
  return result;
}

/**
 * Vitest's own order, with every file that imports `support/CoarsePointer` moved behind the rest. A given
 * `--sequence.seed` shuffles the files of each project instead: a custom sequencer disables `--sequence.shuffle.files`.
 */
export class CoarseLastSequencer extends BaseSequencer {
  override async sort(files: Array<TestSpecification>): Promise<Array<TestSpecification>> {
    const { seed } = this.ctx.config.sequence;
    const sorted =
      seed === undefined
        ? await super.sort(files)
        : shuffled(files, seed).sort((a, b) => a.project.name.localeCompare(b.project.name));
    const coarse = sorted.filter(usesCoarsePointer);
    return [...sorted.filter((specification) => !coarse.includes(specification)), ...coarse];
  }
}
