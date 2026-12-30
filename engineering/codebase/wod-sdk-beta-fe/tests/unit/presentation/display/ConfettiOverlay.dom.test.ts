import { describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import { ConfettiOverlay, type ConfettiOverlayHandle } from '@src/presentation/display';
import { stubMotionPreference } from '../../../support/MotionPreference';

/* The particles live in the portal, so they are read from the body; the frame loop is stubbed. */

function frames() {
  let id = 0;
  const pending = new Map<number, FrameRequestCallback>();
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    pending.set(++id, callback);
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (handle: number) => pending.delete(handle));
  return {
    pending,
    /** Runs the queued frames as if `ms` had passed since now. */
    after: async (ms: number) => {
      const callbacks = [...pending.values()];
      pending.clear();
      callbacks.forEach((callback) => callback(performance.now() + ms));
      await nextTick();
    },
  };
}

const particles = (): number => document.body.querySelectorAll('svg rect, svg circle').length;

function overlay(props: Record<string, unknown> = {}) {
  const wrapper = mount(ConfettiOverlay, { props: { particleCount: 3, lifetimeMs: 1000, ...props } });
  return { wrapper, fire: () => (wrapper.vm as unknown as ConfettiOverlayHandle).fire() };
}

describe('ConfettiOverlay', () => {
  it('runs a frame loop while particles live, and stops once none is left', async () => {
    const loop = frames();
    const { fire } = overlay();
    expect(particles()).toBe(0);
    fire();
    await nextTick();
    expect(particles()).toBe(3);
    await loop.after(100);
    expect(particles()).toBe(3);
    expect(loop.pending.size).toBe(1);
    await loop.after(2000);
    expect(particles()).toBe(0);
    expect(loop.pending.size).toBe(0);
  });

  it('cancels its frame loop when it unmounts', async () => {
    const loop = frames();
    const { wrapper, fire } = overlay();
    fire();
    expect(loop.pending.size).toBe(1);
    wrapper.unmount();
    expect(loop.pending.size).toBe(0);
  });

  it('starts no frame loop for a handle fired after the unmount', () => {
    const loop = frames();
    const { wrapper, fire } = overlay();
    wrapper.unmount();
    fire();
    expect(loop.pending.size).toBe(0);
  });

  it('clears a burst in flight when reduced motion turns on', async () => {
    const loop = frames();
    const preference = stubMotionPreference();
    const { fire } = overlay();
    fire();
    await nextTick();
    expect(particles()).toBe(3);
    await preference.set(true);
    expect(particles()).toBe(0);
    expect(loop.pending.size).toBe(0);
  });

  it('fires nothing under reduced motion', async () => {
    const loop = frames();
    stubMotionPreference(true);
    const { fire } = overlay({ canAutoFire: true });
    await nextTick();
    fire();
    await nextTick();
    expect(particles()).toBe(0);
    expect(loop.pending.size).toBe(0);
  });

  it('fires by itself on mount and when `canAutoFire` turns on', async () => {
    frames();
    overlay({ canAutoFire: true });
    await nextTick();
    expect(particles()).toBe(3);
    document.body.innerHTML = '';

    const { wrapper } = overlay();
    await nextTick();
    expect(particles()).toBe(0);
    await wrapper.setProps({ canAutoFire: true });
    expect(particles()).toBe(3);
  });
});
