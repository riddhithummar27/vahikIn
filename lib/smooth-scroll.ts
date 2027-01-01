export interface SmoothScrollOptions {
  /** Exponential damping factor (higher = snappier, lower = floatier). */
  damping?: number;
  /** Multiplier applied to wheel deltas. */
  wheelMultiplier?: number;
  /** CSS selector for containers whose native wheel/scroll behavior must remain untouched. */
  ignoreSelector?: string;
  /** Called on each animation frame with current scrollY, delta progress, and frame dt (seconds). */
  onFrame?: (scrollY: number, dt: number, isSettled: boolean) => boolean | void;
  /** Optional external predicate to temporarily pause smooth scrolling (e.g. reduced motion). */
  disabled?: () => boolean;
}

export interface SmoothScrollHandle {
  /** Schedule an animation frame (for example after resize or external state change). */
  poke: () => void;
  /** Immediately synchronize internal targets with the current window scroll position. */
  sync: () => void;
  /** Detach all listeners and cancel pending animation frames. */
  destroy: () => void;
}

function clampScrollY(y: number): number {
  const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  return Math.max(0, Math.min(max, y));
}

function hasScrollableAncestor(target: EventTarget | null, deltaY: number, ignoreSelector?: string): boolean {
  let el = target instanceof Element ? target : null;
  while (el && el !== document.body && el !== document.documentElement) {
    if (ignoreSelector && el.matches(ignoreSelector)) return true;
    const style = window.getComputedStyle(el);
    const overflowY = style.overflowY;
    if ((overflowY === 'auto' || overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 1) {
      if (deltaY < 0 && el.scrollTop > 0) return true;
      if (deltaY > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
      // Keep wheel interaction inside dedicated list/drawer containers even at scroll boundaries
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

function normalizeWheelDelta(event: WheelEvent): number {
  if (event.deltaMode === 1) return event.deltaY * 24;
  if (event.deltaMode === 2) return event.deltaY * window.innerHeight * 0.85;
  return event.deltaY;
}

/**
 * Attaches frame-rate-independent smooth wheel scrolling synced with native scrollbar,
 * keyboard, and touch scrolling, driving an optional unified animation loop.
 */
export function attachSmoothWheelScroll(options: SmoothScrollOptions = {}): SmoothScrollHandle {
  const {
    damping = 9,
    wheelMultiplier = 1,
    ignoreSelector,
    onFrame,
    disabled,
  } = options;

  let currentY = window.scrollY;
  let targetY = currentY;
  let lastAppliedY = Math.round(currentY);
  let rafId = 0;
  let lastTime = 0;
  let destroyed = false;

  const stopLoop = () => {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastTime = 0;
  };

  const step = (now: number) => {
    rafId = 0;
    if (destroyed) return;

    const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 1 / 60;
    lastTime = now;

    let scrollSettled = true;
    const isDisabled = disabled ? disabled() : false;

    if (!isDisabled) {
      const diff = targetY - currentY;
      if (Math.abs(diff) > 0.25) {
        const alpha = 1 - Math.exp(-damping * dt);
        currentY += diff * alpha;
        if (Math.abs(targetY - currentY) <= 0.25) {
          currentY = targetY;
        } else {
          scrollSettled = false;
        }
        lastAppliedY = Math.round(currentY);
        window.scrollTo({ top: currentY, behavior: 'instant' as ScrollBehavior });
      } else if (currentY !== targetY) {
        currentY = targetY;
        lastAppliedY = Math.round(currentY);
        window.scrollTo({ top: currentY, behavior: 'instant' as ScrollBehavior });
      }
    } else {
      currentY = window.scrollY;
      targetY = currentY;
      lastAppliedY = Math.round(currentY);
    }

    const keepRunning = onFrame ? Boolean(onFrame(currentY, dt, scrollSettled)) : false;

    if (!scrollSettled || keepRunning) {
      rafId = window.requestAnimationFrame(step);
    } else {
      lastTime = 0;
    }
  };

  const ensureLoop = () => {
    if (!destroyed && !rafId) {
      rafId = window.requestAnimationFrame(step);
    }
  };

  const onWheel = (event: WheelEvent) => {
    if (disabled && disabled()) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (Math.abs(event.deltaY) <= Math.abs(event.deltaX) && event.deltaX !== 0) return;

    const dy = normalizeWheelDelta(event) * wheelMultiplier;
    if (!Number.isFinite(dy) || dy === 0) return;
    if (hasScrollableAncestor(event.target, dy, ignoreSelector)) return;

    event.preventDefault();
    targetY = clampScrollY(targetY + dy);
    ensureLoop();
  };

  const onScroll = () => {
    const actualY = window.scrollY;
    // Distinguish native scrollbar/keyboard/touch jumps from our own scrollTo writes
    if (Math.abs(actualY - lastAppliedY) > 2) {
      currentY = actualY;
      targetY = actualY;
      lastAppliedY = Math.round(actualY);
    }
    ensureLoop();
  };

  const sync = () => {
    currentY = window.scrollY;
    targetY = clampScrollY(currentY);
    lastAppliedY = Math.round(currentY);
    ensureLoop();
  };

  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', sync, { passive: true });

  return {
    poke: ensureLoop,
    sync,
    destroy: () => {
      destroyed = true;
      stopLoop();
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', sync);
    },
  };
}
