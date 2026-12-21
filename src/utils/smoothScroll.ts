let activeRafId: number | null = null;
let cleanupInterrupt: (() => void) | null = null;

/**
 * Weighted silk-drapery easing curve (smooth launch, long unhurried luxury settle).
 * Approximates cubic-bezier(0.22, 1, 0.36, 1) with gentle initial take-off so
 * chapter and course transitions feel weighted rather than abrupt.
 */
function silkEaseInOut(t: number): number {
  return t < 0.5
    ? 4 * t * t * t
    : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function cancelSmoothScroll(): void {
  if (activeRafId !== null) {
    window.cancelAnimationFrame(activeRafId);
    activeRafId = null;
  }
  if (cleanupInterrupt) {
    cleanupInterrupt();
    cleanupInterrupt = null;
  }
}

/**
 * Smoothly glides the window to align `target` at the top of the viewport using
 * a custom silk-eased animation (~1050ms). Temporarily suspends CSS scroll-snap
 * during the glide so native snap never cuts off or jerks the easing curve.
 */
export function smoothScrollToElement(
  target: HTMLElement,
  durationMs = 1050,
  onComplete?: () => void
): void {
  cancelSmoothScroll();

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const startY = window.scrollY;
  const targetRect = target.getBoundingClientRect();
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const endY = Math.max(0, Math.min(maxScroll, startY + targetRect.top));
  const delta = endY - startY;

  if (prefersReduced || Math.abs(delta) < 2) {
    window.scrollTo({ top: endY, behavior: 'auto' });
    onComplete?.();
    return;
  }

  const html = document.documentElement;
  const prevSnap = html.style.scrollSnapType;
  const prevBehavior = html.style.scrollBehavior;
  html.style.scrollSnapType = 'none';
  html.style.scrollBehavior = 'auto';

  const restoreScrollStyles = () => {
    html.style.scrollSnapType = prevSnap;
    html.style.scrollBehavior = prevBehavior;
  };

  const handleManualInterrupt = () => {
    cancelSmoothScroll();
  };

  window.addEventListener('wheel', handleManualInterrupt, { passive: true });
  window.addEventListener('touchstart', handleManualInterrupt, { passive: true });

  cleanupInterrupt = () => {
    window.removeEventListener('wheel', handleManualInterrupt);
    window.removeEventListener('touchstart', handleManualInterrupt);
    restoreScrollStyles();
  };

  const startTime = performance.now();

  const step = (now: number) => {
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / durationMs);
    const eased = silkEaseInOut(progress);

    window.scrollTo({ top: startY + delta * eased, behavior: 'auto' });

    if (progress < 1) {
      activeRafId = window.requestAnimationFrame(step);
    } else {
      activeRafId = null;
      if (cleanupInterrupt) {
        cleanupInterrupt();
        cleanupInterrupt = null;
      }
      onComplete?.();
    }
  };

  activeRafId = window.requestAnimationFrame(step);
}
