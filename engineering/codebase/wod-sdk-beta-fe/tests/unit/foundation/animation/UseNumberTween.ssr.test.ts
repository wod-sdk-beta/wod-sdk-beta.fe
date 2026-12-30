import { effectScope } from 'vue';
import { describe, expect, it } from 'vitest';
import { useNumberTween } from '@src/foundation/animation';

/*
 * The ssr project has no DOM globals, so a call to `requestAnimationFrame` or `cancelAnimationFrame` throws a
 * ReferenceError here and only here. `AnimatedNumberText` runs its `immediate` watch on the server, so the tween must
 * be safe to call there.
 */
describe('useNumberTween', () => {
  it('on the server sets the target without touching animation frames', () => {
    expect(typeof requestAnimationFrame).toBe('undefined');
    expect(typeof cancelAnimationFrame).toBe('undefined');

    const scope = effectScope();
    const tween = scope.run(() => useNumberTween(0))!;

    expect(() => tween.cancel()).not.toThrow();
    expect(() => tween.tweenTo(100, { durationMs: 1000 })).not.toThrow();
    expect(tween.value.value).toBe(100);

    expect(() => tween.tweenTo(40, { from: 10, durationMs: 1000 })).not.toThrow();
    expect(tween.value.value).toBe(40);

    expect(() => tween.settle(7)).not.toThrow();
    expect(tween.value.value).toBe(7);

    expect(() => scope.stop()).not.toThrow();
  });
});
