import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pause,
  Play,
  Sparkles,
  Users,
} from 'lucide-react';
import { DINING_VIEWS } from '../data/restaurantData';
import { DiningView, DiningViewName, GalleryItem } from '../types';
import { SafeImage } from '../components/SafeImage';
import { LightboxModal } from '../components/LightboxModal';
import { ViewDetailModal } from '../components/ViewDetailModal';
import { cancelSmoothScroll, smoothScrollToElement } from '../utils/smoothScroll';

interface GalleryPageProps {
  onReserveView: (viewName: DiningViewName) => void;
}

const SLIDE_DURATION_MS = 3000;
const TICK_MS = 50;
const SLIDES_PER_VIEW = 3;

interface ChapterSlide {
  id: string;
  image: string;
  alt: string;
  angle: string;
  title: string;
  imagePosition?: string;
  filterStyle?: string;
}

export function GalleryPage({ onReserveView }: GalleryPageProps) {
  const [activeChapter, setActiveChapter] = useState(0);
  // Active horizontal slide (0..2) stored per chapter index
  const [chapterSlides, setChapterSlides] = useState<number[]>(() =>
    DINING_VIEWS.map(() => 0)
  );
  const [progress, setProgress] = useState(0); // 0..100 for current slide
  const [isAutoScrollEnabled, setIsAutoScrollEnabled] = useState(true);
  const [isHoverPaused, setIsHoverPaused] = useState(false);

  const [selectedView, setSelectedView] = useState<DiningView | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const sectionRefs = useRef<(HTMLElement | null)[]>([]);
  const elapsedRef = useRef(0);
  const isProgrammaticScrollRef = useRef(false);
  const programmaticTimerRef = useRef<number | null>(null);

  // Build top 3 unique, non-food interior/detail slides per dining space:
  // 1) Wide establishing hero view, 2) Alternate room angle, 3) Zoomed-in aesthetic detail
  const viewSlidesMap: ChapterSlide[][] = useMemo(
    () =>
      DINING_VIEWS.map((view) => {
        const altRoom = view.photos[0];
        const aestheticDetail = view.photos[3];
        return [
          {
            id: `${view.id}-hero-wide`,
            image: view.cardImage,
            alt: `${view.name} — wide establishing interior view at Savoré`,
            angle: 'Wide Establishing View',
            title: view.name,
            imagePosition: '76% center',
          },
          {
            id: `${view.id}-hero-angle`,
            image: altRoom.image,
            alt: `${view.name} — ${altRoom.title}`,
            angle: altRoom.angle,
            title: altRoom.title,
            imagePosition: altRoom.imagePosition,
            filterStyle: altRoom.filterStyle,
          },
          {
            id: `${view.id}-hero-detail`,
            image: aestheticDetail.image,
            alt: `${view.name} — ${aestheticDetail.title}`,
            angle: aestheticDetail.angle,
            title: aestheticDetail.title,
            imagePosition: aestheticDetail.imagePosition,
            filterStyle: aestheticDetail.filterStyle,
          },
        ];
      }),
    []
  );

  // Track preloaded URLs so each slide is requested at most once (no repeated bursts)
  const preloadedUrlsRef = useRef<Set<string>>(new Set());
  const activeSlideIdx = chapterSlides[activeChapter] ?? 0;

  // Preload only the single upcoming horizontal slide of the active chapter
  useEffect(() => {
    const slides = viewSlidesMap[activeChapter];
    if (!slides) return;
    const nextSlide = slides[(activeSlideIdx + 1) % slides.length];
    if (!nextSlide || preloadedUrlsRef.current.has(nextSlide.image)) return;
    preloadedUrlsRef.current.add(nextSlide.image);
    const img = new Image();
    img.decoding = 'async';
    img.onerror = () => {
      // Keep URL marked so failed images are never retried in a loop
    };
    img.src = nextSlide.image;
  }, [activeChapter, activeSlideIdx, viewSlidesMap]);

  // Gentle vertical proximity snap while viewing Gallery so footer stays accessible
  useEffect(() => {
    const html = document.documentElement;
    html.style.scrollSnapType = 'y proximity';
    return () => {
      html.style.scrollSnapType = '';
      cancelSmoothScroll();
      if (programmaticTimerRef.current) {
        window.clearTimeout(programmaticTimerRef.current);
      }
    };
  }, []);

  // Track which full-screen chapter is currently centered in viewport
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        let bestIdx = -1;
        let bestRatio = 0;
        for (const entry of entries) {
          if (entry.intersectionRatio > bestRatio) {
            bestRatio = entry.intersectionRatio;
            const attr = entry.target.getAttribute('data-gallery-chapter');
            if (attr !== null) bestIdx = Number(attr);
          }
        }
        if (bestIdx >= 0 && bestRatio >= 0.45) {
          setActiveChapter((prev) => (prev === bestIdx ? prev : bestIdx));
        }
      },
      { threshold: [0.35, 0.55, 0.75] }
    );

    sectionRefs.current.forEach((node) => {
      if (node) observer.observe(node);
    });

    return () => observer.disconnect();
  }, []);

  // Smooth vertical jump helper (marks scroll programmatic so manual-scroll listener won't pause auto-scroll)
  const scrollToChapter = useCallback((index: number, keepAutoScroll: boolean) => {
    const clamped = ((index % DINING_VIEWS.length) + DINING_VIEWS.length) % DINING_VIEWS.length;
    const target = sectionRefs.current[clamped];
    if (!target) return;

    if (!keepAutoScroll) {
      setIsAutoScrollEnabled(false);
    }

    isProgrammaticScrollRef.current = true;
    if (programmaticTimerRef.current) {
      window.clearTimeout(programmaticTimerRef.current);
    }
    programmaticTimerRef.current = window.setTimeout(() => {
      isProgrammaticScrollRef.current = false;
    }, 1250);

    setActiveChapter(clamped);
    setChapterSlides((prev) => {
      const next = [...prev];
      next[clamped] = 0;
      return next;
    });
    elapsedRef.current = 0;
    setProgress(0);

    smoothScrollToElement(target, 1050, () => {
      isProgrammaticScrollRef.current = false;
    });
  }, []);

  // Smart Pause on manual wheel / touch drag so the screen never fights the user
  useEffect(() => {
    const pauseOnManualScroll = () => {
      if (isProgrammaticScrollRef.current) return;
      if (selectedView !== null || lightboxIndex !== null) return;
      setIsAutoScrollEnabled((prev) => (prev ? false : prev));
    };

    window.addEventListener('wheel', pauseOnManualScroll, { passive: true });
    window.addEventListener('touchmove', pauseOnManualScroll, { passive: true });
    return () => {
      window.removeEventListener('wheel', pauseOnManualScroll);
      window.removeEventListener('touchmove', pauseOnManualScroll);
    };
  }, [selectedView, lightboxIndex]);

  const isModalOpen = selectedView !== null || lightboxIndex !== null;

  // Synchronized horizontal 3-photo cycle (~3s each = ~9s) -> smooth vertical advance -> loop to 01
  useEffect(() => {
    if (!isAutoScrollEnabled || isHoverPaused || isModalOpen) {
      return;
    }

    const timer = window.setInterval(() => {
      elapsedRef.current += TICK_MS;
      const pct = Math.min((elapsedRef.current / SLIDE_DURATION_MS) * 100, 100);
      setProgress(pct);

      if (elapsedRef.current >= SLIDE_DURATION_MS) {
        elapsedRef.current = 0;
        setProgress(0);

        setChapterSlides((prev) => {
          const currentSlide = prev[activeChapter] ?? 0;
          if (currentSlide < SLIDES_PER_VIEW - 1) {
            const next = [...prev];
            next[activeChapter] = currentSlide + 1;
            return next;
          }
          // Completed all 3 horizontal photos (~9s) -> advance vertically to next chapter (loops 06 -> 01)
          const nextChapter = (activeChapter + 1) % DINING_VIEWS.length;
          window.setTimeout(() => {
            scrollToChapter(nextChapter, true);
          }, 0);
          return prev;
        });
      }
    }, TICK_MS);

    return () => window.clearInterval(timer);
  }, [isAutoScrollEnabled, isHoverPaused, isModalOpen, activeChapter, scrollToChapter]);

  // Reliable ON/OFF Auto-Scroll Toggle (zero one-way lockouts, immediately resets & resumes)
  const handleToggleAutoScroll = () => {
    setIsAutoScrollEnabled((prev) => {
      const next = !prev;
      elapsedRef.current = 0;
      setProgress(0);
      if (next) {
        setIsHoverPaused(false);
        const currentNode = sectionRefs.current[activeChapter];
        if (currentNode) {
          isProgrammaticScrollRef.current = true;
          if (programmaticTimerRef.current) {
            window.clearTimeout(programmaticTimerRef.current);
          }
          programmaticTimerRef.current = window.setTimeout(() => {
            isProgrammaticScrollRef.current = false;
          }, 1150);
          smoothScrollToElement(currentNode, 950, () => {
            isProgrammaticScrollRef.current = false;
          });
        }
      }
      return next;
    });
  };

  // Manual horizontal slide change pauses auto-scroll cleanly so it never fights the user
  const handleSelectSlide = (chapterIdx: number, slideIdx: number) => {
    const wrapped = ((slideIdx % SLIDES_PER_VIEW) + SLIDES_PER_VIEW) % SLIDES_PER_VIEW;
    setIsAutoScrollEnabled(false);
    elapsedRef.current = 0;
    setProgress(0);
    setChapterSlides((prev) => {
      const next = [...prev];
      next[chapterIdx] = wrapped;
      return next;
    });
  };

  // Lightbox items for the currently open View Detail modal (6 unique non-food photos)
  const lightboxItems: GalleryItem[] = useMemo(() => {
    if (!selectedView) return [];
    return selectedView.photos.map((photo) => ({
      id: photo.id,
      title: photo.title,
      category: `${selectedView.name} · ${photo.angle}`,
      caption: photo.caption,
      image: photo.image,
      imagePosition: photo.imagePosition,
      filterStyle: photo.filterStyle,
      aspectClass: 'aspect-[4/3]',
      photographerNote: photo.photographerNote,
      viewName: selectedView.name,
    }));
  }, [selectedView]);

  return (
    <div className="page-enter relative bg-[#0B0908]">
      {/* Sleek Ultra-Thin Bottom-Edge Viewport Countdown Progress Line */}
      <div
        aria-hidden="true"
        className="fixed bottom-0 left-0 right-0 h-[2px] z-40 bg-[#F7F2E8]/10 pointer-events-none [transform:translateZ(0)]"
      >
        <div
          className="h-full bg-gradient-to-r from-[#9A6B2F] via-[#D6B270] to-[#F3E2BE] transition-[width] duration-75 ease-linear"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Floating Auto-Scroll ON/OFF Toggle — NEVER wrapped in pause-on-hover handlers */}
      <div className="fixed bottom-6 left-5 sm:left-8 z-40 flex items-center gap-2.5 [transform:translateZ(0)]">
        <button
          type="button"
          onClick={handleToggleAutoScroll}
          aria-pressed={isAutoScrollEnabled}
          className={`h-11 px-5 rounded-full border font-label text-[9.5px] inline-flex items-center gap-2.5 shadow-[0_14px_34px_rgba(0,0,0,0.55)] transition-colors duration-300 cursor-pointer whitespace-nowrap ${
            isAutoScrollEnabled
              ? 'bg-[#D6B270] text-[#0B0908] border-[#F3E2BE]'
              : 'bg-[#16120F]/94 text-[#F3E2BE] border-[#D6B270]/40 hover:border-[#F3E2BE]'
          }`}
        >
          {isAutoScrollEnabled ? (
            <>
              <Pause className="w-3.5 h-3.5 stroke-[1.7]" />
              <span>Auto-Scroll: ON</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 stroke-[1.7]" />
              <span>Auto-Scroll: OFF</span>
            </>
          )}
        </button>

        <span className="hidden sm:inline-flex h-11 px-4 rounded-full items-center bg-[#0B0908]/86 border border-[#D6B270]/22 font-display text-[10px] tracking-[0.2em] text-[#F3E2BE] tabular-nums">
          {String(activeChapter + 1).padStart(2, '0')} / {String(DINING_VIEWS.length).padStart(2, '0')}
        </span>
      </div>

      {/* Minimal Right-Edge Vertical Progress Dots (01–06) */}
      <nav
        aria-label="Dining spaces navigation"
        className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-40 flex flex-col items-end gap-3.5 [transform:translateZ(0)]"
      >
        {DINING_VIEWS.map((view, idx) => {
          const isActive = activeChapter === idx;
          return (
            <button
              key={view.id}
              type="button"
              onClick={() => scrollToChapter(idx, false)}
              aria-label={`Jump to ${view.name}`}
              aria-current={isActive ? 'true' : undefined}
              className="group flex items-center gap-2.5 cursor-pointer py-0.5 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#D6B270]"
            >
              <span
                className={`hidden md:inline font-label text-[8.5px] tracking-[0.18em] transition-all duration-300 ${
                  isActive
                    ? 'text-[#F3E2BE] opacity-100 translate-x-0'
                    : 'text-[#BFB5A4] opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0'
                }`}
              >
                0{idx + 1} · {view.shortTab}
              </span>
              <span
                className={`block rounded-full border transition-all duration-500 ${
                  isActive
                    ? 'w-2.5 h-6 bg-[#D6B270] border-[#F3E2BE] shadow-[0_0_12px_rgba(214,178,112,0.5)]'
                    : 'w-2 h-2 bg-transparent border-[#D6B270]/50 group-hover:border-[#F3E2BE] group-hover:bg-[#D6B270]/35'
                }`}
              />
            </button>
          );
        })}
      </nav>

      {/* 6 Full-Screen (100vh) Vertical Dining View Chapters */}
      {DINING_VIEWS.map((view, chapterIdx) => {
        const slides = viewSlidesMap[chapterIdx];
        const currentSlide = chapterSlides[chapterIdx] ?? 0;
        const isCurrentChapter = activeChapter === chapterIdx;

        return (
          <section
            key={view.id}
            ref={(el) => {
              sectionRefs.current[chapterIdx] = el;
            }}
            data-gallery-chapter={chapterIdx}
            aria-label={`${view.name} showcase`}
            style={{ scrollSnapAlign: 'start' }}
            className="relative w-full h-[100svh] min-h-[640px] max-h-[1200px] overflow-hidden bg-[#0B0908] border-b border-[#D6B270]/16"
          >
            {/* Full-Bleed Horizontal 3-Photo Cinematic Filmstrip (isolated GPU layer) */}
            <div
              className="absolute inset-0 z-0 isolate overflow-hidden [transform:translateZ(0)]"
              onMouseEnter={() => {
                if (isCurrentChapter) setIsHoverPaused(true);
              }}
              onMouseLeave={() => setIsHoverPaused(false)}
            >
              <div
                className="flex h-full w-full will-change-transform transition-transform duration-[1000ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ transform: `translate3d(-${currentSlide * 100}%, 0, 0)` }}
              >
                {slides.map((slide, sIdx) => {
                  const isActiveSlide = isCurrentChapter && sIdx === currentSlide;
                  const isSlideSelected = sIdx === currentSlide;
                  return (
                    <div
                      key={slide.id}
                      className="relative h-full w-full shrink-0 bg-[#0B0908] overflow-hidden"
                    >
                      <div
                        className={`w-full h-full will-change-transform transition-[opacity,transform] duration-[1050ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isSlideSelected
                            ? 'opacity-100 scale-100'
                            : 'opacity-45 scale-[1.03]'
                        }`}
                      >
                        <SafeImage
                          src={slide.image}
                          alt={slide.alt}
                          objectPosition={slide.imagePosition}
                          filterStyle={slide.filterStyle}
                          loading={isActiveSlide ? 'eager' : 'lazy'}
                          decoding={isActiveSlide ? 'sync' : 'async'}
                          fetchPriority={isActiveSlide ? 'high' : 'auto'}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Scoped directional scrim — dark ONLY behind bottom-left text & bottom strip */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 scrim-left"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%] z-10 scrim-bottom"
            />

            {/* Top Subtle Header Line (Active Photo Angle + Manual Horizontal Arrows) */}
            <div className="relative z-30 max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 pt-24 sm:pt-28 flex items-center justify-between gap-4 pointer-events-none [transform:translateZ(0)]">
              <div className="inline-flex items-center gap-3 px-4 py-2 bg-[#0B0908]/78 border border-[#D6B270]/25">
                <span className="font-display text-[10px] tracking-[0.22em] text-[#F3E2BE] tabular-nums">
                  {String(chapterIdx + 1).padStart(2, '0')} / {String(DINING_VIEWS.length).padStart(2, '0')}
                </span>
                <span className="text-[#D6B270]/45" aria-hidden="true">·</span>
                <span className="font-label text-[9px] text-[#D6B270]">
                  {slides[currentSlide]?.angle}
                </span>
              </div>

              <div className="inline-flex items-center gap-2 pointer-events-auto mr-6 sm:mr-10">
                <button
                  type="button"
                  onClick={() => handleSelectSlide(chapterIdx, currentSlide - 1)}
                  aria-label={`Previous photo of ${view.name}`}
                  className="w-10 h-10 flex items-center justify-center bg-[#0B0908]/78 border border-[#D6B270]/30 text-[#F7F2E8] hover:border-[#F3E2BE] hover:text-[#F3E2BE] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 stroke-[1.4]" />
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectSlide(chapterIdx, currentSlide + 1)}
                  aria-label={`Next photo of ${view.name}`}
                  className="w-10 h-10 flex items-center justify-center bg-[#0B0908]/78 border border-[#D6B270]/30 text-[#F7F2E8] hover:border-[#F3E2BE] hover:text-[#F3E2BE] transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 stroke-[1.4]" />
                </button>
              </div>
            </div>

            {/* Bottom Overlay / Details Strip — pinned on dedicated GPU layer so title NEVER disappears or lags */}
            <div className="absolute bottom-0 left-0 right-0 z-30 pb-24 sm:pb-[6.25rem] pt-10 px-8 md:px-14 lg:px-20 isolate [transform:translateZ(0)]">
              <div className="max-w-[1440px] mx-auto flex flex-col lg:flex-row lg:items-end justify-between gap-7">
                {/* Left Editorial Identity */}
                <div className="space-y-3.5 max-w-md lg:max-w-[42%]">
                  <div className="flex flex-wrap items-center gap-2.5 min-h-[18px]">
                    <span className="font-label text-[9px] text-[#D6B270] text-over-photo">
                      {view.accentLabel}
                    </span>
                    <span className="text-[#D6B270]/45" aria-hidden="true">·</span>
                    <span className="font-label text-[9px] text-[#E6DEC8]/90 text-over-photo">
                      {slides[currentSlide]?.title}
                    </span>
                  </div>

                  {/* Permanent Title — never tied to slide transition opacity/key */}
                  <h2 className="font-script text-[clamp(2.9rem,5.2vw,4.6rem)] leading-[1.18] text-[#F3E2BE] text-over-photo">
                    {view.name}
                  </h2>

                  <div
                    aria-hidden="true"
                    className={`gold-rule-tapered max-w-[180px] origin-left cine-rule-draw ${
                      isCurrentChapter ? 'is-visible' : ''
                    }`}
                  />

                  <p className="font-body italic text-[18px] sm:text-[20px] text-[#F7F2E8]/94 leading-[1.52] max-w-lg text-over-photo">
                    {view.teaser}
                  </p>

                  {/* Subtle capacity / mood / best-time pills matching existing palette */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#16120F]/84 border border-[#D6B270]/28 font-label text-[8.5px] text-[#F3E2BE]">
                      <Users className="w-3 h-3 text-[#D6B270] stroke-[1.4]" />
                      {view.capacity}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#16120F]/84 border border-[#D6B270]/28 font-label text-[8.5px] text-[#BFB5A4]">
                      <Sparkles className="w-3 h-3 text-[#D6B270] stroke-[1.4]" />
                      {view.atmosphere}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#16120F]/84 border border-[#D6B270]/28 font-label text-[8.5px] text-[#BFB5A4]">
                      <Clock className="w-3 h-3 text-[#D6B270] stroke-[1.4]" />
                      {view.bestTime}
                    </span>
                  </div>
                </div>

                {/* Right Horizontal Slide Progress Dots (1 · 2 · 3) + Dual Crisp CTAs */}
                <div className="flex flex-col items-start lg:items-end gap-5 shrink-0 mr-4 lg:mr-10">
                  {/* Horizontal Top-3 Slide Dots with Live Progress Hairline */}
                  <div
                    className="flex items-center gap-3"
                    role="tablist"
                    aria-label={`Photos of ${view.name}`}
                  >
                    {slides.map((slide, sIdx) => {
                      const active = currentSlide === sIdx;
                      const barPct =
                        isCurrentChapter && active
                          ? progress
                          : active
                            ? 100
                            : 0;
                      return (
                        <button
                          key={slide.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          aria-label={`Show photo ${sIdx + 1} of 3: ${slide.title}`}
                          onClick={() => handleSelectSlide(chapterIdx, sIdx)}
                          className="group flex items-center gap-2 cursor-pointer py-1 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#D6B270]"
                        >
                          <span
                            className={`font-display text-[10px] tracking-[0.16em] tabular-nums transition-colors ${
                              active ? 'text-[#F3E2BE]' : 'text-[#BFB5A4]/75 group-hover:text-[#F3E2BE]'
                            }`}
                          >
                            {sIdx + 1}
                          </span>
                          <span className="relative h-[2px] w-10 sm:w-14 bg-[#F7F2E8]/22 overflow-hidden">
                            <span
                              className="absolute inset-y-0 left-0 bg-[#D6B270] transition-[width] duration-75 ease-linear"
                              style={{ width: `${barPct}%` }}
                            />
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Two Crisp Action Buttons */}
                  <div className="relative z-20 flex flex-wrap items-center gap-3 pointer-events-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedView(view);
                        setLightboxIndex(null);
                      }}
                      className="relative z-20 btn-editorial-outline px-6 py-3.5 text-[10px] inline-flex items-center gap-2.5 cursor-pointer whitespace-nowrap"
                    >
                      <span>Explore 6 Photos &amp; Details</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onReserveView(view.name)}
                      className="relative z-20 gold-glow-btn px-7 py-3.5 text-[10px] inline-flex items-center gap-2.5 cursor-pointer whitespace-nowrap"
                    >
                      <span>Reserve a Table Here</span>
                      <ArrowRight className="w-3.5 h-3.5 stroke-[1.35]" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );
      })}

      {/* Full View Detail Modal (All 6 Distinct Non-Food Photos + Editorial Specs) */}
      <ViewDetailModal
        view={selectedView}
        suppressEsc={lightboxIndex !== null}
        onClose={() => {
          setSelectedView(null);
          setLightboxIndex(null);
          elapsedRef.current = 0;
          setProgress(0);
        }}
        onOpenPhoto={(idx) => setLightboxIndex(idx)}
        onReserveView={onReserveView}
      />

      {/* Full-Screen Lightbox Viewer with Counter, 1–6 Thumbnails & Angle Caption */}
      <LightboxModal
        items={lightboxItems}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onSelectIndex={(idx) => setLightboxIndex(idx)}
        onPrev={() =>
          setLightboxIndex((prev) =>
            prev === null ? null : (prev - 1 + lightboxItems.length) % lightboxItems.length
          )
        }
        onNext={() =>
          setLightboxIndex((prev) =>
            prev === null ? null : (prev + 1) % lightboxItems.length
          )
        }
        onReserveView={(name) => {
          setLightboxIndex(null);
          setSelectedView(null);
          onReserveView(name);
        }}
      />
    </div>
  );
}
