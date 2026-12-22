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
// Matched exactly to HomePage overview/glide (4500ms / 1020ms) & Gallery course pace (3000ms)
const OVERVIEW_HOLD_MS = 4500;
const COURSE_HOLD_MS = 3000;
const SCROLL_GLIDE_MS = 1020;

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
  const [isTabHidden, setIsTabHidden] = useState(
    () => (typeof document !== 'undefined' ? document.hidden : false)
  );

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
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);
  const isProgrammaticScrollRef = useRef(false);
  const programmaticTimerRef = useRef<number | null>(null);
  const activeChapterRef = useRef(activeChapter);

  useEffect(() => {
    activeChapterRef.current = activeChapter;
  }, [activeChapter]);

  const clearRaf = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    lastTickRef.current = null;
  }, []);

  const clearProgrammaticTimer = useCallback(() => {
    if (programmaticTimerRef.current !== null) {
      window.clearTimeout(programmaticTimerRef.current);
      programmaticTimerRef.current = null;
    }
  }, []);

  const resetProgress = useCallback(() => {
    elapsedRef.current = 0;
    lastTickRef.current = null;
    setProgress(0);
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    html.style.scrollSnapType = 'y proximity';
    return () => {
      html.style.scrollSnapType = '';
      clearRaf();
      clearProgrammaticTimer();
      cancelSmoothScroll();
    };
  }, [clearRaf, clearProgrammaticTimer]);

  // Pause cleanly when the browser tab is hidden so progress never jumps on return
  useEffect(() => {
    const onVis = () => setIsTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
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
        if (bestIdx >= 0 && bestRatio >= 0.42 && bestIdx !== activeChapterRef.current) {
          activeChapterRef.current = bestIdx;
          resetProgress();
          setActiveChapter(bestIdx);
        }
      },
      { threshold: [0.3, 0.5, 0.7] }
    );

    sectionRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [journey, resetProgress]);

  const scrollToChapter = useCallback(
    (index: number, keepAutoScroll: boolean) => {
      const clamped = ((index % totalChapters) + totalChapters) % totalChapters;
      const target = sectionRefs.current[clamped];
      if (!target) return;

      clearRaf();
      clearProgrammaticTimer();

      if (!keepAutoScroll) {
        setIsAutoScrollEnabled(false);
      }

      isProgrammaticScrollRef.current = true;
      programmaticTimerRef.current = window.setTimeout(() => {
        isProgrammaticScrollRef.current = false;
      }, SCROLL_GLIDE_MS + 230);

      activeChapterRef.current = clamped;
      setActiveChapter(clamped);
      resetProgress();

      smoothScrollToElement(target, SCROLL_GLIDE_MS, () => {
        isProgrammaticScrollRef.current = false;
      });
    },
    [totalChapters, clearRaf, clearProgrammaticTimer, resetProgress]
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

  const isActivelyTicking =
    isAutoScrollEnabled && !isHoverPaused && !isModalOpen && !isTabHidden;

  // Frame-accurate 60fps requestAnimationFrame loop matching HomePage exactly
  useEffect(() => {
    clearRaf();
    if (!isActivelyTicking) {
      return;
    }

    const holdDuration = activeChapter === 0 ? OVERVIEW_HOLD_MS : COURSE_HOLD_MS;

    const tick = (now: number) => {
      if (lastTickRef.current === null) {
        lastTickRef.current = now;
      }
      const delta = now - lastTickRef.current;
      lastTickRef.current = now;
      elapsedRef.current += delta;

      const pct = Math.min(100, (elapsedRef.current / holdDuration) * 100);
      setProgress(pct);

      if (elapsedRef.current >= holdDuration) {
        resetProgress();
        // Loop smoothly from final course directly back to Course I (chapter 1)
        const nextChapter = activeChapter >= courses.length ? 1 : activeChapter + 1;
        scrollToChapter(nextChapter, true);
        return;
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);

    return () => {
      clearRaf();
    };
  }, [isActivelyTicking, activeChapter, courses.length, scrollToChapter, clearRaf, resetProgress]);

  const handleToggleAutoScroll = useCallback(() => {
    clearRaf();
    clearProgrammaticTimer();

    setIsAutoScrollEnabled((prev) => {
      const next = !prev;
      if (next) {
        setIsHoverPaused(false);
        resetProgress();
        const currentNode = sectionRefs.current[activeChapterRef.current];
        if (currentNode) {
          isProgrammaticScrollRef.current = true;
          programmaticTimerRef.current = window.setTimeout(() => {
            isProgrammaticScrollRef.current = false;
          }, SCROLL_GLIDE_MS + 180);
          smoothScrollToElement(currentNode, SCROLL_GLIDE_MS, () => {
            isProgrammaticScrollRef.current = false;
          });
        }
      }
      return next;
    });
  }, [clearRaf, clearProgrammaticTimer, resetProgress]);

  const isCurrent = (idx: number) => (activeChapter === idx ? 'is-visible' : '');
  const stageClass = (idx: number) =>
    `cine-chapter-stage ${activeChapter === idx ? 'is-current' : 'is-departing'}`;

  const activeBadge =
    activeChapter === 0
      ? 'Overview'
      : `Course ${courses[activeChapter - 1]?.number ?? ''}`;

  return (
    <div className="page-enter relative bg-[#0B0908]">
      {/* Sleek Ultra-Thin Bottom-Edge Viewport Countdown Progress Line (exact HomePage match) */}
      <div
        aria-hidden="true"
        className="fixed bottom-0 left-0 right-0 h-[2px] z-40 bg-[#F7F2E8]/10 pointer-events-none [transform:translateZ(0)]"
      >
        <div
          className="h-full bg-gradient-to-r from-[#9A6B2F] via-[#D6B270] to-[#F3E2BE]"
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
                className="absolute inset-x-0 top-0 bg-[#D6B270]"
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
                    className="absolute inset-x-0 top-0 bg-[#D6B270]"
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
                    clearRaf();
                    setJourney('classic');
                    resetProgress();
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
                    clearRaf();
                    setJourney('vegetarian');
                    resetProgress();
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

      {/* ================= COURSES I – VII (FULL-BLEED ALTERNATING FOCAL CHAPTERS) ================= */}
      {courses.map((course, idx) => {
        const chapterIdx = idx + 1;
        const isTextRight = idx % 2 === 1;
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
            className="relative min-h-screen w-full flex items-center overflow-hidden border-b border-[#D6B270]/16 bg-[#0B0908] py-24 lg:py-28"
          >
            {/* Full-bleed edge-to-edge dish photography with focal dish offset away from text */}
            <div className={`absolute inset-0 z-0 overflow-hidden cine-media-settle ${rev}`}>
              <img
                src={course.image}
                alt=""
                aria-hidden="true"
                loading={activeChapter === chapterIdx ? 'eager' : 'lazy'}
                className="hidden md:block absolute inset-0 w-full h-full object-cover scale-110 blur-[22px] opacity-42 brightness-[0.52] pointer-events-none"
              />
              <div
                className={`absolute inset-0 overflow-hidden ${
                  isTextRight
                    ? 'focal-shift-left focal-mask-left'
                    : 'focal-shift-right focal-mask-right'
                }`}
                style={{ ['--focal-shift' as string]: '20%' }}
              >
                <SafeImage
                  src={course.image}
                  alt={course.title}
                  objectPosition={isTextRight ? '22% center' : '78% center'}
                  loading={activeChapter === chapterIdx ? 'eager' : 'lazy'}
                  fetchPriority={activeChapter === chapterIdx ? 'high' : 'auto'}
                  className="w-full h-full object-cover"
                />
              </div>
              <div
                aria-hidden="true"
                className={`absolute inset-0 pointer-events-none ${
                  isTextRight ? 'scrim-right' : 'scrim-left'
                }`}
              />
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-28 scrim-bottom-tight pointer-events-none"
              />
            </div>

            <article
              className={`relative z-10 max-w-[1440px] mx-auto w-full pb-12 flex ${
                isTextRight
                  ? 'justify-end px-8 md:px-14 lg:pl-20 lg:pr-24'
                  : 'justify-start px-8 md:px-14 lg:px-20'
              } ${stageClass(chapterIdx)}`}
              onMouseEnter={() => {
                if (activeChapter === chapterIdx) setIsHoverPaused(true);
              }}
              onMouseLeave={() => setIsHoverPaused(false)}
            >
              <div className="w-full max-w-md lg:max-w-[42%] space-y-5">
                <div className={`flex flex-wrap items-center gap-3.5 chapter-reveal ${rev}`}>
                  <span className="font-display text-sm sm:text-base tracking-[0.26em] text-[#D6B270] tabular-nums uppercase text-over-photo">
                    COURSE {course.number}
                  </span>
                  <span className={`h-px w-10 bg-[#D6B270]/60 origin-left cine-rule-draw ${rev}`} />
                  <span className="font-label text-[10px] text-[#E6DEC8]/90 text-over-photo">
                    {course.subtitle}
                  </span>
                </div>

                <h2 className={`font-script text-[clamp(2.9rem,4.9vw,4.4rem)] text-[#F7F2E8] leading-[1.22] text-over-photo chapter-reveal chapter-delay-1 ${rev}`}>
                  {course.title}
                </h2>

                <div className={`gold-rule-tapered max-w-[180px] origin-left cine-rule-draw ${rev}`} />

                <p className={`font-body text-[18px] text-[#E8DFCE] leading-[1.74] text-over-photo chapter-reveal chapter-delay-2 ${rev}`}>
                  {course.description}
                </p>

                {course.allergens.length > 0 && (
                  <p className={`font-label text-[9px] text-[#D8CFC0]/85 text-over-photo chapter-reveal chapter-delay-2 ${rev}`}>
                    Contains · {course.allergens.join(' / ')}
                  </p>
                )}

                {activePairing && (
                  <div className={`pt-5 border-t border-[#D6B270]/22 flex items-start gap-3 chapter-reveal chapter-delay-3 ${rev}`}>
                    <Wine className="w-4 h-4 text-[#D6B270] shrink-0 mt-1 stroke-[1.3]" />
                    <div>
                      <p className="font-label text-[9px] text-[#D6B270] text-over-photo">
                        {pairingMode === 'wine' ? 'Sommelier Accord' : 'Botanical Elixir Accord'}
                      </p>
                      <p className="font-heading italic text-[19px] text-[#F3E2BE] mt-1 leading-[1.48] text-over-photo">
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
