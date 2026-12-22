import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Clock, Expand, Lamp, Sparkles, Users, Volume2, X, Armchair } from 'lucide-react';
import { DiningView, DiningViewName } from '../types';
import { SafeImage } from './SafeImage';

interface ViewDetailModalProps {
  view: DiningView | null;
  onClose: () => void;
  onOpenPhoto: (index: number) => void;
  onReserveView: (viewName: DiningViewName) => void;
  suppressEsc?: boolean;
}

export function ViewDetailModal({
  view,
  onClose,
  onOpenPhoto,
  onReserveView,
  suppressEsc = false,
}: ViewDetailModalProps) {
  useEffect(() => {
    if (!view) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !suppressEsc) onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [view, onClose, suppressEsc]);

  if (!view || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 md:p-8"
      role="dialog"
      aria-modal="true"
      aria-labelledby="view-detail-title"
    >
      {/* Smoked Obsidian backdrop */}
      <div
        className="absolute inset-0 bg-[#080605]/88 backdrop-blur-md"
        onClick={onClose}
      />

      {/* Refined View Detail Panel */}
      <div className="modal-enter relative z-10 w-full max-w-6xl max-h-[92vh] overflow-y-auto glass-surface rounded-[1px]">
        <div className="editorial-bracket top-3 left-3 border-t border-l" aria-hidden="true" />
        <div className="editorial-bracket bottom-3 right-3 border-b border-r" aria-hidden="true" />

        {/* Sticky top close bar */}
        <div className="sticky top-0 z-20 px-6 sm:px-10 py-4 bg-[#0B0908]/90 backdrop-blur-lg border-b border-[#D6B270]/18 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="font-label text-[9.5px] text-[#D6B270] truncate">
              {view.moodTag}
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                onReserveView(view.name);
              }}
              className="hidden sm:inline-flex gold-glow-btn px-5 py-2.5 text-[9.5px] items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <span>Reserve a Table Here</span>
              <ArrowRight className="w-3 h-3 stroke-[1.35]" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close space details"
              className="w-9 h-9 flex items-center justify-center bg-[#0B0908]/80 border border-[#D6B270]/35 text-[#F7F2E8] hover:text-[#F3E2BE] hover:border-[#F3E2BE] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4 stroke-[1.35]" />
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-10 lg:p-12 space-y-10">
          {/* Editorial Heading & Description */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end pb-8 border-b border-[#D6B270]/16">
            <div className="lg:col-span-7 space-y-4">
              <p className="font-label text-[10px] text-[#D6B270]">
                {view.accentLabel}
              </p>
              <h2
                id="view-detail-title"
                className="font-script text-[clamp(3rem,5.2vw,4.6rem)] leading-[1.28] text-[#F3E2BE]"
              >
                {view.name}
              </h2>
              <p className="font-body text-[18px] text-[#BFB5A4] leading-[1.78]">
                {view.description}
              </p>
            </div>

            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4 font-body text-[16px]">
              <div className="flex items-start gap-3">
                <Users className="w-4 h-4 text-[#D6B270] shrink-0 mt-1 stroke-[1.3]" />
                <div>
                  <span className="font-label text-[8.5px] text-[#D6B270] block">Capacity &amp; Occasion</span>
                  <span className="text-[#F7F2E8]">{view.capacity} · {view.idealFor}</span>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#D6B270] shrink-0 mt-1 stroke-[1.3]" />
                <div>
                  <span className="font-label text-[8.5px] text-[#D6B270] block">Best Time to Visit</span>
                  <span className="text-[#F7F2E8]">{view.bestTime}</span>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Lamp className="w-4 h-4 text-[#D6B270] shrink-0 mt-1 stroke-[1.3]" />
                <div>
                  <span className="font-label text-[8.5px] text-[#D6B270] block">Lighting</span>
                  <span className="text-[#BFB5A4]">{view.lighting}</span>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Volume2 className="w-4 h-4 text-[#D6B270] shrink-0 mt-1 stroke-[1.3]" />
                <div>
                  <span className="font-label text-[8.5px] text-[#D6B270] block">Acoustics</span>
                  <span className="text-[#BFB5A4]">{view.acoustics}</span>
                </div>
              </div>
              <div className="flex items-start gap-3 sm:col-span-2 lg:col-span-1">
                <Armchair className="w-4 h-4 text-[#D6B270] shrink-0 mt-1 stroke-[1.3]" />
                <div>
                  <span className="font-label text-[8.5px] text-[#D6B270] block">Seating Layout</span>
                  <span className="text-[#BFB5A4]">{view.seatingLayout}</span>
                </div>
              </div>
            </div>
          </div>

          {/* 6 Distinct Interior & Aesthetic Photographs Grid */}
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 text-[#D6B270]">
                <Sparkles className="w-3.5 h-3.5 stroke-[1.3]" />
                <span className="font-label text-[10px]">
                  Space &amp; Aesthetic Studies · {view.photos.length} Photographs
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenPhoto(0)}
                className="relative z-20 btn-editorial-outline px-4 py-2 text-[9px] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Expand className="w-3 h-3 stroke-[1.4]" />
                <span>Open Fullscreen Slideshow (1–{view.photos.length})</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {view.photos.map((photo, idx) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => onOpenPhoto(idx)}
                  className="group relative z-10 text-left overflow-hidden card-gold-border cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#D6B270]"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#0B0908] warm-vignette">
                    <SafeImage
                      src={photo.image}
                      alt={`${view.name} — ${photo.title}`}
                      objectPosition={photo.imagePosition}
                      filterStyle={photo.filterStyle}
                      loading="eager"
                      decoding="sync"
                      className="luxury-img-zoom"
                    />
                  </div>
                  <div className="absolute inset-x-0 bottom-0 h-28 scrim-bottom pointer-events-none" />
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-16 scrim-top-nav opacity-70 pointer-events-none"
                  />

                  <div className="absolute top-3.5 left-4 font-display text-[10px] tracking-[0.18em] text-[#F3E2BE]/92 tabular-nums text-over-photo">
                    {String(idx + 1).padStart(2, '0')} / {String(view.photos.length).padStart(2, '0')}
                  </div>

                  <div className="absolute top-3.5 right-3.5 w-8 h-8 flex items-center justify-center bg-[#0B0908]/75 border border-[#D6B270]/35 text-[#F3E2BE] opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                    <Expand className="w-3.5 h-3.5 stroke-[1.35]" />
                  </div>

                  <div className="absolute bottom-0 left-0 right-0 p-5">
                    <p className="font-label text-[8.5px] text-[#D6B270] mb-0.5 text-over-photo">
                      {photo.angle}
                    </p>
                    <h3 className="font-script text-[26px] leading-[1.25] text-[#F3E2BE] text-over-photo">
                      {photo.title}
                    </h3>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Bottom Direct Booking Strip */}
          <div className="pt-8 border-t border-[#D6B270]/16 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="text-center sm:text-left">
              <p className="font-script text-[30px] leading-[1.28] text-[#F3E2BE]">
                Savor an evening in {view.name}
              </p>
              <p className="font-body text-[16px] text-[#BFB5A4]">
                No deposit required online. This exact dining space will be pre-selected for you.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onReserveView(view.name);
              }}
              className="gold-glow-btn px-8 py-4 text-[10px] inline-flex items-center gap-3 cursor-pointer whitespace-nowrap"
            >
              <span>Reserve a Table Here</span>
              <ArrowRight className="w-3.5 h-3.5 stroke-[1.35]" />
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
