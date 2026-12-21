import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Pause, Play, Wine } from 'lucide-react';
import { CLASSIC_TASTING_COURSES, VEG_TASTING_COURSES } from '../data/restaurantData';
import { SafeImage } from '../components/SafeImage';
import { cancelSmoothScroll, smoothScrollToElement } from '../utils/smoothScroll';

interface TastingMenuPageProps {
  onReserveChefsTable: () => void;
  isModalOpen?: boolean;
}

const BASE_PRICE = 185;
const WINE_PAIRING_ADDON = 95;
const ELIXIR_PAIRING_ADDON = 55;
const TICK_MS = 50;
const OVERVIEW_HOLD_MS = 5200;
const COURSE_HOLD_MS = 4800;

export function TastingMenuPage({
  onReserveChefsTable,
  isModalOpen = false,
}: TastingMenuPageProps) {
  const [journey, setJourney] = useState<'classic' | 'vegetarian'>('classic');
  const [pairingMode, setPairingMode] = useState<'none' | 'wine' | 'elixir'>('wine');
  const [activeChapter, setActiveChapter] = useState(0); // 0 = overview, 1..7 = Course I..VII
  const [progress, setProgress] = useState(0);
  const [isAutoScrollEnabled, setIsAutoScrollEnabled] = useState(true);
  const [isHoverPaused, setIsHoverPaused] = useState(false);

  const courses = journey === 'classic' ? CLASSIC_TASTING_COURSES : VEG_TASTING_COURSES;
  const totalChapters = courses.length + 1;
  const addonPrice =
    pairingMode === 'wine'
      ? WINE_PAIRING_ADDON
      : pairingMode === 'elixir'
        ? ELIXIR_PAIRING_ADDON
        : 0;
  const totalPerGuest = BASE_PRICE + addonPrice;

  const sectionRefs = useRef<(HTMLElement | null)[]>([]);
  const elapsedRef = useRef(0);
  const isProgrammaticScrollRef = useRef(false);
  const programmaticTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const html = document.documentElement;
    html.style.scrollSnapType = 'y proximity';
    return () => {
      html.style.scrollSnapType = '';
      cancelSmoothScroll();
      if (programmaticTimerRef.current !== null) {
        window.clearTimeout(programmaticTimerRef.current);
        programmaticTimerRef.current = null;
      }
    };
  }, []);

  // Track which chapter / course is centered in viewport
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        let bestIdx = -1;
        let bestRatio = 0;
        for (const entry of entries) {
          if (entry.intersectionRatio > bestRatio) {
            bestRatio = entry.intersectionRatio;
            const attr = entry.target.getAttribute('data-tasting-chapter');
            if (attr !== null) bestIdx = Number(attr);
          }
        }
        if (bestIdx >= 0 && bestRatio >= 0.42) {
          setActiveChapter((prev) => {
            if (prev === bestIdx) return prev;
            elapsedRef.current = 0;
            setProgress(0);
            return bestIdx;
          });
        }
      },
      { threshold: [0.3, 0.5, 0.7] }
    );

    sectionRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [journey]);

  const scrollToChapter = useCallback(
    (index: number, keepAutoScroll: boolean) => {
      const clamped = ((index % totalChapters) + totalChapters) % totalChapters;
      const target = sectionRefs.current[clamped];
      if (!target) return;

      if (!keepAutoScroll) {
        setIsAutoScrollEnabled(false);
      }

      isProgrammaticScrollRef.current = true;
      if (programmaticTimerRef.current !== null) {
        window.clearTimeout(programmaticTimerRef.current);
      }
      programmaticTimerRef.current = window.setTimeout(() => {
        isProgrammaticScrollRef.current = false;
      }, 1200);

      setActiveChapter(clamped);
      elapsedRef.current = 0;
      setProgress(0);

      smoothScrollToElement(target, 1020, () => {
        isProgrammaticScrollRef.current = false;
      });
    },
    [totalChapters]
  );

  // Smart pause on manual scroll or touch drag
  useEffect(() => {
    const pauseOnManualScroll = () => {
      if (isProgrammaticScrollRef.current || isModalOpen) return;
      setIsAutoScrollEnabled((prev) => (prev ? false : prev));
    };

    window.addEventListener('wheel', pauseOnManualScroll, { passive: true });
    window.addEventListener('touchmove', pauseOnManualScroll, { passive: true });
    return () => {
      window.removeEventListener('wheel', pauseOnManualScroll);
      window.removeEventListener('touchmove', pauseOnManualScroll);
    };
  }, [isModalOpen]);

  // Course-by-course auto-scroll timer (loops back to Course I after final course)
  useEffect(() => {
    if (!isAutoScrollEnabled || isHoverPaused || isModalOpen) {
      return;
    }

    const holdDuration = activeChapter === 0 ? OVERVIEW_HOLD_MS : COURSE_HOLD_MS;
    const timer = window.setInterval(() => {
      elapsedRef.current += TICK_MS;
      const pct = Math.min((elapsedRef.current / holdDuration) * 100, 100);
      setProgress(pct);

      if (elapsedRef.current >= holdDuration) {
        elapsedRef.current = 0;
        setProgress(0);
        // Loop smoothly from final course directly back to Course I (chapter 1)
        const nextChapter = activeChapter >= courses.length ? 1 : activeChapter + 1;
        scrollToChapter(nextChapter, true);
      }
    }, TICK_MS);

    return () => window.clearInterval(timer);
  }, [isAutoScrollEnabled, isHoverPaused, isModalOpen, activeChapter, courses.length, scrollToChapter]);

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
          if (programmaticTimerRef.current !== null) {
            window.clearTimeout(programmaticTimerRef.current);
          }
          programmaticTimerRef.current = window.setTimeout(() => {
            isProgrammaticScrollRef.current = false;
          }, 1100);
          smoothScrollToElement(currentNode, 960, () => {
            isProgrammaticScrollRef.current = false;
          });
        }
      }
      return next;
    });
  };

  const isCurrent = (idx: number) => (activeChapter === idx ? 'is-visible' : '');
  const stageClass = (idx: number) =>
    `cine-chapter-stage ${activeChapter === idx ? 'is-current' : 'is-departing'}`;

  const activeBadge =
    activeChapter === 0
      ? 'Overview'
      : `Course ${courses[activeChapter - 1]?.number ?? ''}`;

  return (
    <div className="page-enter relative bg-[#0B0908]">
      {/* Ultra-Thin Bottom-Edge Gold Countdown Progress Line */}
      <div
        aria-hidden="true"
        className="fixed bottom-0 left-0 right-0 h-[2px] z-40 bg-[#F7F2E8]/10 pointer-events-none [transform:translateZ(0)]"
      >
        <div
          className="h-full bg-gradient-to-r from-[#9A6B2F] via-[#D6B270] to-[#F3E2BE] transition-[width] duration-75 ease-linear"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Floating Auto-Scroll ON/OFF Pill (matching Gallery & Story) */}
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
          {activeBadge}
        </span>
      </div>

      {/* Minimal Right-Edge Vertical Course Progress Dots */}
      <nav
        aria-label="Tasting courses navigation"
        className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-40 flex flex-col items-end gap-3 [transform:translateZ(0)]"
      >
        <button
          type="button"
          onClick={() => scrollToChapter(0, false)}
          aria-label="Jump to Tasting Overview"
          aria-current={activeChapter === 0 ? 'true' : undefined}
          className="group flex items-center gap-2.5 cursor-pointer py-0.5 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#D6B270]"
        >
          <span
            className={`hidden md:inline font-label text-[8.5px] tracking-[0.18em] transition-all duration-300 ${
              activeChapter === 0
                ? 'text-[#F3E2BE] opacity-100 translate-x-0'
                : 'text-[#BFB5A4] opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0'
            }`}
          >
            Overview
          </span>
          <span
            className={`relative block overflow-hidden rounded-full border transition-all duration-500 ${
              activeChapter === 0
                ? 'w-2.5 h-6 bg-[#F7F2E8]/15 border-[#F3E2BE] shadow-[0_0_12px_rgba(214,178,112,0.45)]'
                : 'w-2 h-2 bg-transparent border-[#D6B270]/50 group-hover:border-[#F3E2BE] group-hover:bg-[#D6B270]/35'
            }`}
          >
            {activeChapter === 0 && (
              <span
                className="absolute inset-x-0 top-0 bg-[#D6B270] transition-[height] duration-75 ease-linear"
                style={{ height: `${progress}%` }}
              />
            )}
          </span>
        </button>

        {courses.map((course, idx) => {
          const chapterIdx = idx + 1;
          const isActive = activeChapter === chapterIdx;
          return (
            <button
              key={`${journey}-dot-${course.number}`}
              type="button"
              onClick={() => scrollToChapter(chapterIdx, false)}
              aria-label={`Jump to Course ${course.number}: ${course.title}`}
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
                Course {course.number}
              </span>
              <span
                className={`relative block overflow-hidden rounded-full border transition-all duration-500 ${
                  isActive
                    ? 'w-2.5 h-6 bg-[#F7F2E8]/15 border-[#F3E2BE] shadow-[0_0_12px_rgba(214,178,112,0.45)]'
                    : 'w-2 h-2 bg-transparent border-[#D6B270]/50 group-hover:border-[#F3E2BE] group-hover:bg-[#D6B270]/35'
                }`}
              >
                {isActive && (
                  <span
                    className="absolute inset-x-0 top-0 bg-[#D6B270] transition-[height] duration-75 ease-linear"
                    style={{ height: `${progress}%` }}
                  />
                )}
              </span>
            </button>
          );
        })}
      </nav>

      {/* ================= OVERVIEW HERO (CHAPTER 00) ================= */}
      <section
        ref={(el) => {
          sectionRefs.current[0] = el;
        }}
        data-tasting-chapter={0}
        style={{ scrollSnapAlign: 'start' }}
        className="relative min-h-screen w-full flex items-center border-b border-[#D6B270]/16 pt-20 pb-20"
      >
        <div
          className={`max-w-[1440px] mx-auto w-full px-6 sm:px-10 lg:px-14 grid grid-cols-1 lg:grid-cols-12 gap-12 items-end ${stageClass(0)}`}
        >
          <div className="lg:col-span-7 space-y-4">
            <p className={`chapter-reveal ${isCurrent(0)} font-script text-[32px] leading-[1.45] text-[#D6B270]`}>
              Ambrosia · Winter 2026
            </p>
            <h1 className={`chapter-reveal chapter-delay-1 ${isCurrent(0)} font-heading text-[clamp(2.6rem,5.2vw,4.6rem)] leading-[1.08] text-[#F7F2E8]`}>
              Seven-Course <em className="italic text-[#F3E2BE]">Tasting Journey</em>
            </h1>
            <div className={`gold-rule-tapered max-w-xs origin-left cine-rule-draw ${isCurrent(0)}`} />
            <p className={`chapter-reveal chapter-delay-2 ${isCurrent(0)} font-body text-[18px] text-[#BFB5A4] leading-[1.78] max-w-2xl`}>
              An unhurried two-and-a-half-hour procession through coastal broths, live-fire embers, heirloom grain, and Mysore cacao. Offered in both Classic Hearth and Botanical Vegetarian editions.
            </p>
          </div>

          {/* Interactive Controls & Dynamic Price */}
          <div
            className={`lg:col-span-5 glass-surface rounded-[1px] p-7 sm:p-9 space-y-6 chapter-reveal chapter-delay-2 ${isCurrent(0)}`}
            onMouseEnter={() => {
              if (activeChapter === 0) setIsHoverPaused(true);
            }}
            onMouseLeave={() => setIsHoverPaused(false)}
          >
            <div className="flex items-baseline justify-between gap-4 pb-5 border-b border-[#D6B270]/16">
              <div>
                <p className="font-label text-[9px] text-[#BFB5A4]">Tasting Experience</p>
                <p className="font-heading text-2xl italic text-[#F3E2BE] mt-0.5">
                  {journey === 'classic' ? 'Classic Hearth' : 'Vegetarian Botanical'}
                </p>
              </div>
              <div className="text-right">
                <p className="font-display text-4xl font-normal text-[#F7F2E8] tabular-nums">
                  ${totalPerGuest}
                </p>
                <p className="font-label text-[9px] text-[#BFB5A4] mt-0.5">Per Guest</p>
              </div>
            </div>

            {/* Journey Switch */}
            <div className="space-y-2.5">
              <p className="font-label text-[9px] text-[#BFB5A4]">Menu Edition</p>
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#0B0908]/80 border border-[#D6B270]/20 rounded-[1px]">
                <button
                  type="button"
                  onClick={() => {
                    setJourney('classic');
                    elapsedRef.current = 0;
                    setProgress(0);
                  }}
                  className={`font-label py-2.5 text-[9px] rounded-[1px] transition-colors duration-300 cursor-pointer ${
                    journey === 'classic'
                      ? 'bg-[#D6B270] text-[#0B0908]'
                      : 'text-[#BFB5A4] hover:text-[#F7F2E8]'
                  }`}
                >
                  Classic Hearth
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setJourney('vegetarian');
                    elapsedRef.current = 0;
                    setProgress(0);
                  }}
                  className={`font-label py-2.5 text-[9px] rounded-[1px] transition-colors duration-300 cursor-pointer ${
                    journey === 'vegetarian'
                      ? 'bg-[#D6B270] text-[#0B0908]'
                      : 'text-[#BFB5A4] hover:text-[#F7F2E8]'
                  }`}
                >
                  Vegetarian
                </button>
              </div>
            </div>

            {/* Pairing Add-on Switch */}
            <div className="space-y-2.5">
              <p className="font-label text-[9px] text-[#BFB5A4]">Optional Beverage Flight</p>
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#0B0908]/80 border border-[#D6B270]/20 rounded-[1px]">
                {(
                  [
                    ['none', 'None'],
                    ['elixir', 'Elixirs +$55'],
                    ['wine', 'Wine +$95'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPairingMode(id)}
                    className={`font-label py-2.5 px-1 text-[9px] rounded-[1px] transition-colors duration-300 cursor-pointer whitespace-nowrap ${
                      pairingMode === id
                        ? 'bg-[#9A6B2F]/45 text-[#F3E2BE] border border-[#D6B270]/45'
                        : 'text-[#BFB5A4] hover:text-[#F7F2E8] border border-transparent'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onReserveChefsTable}
              className="w-full gold-glow-btn py-4 px-6 text-[10px] inline-flex items-center justify-center gap-3 cursor-pointer"
            >
              <span>Reserve the Chef’s Table</span>
              <ArrowRight className="w-3.5 h-3.5 stroke-[1.4]" />
            </button>
          </div>
        </div>
      </section>

      {/* ================= COURSES I – VII (FULL-VIEWPORT FOCAL CHAPTERS) ================= */}
      {courses.map((course, idx) => {
        const chapterIdx = idx + 1;
        const isEven = idx % 2 === 1;
        const isFinal = idx === courses.length - 1;
        const activePairing =
          pairingMode === 'wine'
            ? course.winePairing
            : pairingMode === 'elixir'
              ? course.elixirPairing
              : null;
        const rev = isCurrent(chapterIdx);

        return (
          <section
            key={`${journey}-${course.number}`}
            ref={(el) => {
              sectionRefs.current[chapterIdx] = el;
            }}
            data-tasting-chapter={chapterIdx}
            style={{ scrollSnapAlign: 'start' }}
            className="relative min-h-screen w-full flex items-center border-b border-[#D6B270]/16 bg-[#0B0908] py-24 lg:py-28"
          >
            <article
              className={`max-w-[1320px] mx-auto w-full px-6 sm:px-10 lg:px-14 pb-12 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center ${stageClass(chapterIdx)}`}
              onMouseEnter={() => {
                if (activeChapter === chapterIdx) setIsHoverPaused(true);
              }}
              onMouseLeave={() => setIsHoverPaused(false)}
            >
              <div className={`lg:col-span-6 ${isEven ? 'lg:order-2' : 'lg:order-1'}`}>
                <div className="relative group aspect-[4/3] card-gold-border p-3">
                  <div className="editorial-bracket top-3 left-3 border-t border-l" aria-hidden="true" />
                  <div className="editorial-bracket bottom-3 right-3 border-b border-r" aria-hidden="true" />
                  <div className={`relative w-full h-full overflow-hidden rounded-[1px] warm-vignette cine-media-settle ${rev}`}>
                    <SafeImage
                      src={course.image}
                      alt={course.title}
                      objectPosition={course.imagePosition}
                      loading={activeChapter === chapterIdx ? 'eager' : 'lazy'}
                      fetchPriority={activeChapter === chapterIdx ? 'high' : 'auto'}
                      className="luxury-img-zoom"
                    />
                  </div>
                </div>
              </div>

              <div
                className={`lg:col-span-6 space-y-5 ${
                  isEven ? 'lg:order-1 lg:pr-8' : 'lg:order-2 lg:pl-8'
                }`}
              >
                <div className={`flex flex-wrap items-center gap-4 chapter-reveal ${rev}`}>
                  <span className="font-display text-sm sm:text-base tracking-[0.26em] text-[#D6B270] tabular-nums uppercase">
                    COURSE {course.number}
                  </span>
                  <span className={`h-px w-12 bg-[#D6B270]/55 origin-center cine-rule-draw ${rev}`} />
                  <span className="font-label text-[10px] text-[#BFB5A4]">
                    {course.subtitle}
                  </span>
                </div>

                <h2 className={`font-script text-[clamp(2.9rem,5vw,4.4rem)] text-[#F7F2E8] leading-[1.28] chapter-reveal chapter-delay-1 ${rev}`}>
                  {course.title}
                </h2>

                <div className={`gold-rule-tapered max-w-[180px] origin-center cine-rule-draw ${rev}`} />

                <p className={`font-body text-[18px] text-[#BFB5A4] leading-[1.78] chapter-reveal chapter-delay-2 ${rev}`}>
                  {course.description}
                </p>

                {course.allergens.length > 0 && (
                  <p className={`font-label text-[9px] text-[#BFB5A4]/75 chapter-reveal chapter-delay-2 ${rev}`}>
                    Contains · {course.allergens.join(' / ')}
                  </p>
                )}

                {activePairing && (
                  <div className={`pt-5 border-t border-[#D6B270]/16 flex items-start gap-3 chapter-reveal chapter-delay-3 ${rev}`}>
                    <Wine className="w-4 h-4 text-[#D6B270] shrink-0 mt-1 stroke-[1.3]" />
                    <div>
                      <p className="font-label text-[9px] text-[#D6B270]">
                        {pairingMode === 'wine' ? 'Sommelier Accord' : 'Botanical Elixir Accord'}
                      </p>
                      <p className="font-heading italic text-[19px] text-[#F3E2BE] mt-1 leading-[1.5]">
                        {activePairing}
                      </p>
                    </div>
                  </div>
                )}

                {isFinal && (
                  <div className={`pt-4 chapter-reveal chapter-delay-4 ${rev}`}>
                    <button
                      type="button"
                      onClick={onReserveChefsTable}
                      className="gold-glow-btn px-8 py-4 text-[10px] inline-flex items-center gap-3 cursor-pointer"
                    >
                      <span>Reserve the Chef’s Table · ${totalPerGuest} / Guest</span>
                      <ArrowRight className="w-3.5 h-3.5 stroke-[1.4]" />
                    </button>
                  </div>
                )}
              </div>
            </article>
          </section>
        );
      })}
    </div>
  );
}
