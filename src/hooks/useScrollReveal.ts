import { useEffect, useState } from 'react';

/**
 * Tracks which elements marked with `data-reveal-id` inside a container have
 * scrolled into view so staggered entrance reveals animate smoothly on arrival.
 */
export function useScrollReveal(keyDep?: string | number) {
  const [visibleIds, setVisibleIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    const nodes = document.querySelectorAll<HTMLElement>('[data-reveal-id]');
    if (nodes.length === 0) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      const all = new Set<string>();
      nodes.forEach((n) => {
        if (n.dataset.revealId) all.add(n.dataset.revealId);
      });
      setVisibleIds(all);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        setVisibleIds((prev) => {
          let changed = false;
          const next = new Set(prev);
          entries.forEach((entry) => {
            const id = (entry.target as HTMLElement).dataset.revealId;
            if (id && entry.isIntersecting && !next.has(id)) {
              next.add(id);
              changed = true;
            }
          });
          return changed ? next : prev;
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -6% 0px' }
    );

    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [keyDep]);

  const isRevealed = (id: string) => visibleIds.has(id);
  return { isRevealed };
}
