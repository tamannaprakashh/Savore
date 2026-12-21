import { useEffect, useRef } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { DiningViewName, GalleryItem } from '../types';
import { SafeImage } from './SafeImage';

interface LightboxModalProps {
  items: GalleryItem[];
  activeIndex: number | null;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onReserveView?: (viewName: DiningViewName) => void;
}

export function LightboxModal({
  items,
  activeIndex,
  onClose,
  onPrev,
  onNext,
  onReserveView,
}: LightboxModalProps) {
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onPrev();
      if (e.key === 'ArrowRight') onNext();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [activeIndex, onClose, onPrev, onNext]);

  if (activeIndex === null || !items[activeIndex]) return null;
  const item = items[activeIndex];

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 45) {
      if (delta > 0) onPrev();
      else onNext();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="absolute inset-0 bg-[#080605]/94 backdrop-blur-md" onClick={onClose} />

      <button
        type="button"
        onClick={onClose}
        aria-label="Close lightbox"
        className="absolute top-5 right-5 z-20 w-11 h-11 flex items-center justify-center border border-[#D6B270]/35 text-[#F7F2E8] hover:text-[#F3E2BE] hover:border-[#F3E2BE] transition-colors cursor-pointer"
      >
        <X className="w-5 h-5 stroke-[1.3]" />
      </button>

      {items.length > 1 && (
        <>
          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous photograph"
            className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 flex items-center justify-center bg-[#0B0908]/80 border border-[#D6B270]/35 text-[#F7F2E8] hover:text-[#F3E2BE] hover:border-[#F3E2BE] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5 stroke-[1.3]" />
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label="Next photograph"
            className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 flex items-center justify-center bg-[#0B0908]/80 border border-[#D6B270]/35 text-[#F7F2E8] hover:text-[#F3E2BE] hover:border-[#F3E2BE] transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5 stroke-[1.3]" />
          </button>
        </>
      )}

      <div className="modal-enter relative z-10 w-full max-w-5xl flex flex-col gap-5">
        <div className="relative w-full h-[52vh] sm:h-[64vh] border border-[#D6B270]/22 overflow-hidden bg-[#0B0908] warm-vignette">
          <div className="editorial-bracket top-3 left-3 border-t border-l" aria-hidden="true" />
          <div className="editorial-bracket bottom-3 right-3 border-b border-r" aria-hidden="true" />
          <SafeImage
            key={item.id}
            src={item.image}
            alt={item.title}
            objectPosition={item.imagePosition}
            filterStyle={item.filterStyle}
            loading="eager"
            fetchPriority="high"
          />
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 px-1">
          <div className="space-y-1.5 max-w-2xl">
            <p className="font-label text-[10px] text-[#D6B270]">
              {item.category} · {item.photographerNote}
            </p>
            <h3 className="font-script text-[34px] sm:text-[42px] text-[#F3E2BE] leading-[1.3]">
              {item.title}
            </h3>
            <p className="font-body text-[17px] text-[#BFB5A4] leading-[1.68]">
              {item.caption}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 shrink-0">
            <span className="font-display text-sm text-[#D6B270] tabular-nums tracking-[0.16em]">
              {String(activeIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
            </span>
            {item.viewName && onReserveView && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onReserveView(item.viewName!);
                }}
                className="gold-glow-btn px-6 py-3 text-[10px] inline-flex items-center gap-2.5 cursor-pointer whitespace-nowrap"
              >
                <span>Reserve a Table Here</span>
                <ArrowRight className="w-3.5 h-3.5 stroke-[1.35]" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
