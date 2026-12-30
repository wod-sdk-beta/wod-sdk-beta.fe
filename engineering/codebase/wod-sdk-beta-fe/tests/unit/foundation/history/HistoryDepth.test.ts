import { describe, expect, it } from 'vitest';
import { createUndoHistory } from '@src/foundation/history';

describe('large action groups', () => {
  it.each(['transaction', 'coalescing'] as const)('replays 30000 actions without recursion: %s', (mode) => {
    const history = createUndoHistory({ now: () => 0 });
    const values: Array<number> = [];
    // Counted and asserted once: an `expect` per step costs more than the replay it checks.
    let misordered = 0;
    const record = (): void => {
      for (let index = 0; index < 30_000; index += 1) {
        history.execute({
          coalesceKey: mode === 'coalescing' ? 'typing' : undefined,
          do: () => {
            values.push(index);
          },
          undo: () => {
            if (values.pop() !== index) misordered += 1;
          },
        });
      }
    };
    if (mode === 'transaction') history.transact('batch', record);
    else record();
    expect(history.size).toBe(1);
    expect(history.undo()).toBe(true);
    expect(misordered).toBe(0);
    expect(values).toEqual([]);
    expect(history.redo()).toBe(true);
    expect(values).toEqual(Array.from({ length: 30_000 }, (_, index) => index));
  });
});

describe('a capped history', () => {
  it('keeps the newest `maxEntries` entries', () => {
    const history = createUndoHistory({ maxEntries: 2 });
    for (const label of ['first', 'second', 'third']) history.push({ label, do: () => {}, undo: () => {} });
    expect([history.size, history.undoLabel]).toEqual([2, 'third']);
    expect([history.undo(), history.undo(), history.undo()]).toEqual([true, true, false]);
  });
});

describe('work that touches its own history', () => {
  it('records nothing and travels nowhere while an entry travels', () => {
    const history = createUndoHistory();
    let value = 1;
    const nested: Array<boolean> = [];
    /* As a synchronous watcher does: every change is recorded, the ones undo and redo make included. */
    const set = (next: number): void => {
      const previous = value;
      value = next;
      history.push({ label: `to ${next}`, do: () => set(next), undo: () => set(previous) });
      nested.push(history.undo());
    };
    history.push({ label: 'to 1', do: () => set(1), undo: () => set(0) });

    expect(history.undo()).toBe(true);
    expect(value).toBe(0);
    expect(nested).toEqual([false]);
    expect([history.size, history.canUndo, history.redoLabel]).toEqual([1, false, 'to 1']);
    expect(history.redo()).toBe(true);
    expect(value).toBe(1);
    expect([history.size, history.canRedo, history.undoLabel]).toEqual([1, false, 'to 1']);
  });

  it('stays usable when the work clears the history', () => {
    const history = createUndoHistory();
    history.push({ label: 'first', do: () => {}, undo: () => history.clear() });
    expect(history.undo()).toBe(true);
    history.push({ label: 'second', do: () => {}, undo: () => {} });
    expect([history.size, history.canUndo, history.undoLabel]).toEqual([1, true, 'second']);
  });

  it('travels again after a failed step', () => {
    const history = createUndoHistory();
    let isBroken = true;
    history.push({
      do: () => {},
      undo: () => {
        if (isBroken) throw new Error('offline');
      },
    });
    expect(history.undo()).toBe(false);
    isBroken = false;
    expect(history.undo()).toBe(true);
  });
});
