import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Pause, Play } from 'lucide-react';
import { ASSETS, CULINARY_MASTERS, MILESTONES } from '../data/restaurantData';
import { ChefProfile, PageRoute } from '../types';
import { SafeImage } from '../components/SafeImage';
import { cancelSmoothScroll, smoothScrollToElement } from '../utils/smoothScroll';

interface AboutPageProps {
  onNavigate: (route: PageRoute) => void;
  onInspectChef: (chef: ChefProfile) => void;
  isModalOpen?: boolean;
}

const TICK_MS = 50;
const CHEF_HIGHLIGHT_MS = 2400;
const CHAPTERS = [
  { id: 'heritage', shortTab: 'Heritage', durationMs: 5500 },
  { id: 'chefs', shortTab: 'Masters', durationMs: CHEF_HIGHLIGHT_MS * CULINARY_MASTERS.length },
  { id: 'provenance', shortTab: 'Craft', durationMs: 5500 },
  { id: 'milestones', shortTab: 'History', durationMs: 6000 },
] as const;

export function AboutPage({
  onNavigate,
  onInspectChef,
  isModalOpen = false,
}: AboutPageProps) {
  const [activeChapter, setActiveChapter] = useState(0);
  const [activeChefIdx, setActiveChefIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isAutoScrollEnabled, setIsAutoScrollEnabled] = useState(true);
  const [isHoverPaused, setIsHoverPaused] = useState(false);

  const sectionRefs = useRef<(HTMLElement | null)[]>([]);
  const elapsedRef = useRef(0);
  const isProgrammaticScrollRef = useRef(false);
  const programmaticTimerRef = useRef<number | null>(null);

  // Clear timers & active scroll animations on unmount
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

  // Track active full-viewport chapter via IntersectionObserver
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        let bestIdx = -1;
        let bestRatio = 0;
        for (const entry of entries) {
          if (entry.intersectionRatio > bestRatio) {
            bestRatio = entry.intersectionRatio;
            const attr = entry.target.getAttribute('data-story-chapter');
            if (attr !== null) bestIdx = Number(attr);
          }
        }
        if (bestIdx >= 0 && bestRatio >= 0.42) {
          setActiveChapter((prev) => {
            if (prev === bestIdx) return prev;
            elapsedRef.current = 0;
            setProgress(0);
            if (bestIdx === 1) setActiveChefIdx(0);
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
  }, []);

  const scrollToChapter = useCallback((index: number, keepAutoScroll: boolean) => {
    const clamped = ((index % CHAPTERS.length) + CHAPTERS.length) % CHAPTERS.length;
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
    if (clamped === 1) setActiveChefIdx(0);
    elapsedRef.current = 0;
    setProgress(0);

    smoothScrollToElement(target, 1020, () => {
      isProgrammaticScrollRef.current = false;
    });
  }, []);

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

  // Single clean auto-scroll interval (cycles chefs sequentially inside Chapter 02, then loops to top)
  useEffect(() => {
    if (!isAutoScrollEnabled || isHoverPaused || isModalOpen) {
      return;
    }

    const chapterDuration = CHAPTERS[activeChapter]?.durationMs ?? 5500;
    const timer = window.setInterval(() => {
      elapsedRef.current += TICK_MS;
      const pct = Math.min((elapsedRef.current / chapterDuration) * 100, 100);
      setProgress(pct);

      if (activeChapter === 1) {
        const nextChef = Math.min(
          CULINARY_MASTERS.length - 1,
          Math.floor(elapsedRef.current / CHEF_HIGHLIGHT_MS)
        );
        setActiveChefIdx((prev) => (prev === nextChef ? prev : nextChef));
      }

      if (elapsedRef.current >= chapterDuration) {
        elapsedRef.current = 0;
        setProgress(0);
        const nextChapter = (activeChapter + 1) % CHAPTERS.length;
        scrollToChapter(nextChapter, true);
      }
    }, TICK_MS);

    return () => window.clearInterval(timer);
  }, [isAutoScrollEnabled, isHoverPaused, isModalOpen, activeChapter, scrollToChapter]);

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

  const stageClass = (idx: number) =>
    `cine-chapter-stage ${activeChapter === idx ? 'is-current' : 'is-departing'}`;
  const isCurrent = (idx: number) => (activeChapter === idx ? 'is-visible' : '');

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

      {/* Floating Auto-Scroll ON/OFF Pill (matching Gallery) */}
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
          {String(activeChapter + 1).padStart(2, '0')} / {String(CHAPTERS.length).padStart(2, '0')}
        </span>
      </div>

      {/* Minimal Right-Edge Vertical Progress Dots */}
      <nav
        aria-label="Story chapters navigation"
        className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-40 flex flex-col items-end gap-3.5 [transform:translateZ(0)]"
      >
        {CHAPTERS.map((chapter, idx) => {
          const isActive = activeChapter === idx;
          return (
            <button
              key={chapter.id}
              type="button"
              onClick={() => scrollToChapter(idx, false)}
              aria-label={`Jump to ${chapter.shortTab}`}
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
                0{idx + 1} · {chapter.shortTab}
              </span>
              <span
                className={`relative block overflow-hidden rounded-full border transition-all duration-500 ${
                  isActive
                    ? 'w-2.5 h-7 bg-[#F7F2E8]/15 border-[#F3E2BE] shadow-[0_0_12px_rgba(214,178,112,0.45)]'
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

      {/* ================= CHAPTER 01: HERITAGE HERO ================= */}
      <section
        ref={(el) => {
          sectionRefs.current[0] = el;
        }}
        data-story-chapter={0}
        style={{ scrollSnapAlign: 'start' }}
        className="relative min-h-screen w-full flex items-end overflow-hidden border-b border-[#D6B270]/16 pt-20"
      >
        <div className={`absolute inset-0 cine-media-settle ${isCurrent(0)}`}>
          <SafeImage
            src={ASSETS.heroDining}
            alt="The candlelit salon inside Savoré"
            objectPosition="72% 45%"
            loading="eager"
            fetchPriority="high"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0908] via-[#0B0908]/45 to-[#0B0908]/25 pointer-events-none" />
        </div>

        <div
          className={`relative z-10 w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 pb-24 sm:pb-28 space-y-4 ${stageClass(0)}`}
        >
          <p className={`chapter-reveal ${isCurrent(0)} font-label text-[10px] text-[#D6B270]`}>
            Meraki · Our Story · Chapter I
          </p>
          <h1
            className={`chapter-reveal chapter-delay-1 ${isCurrent(0)} font-script text-[clamp(3.3rem,6.4vw,5.6rem)] text-[#F3E2BE] max-w-3xl leading-[1.28]`}
          >
            Rooted in heirloom craft, tempered by candlelight
          </h1>
          <div className={`gold-rule-tapered max-w-xs origin-left cine-rule-draw ${isCurrent(0)}`} />
          <p className={`chapter-reveal chapter-delay-2 ${isCurrent(0)} font-body text-[18px] text-[#BFB5A4] leading-[1.78] max-w-xl`}>
            Born from a love of live wood fire, heirloom reductions, and unhurried evenings, Savoré welcomes guests into an intimate sanctuary where every detail lingers.
          </p>
        </div>
      </section>

      {/* ================= CHAPTER 02: MEET THE CULINARY MASTERS (SEQUENTIAL HIGHLIGHT) ================= */}
      <section
        ref={(el) => {
          sectionRefs.current[1] = el;
        }}
        data-story-chapter={1}
        style={{ scrollSnapAlign: 'start' }}
        className="relative min-h-screen w-full flex items-center bg-[#0E0B09] border-b border-[#D6B270]/16 py-24 lg:py-28"
      >
        <div
          className={`max-w-[1440px] mx-auto w-full px-6 sm:px-10 lg:px-14 pb-10 ${stageClass(1)}`}
        >
          <div className="max-w-3xl mb-12 lg:mb-14 space-y-3">
            <div className={`flex items-center gap-3 chapter-reveal ${isCurrent(1)}`}>
              <p className="font-label text-[10px] text-[#D6B270]">
                Sine Qua Non · Culinary Visionaries · Chapter II
              </p>
              <span className="text-[#D6B270]/45" aria-hidden="true">·</span>
              <span className="font-display text-[10px] tracking-[0.18em] text-[#F3E2BE]/85 tabular-nums">
                Master 0{activeChefIdx + 1} / 0{CULINARY_MASTERS.length}
              </span>
            </div>
            <h2 className={`chapter-reveal chapter-delay-1 ${isCurrent(1)} font-script text-[clamp(3.2rem,5.4vw,4.9rem)] text-[#F3E2BE] leading-[1.3]`}>
              Meet the Culinary Masters
            </h2>
            <div className={`gold-rule-tapered max-w-[200px] cine-rule-draw ${isCurrent(1)}`} />
            <p className={`chapter-reveal chapter-delay-2 ${isCurrent(1)} font-body text-[18px] text-[#BFB5A4] leading-[1.75] max-w-2xl`}>
              Four distinct voices guiding our open hearth, delicate reductions, pastry atelier, and subterranean wine vault. Select any portrait to explore their full story, awards, and culinary philosophy.
            </p>
          </div>

          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7"
            onMouseEnter={() => {
              if (activeChapter === 1) setIsHoverPaused(true);
            }}
            onMouseLeave={() => setIsHoverPaused(false)}
          >
            {CULINARY_MASTERS.map((chef, idx) => {
              const isHighlighted = activeChapter === 1 && activeChefIdx === idx;
              return (
                <button
                  key={chef.id}
                  type="button"
                  onClick={() => {
                    setIsAutoScrollEnabled(false);
                    setActiveChefIdx(idx);
                    onInspectChef(chef);
                  }}
                  style={{ transitionDelay: `${idx * 90}ms` }}
                  className={`group relative text-left card-gold-border flex flex-col overflow-hidden cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#D6B270] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isHighlighted
                      ? 'border-[#F3E2BE]/85 -translate-y-1.5 opacity-100 shadow-[0_22px_50px_rgba(0,0,0,0.6),0_0_24px_rgba(214,178,112,0.18)]'
                      : activeChapter === 1
                        ? 'opacity-72 hover:opacity-100 hover:-translate-y-1'
                        : 'opacity-80'
                  } chapter-reveal ${isCurrent(1)}`}
                >
                  {/* Subtle active hairline indicator bar along the top edge */}
                  <span
                    aria-hidden="true"
                    className={`absolute top-0 left-0 right-0 h-[2px] z-20 bg-gradient-to-r from-[#9A6B2F] via-[#F3E2BE] to-[#9A6B2F] transition-opacity duration-500 ${
                      isHighlighted ? 'opacity-100' : 'opacity-0'
                    }`}
                  />

                  {/* Photorealistic 3:4 Editorial Portrait */}
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#0B0908] warm-vignette">
                    <div className={`w-full h-full cine-media-settle ${isCurrent(1)}`}>
                      <SafeImage
                        src={chef.portrait}
                        alt={`${chef.name} — ${chef.role}`}
                        objectPosition={chef.portraitPosition ?? '50% 16%'}
                        loading={activeChapter === 1 ? 'eager' : 'lazy'}
                        className="luxury-img-zoom"
                      />
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B0908]/90 via-[#0B0908]/16 to-transparent" />
                    <div className="absolute bottom-4 left-5 right-5">
                      <p className="font-label text-[9px] text-[#D6B270]">
                        {chef.discipline}
                      </p>
                    </div>
                  </div>

                  {/* Details */}
                  <div className="p-6 flex flex-col justify-between flex-1 w-full gap-4">
                    <div className="space-y-1.5">
                      <h3 className="font-script text-[30px] text-[#F3E2BE] group-hover:text-[#F7F2E8] transition-colors duration-500 leading-[1.28]">
                        {chef.name}
                      </h3>
                      <p className="font-label text-[9px] text-[#D6B270]">
                        {chef.role}
                      </p>
                      <p className="font-body text-[15.5px] text-[#BFB5A4] leading-[1.64] pt-1">
                        {chef.shortBio}
                      </p>
                    </div>

                    <div className="pt-3.5 border-t border-[#D6B270]/16 space-y-2 w-full">
                      <p className="font-body italic text-[14.5px] text-[#F7F2E8]/85 line-clamp-1">
                        Signature: {chef.signatureDish}
                      </p>
                      <span className="font-label inline-flex items-center gap-2 text-[9px] text-[#D6B270] group-hover:text-[#F3E2BE] transition-colors">
                        <span>Read Full Portrait</span>
                        <ArrowRight className="w-3 h-3 stroke-[1.35]" />
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= CHAPTER 03: PROVENANCE & CRAFT ================= */}
      <section
        ref={(el) => {
          sectionRefs.current[2] = el;
        }}
        data-story-chapter={2}
        style={{ scrollSnapAlign: 'start' }}
        className="relative min-h-screen w-full flex items-center bg-[#0B0908] border-b border-[#D6B270]/16 py-24 lg:py-28"
      >
        <div
          className={`max-w-[1440px] mx-auto w-full px-6 sm:px-10 lg:px-14 pb-10 grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-16 items-stretch ${stageClass(2)}`}
        >
          <div className="lg:col-span-6 space-y-6 flex flex-col justify-center">
            <p className={`chapter-reveal ${isCurrent(2)} font-label text-[10px] text-[#D6B270]`}>
              From Estate to Table · Chapter III
            </p>
            <h2 className={`chapter-reveal chapter-delay-1 ${isCurrent(2)} font-script text-[clamp(3rem,4.8vw,4.5rem)] text-[#F3E2BE] leading-[1.32]`}>
              Direct estates, wild wood, unhurried craft
            </h2>
            <p className={`chapter-reveal chapter-delay-2 ${isCurrent(2)} font-body text-[18px] text-[#BFB5A4] leading-[1.8]`}>
              We partner directly with small family cooperatives across France, India, and Northern California. Pampore saffron threads are harvested by hand at dawn each autumn; single-origin Malabar peppercorns arrive sun-dried on burlap; pasture-raised lamb comes exclusively from coastal hills.
            </p>
            <p className={`chapter-reveal chapter-delay-3 ${isCurrent(2)} font-body text-[18px] text-[#BFB5A4] leading-[1.8]`}>
              Our custom stone hearth burns seasoned applewood and white oak rather than gas. The fluctuating warmth of fading coals—sometimes searing at 450°C, sometimes holding a gentle glow at 90°C—dictates the rhythm of every marinade, slow-braise, and blistered sourdough flatbread.
            </p>

            <div className={`gold-rule-tapered my-2 origin-center cine-rule-draw ${isCurrent(2)}`} />

            <div className={`chapter-reveal chapter-delay-4 ${isCurrent(2)} grid grid-cols-1 sm:grid-cols-2 gap-8 pt-2`}>
              <div>
                <h3 className="font-script text-[32px] text-[#F3E2BE] mb-1 leading-[1.3]">
                  Heritage Aromatics
                </h3>
                <p className="font-body text-[16px] text-[#BFB5A4] leading-[1.7]">
                  Whole roasted in small cast-iron pans every afternoon to preserve delicate floral oils.
                </p>
              </div>
              <div>
                <h3 className="font-script text-[32px] text-[#F3E2BE] mb-1 leading-[1.3]">
                  Living Embers
                </h3>
                <p className="font-body text-[16px] text-[#BFB5A4] leading-[1.7]">
                  No artificial smoke—only cured fruitwood embers and traditional clay vessel sealing.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative group h-[420px] lg:h-full lg:min-h-[540px] border border-[#D6B270]/22 p-3 bg-[#16120F]/60">
              <div className="editorial-bracket top-3 left-3 border-t border-l" aria-hidden="true" />
              <div className="editorial-bracket bottom-3 right-3 border-b border-r" aria-hidden="true" />
              <div className={`relative w-full h-full overflow-hidden warm-vignette cine-media-settle ${isCurrent(2)}`}>
                <SafeImage
                  src={ASSETS.tandoorLamb}
                  alt="Heritage lamb rack finished over open wood fire"
                  loading={activeChapter === 2 ? 'eager' : 'lazy'}
                  className="luxury-img-zoom"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= CHAPTER 04: KEY MILESTONES & CTA ================= */}
      <section
        ref={(el) => {
          sectionRefs.current[3] = el;
        }}
        data-story-chapter={3}
        style={{ scrollSnapAlign: 'start' }}
        className="relative min-h-screen w-full flex items-center bg-[#0B0908] py-24 lg:py-28"
      >
        <div
          className={`max-w-[1000px] mx-auto w-full px-6 sm:px-10 pb-14 ${stageClass(3)}`}
        >
          <div className="text-center space-y-3 mb-14 lg:mb-16">
            <p className={`chapter-reveal ${isCurrent(3)} font-label text-[10px] text-[#D6B270]`}>
              House History · Chapter IV
            </p>
            <h2 className={`chapter-reveal chapter-delay-1 ${isCurrent(3)} font-script text-[clamp(3rem,5vw,4.6rem)] text-[#F3E2BE] leading-[1.32]`}>
              Key Milestones
            </h2>
            <div className={`gold-rule-tapered max-w-xs mx-auto pt-2 origin-center cine-rule-draw ${isCurrent(3)}`} />
          </div>

          <div className="relative pl-8 sm:pl-12 space-y-10 before:content-[''] before:absolute before:left-[7px] sm:before:left-[11px] before:top-2 before:bottom-2 before:w-px before:bg-gradient-to-b before:from-[#D6B270]/55 before:via-[#D6B270]/22 before:to-transparent">
            {MILESTONES.map((item, idx) => (
              <div
                key={item.year}
                style={{ transitionDelay: `${Math.min(idx * 90, 360)}ms` }}
                className={`relative chapter-reveal ${isCurrent(3)}`}
              >
                <span
                  aria-hidden="true"
                  className="absolute -left-8 sm:-left-12 top-2 w-[15px] h-[15px] sm:w-[23px] sm:h-[23px] flex items-center justify-center bg-[#0B0908]"
                >
                  <span className="w-1.5 h-1.5 rotate-45 bg-[#D6B270]" />
                </span>
                <p className="font-display text-sm tracking-[0.16em] text-[#D6B270] tabular-nums mb-1">
                  {item.year}
                </p>
                <h3 className="font-script text-[34px] text-[#F3E2BE] leading-[1.28] mb-1">
                  {item.title}
                </h3>
                <p className="font-body text-[17px] text-[#BFB5A4] leading-[1.74] max-w-2xl">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>

          <div
            className={`mt-16 pt-12 border-t border-[#D6B270]/16 flex flex-col sm:flex-row items-center justify-between gap-8 chapter-reveal chapter-delay-3 ${isCurrent(3)}`}
          >
            <div className="text-center sm:text-left">
              <h3 className="font-script text-[38px] text-[#F3E2BE] leading-[1.28]">
                Experience the House Firsthand
              </h3>
              <p className="font-body text-[17px] text-[#BFB5A4] mt-1 leading-[1.68]">
                Explore our Table &amp; View Gallery or reserve your preferred candlelit view.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('gallery')}
                className="btn-editorial-outline px-7 py-4 text-[10px] cursor-pointer whitespace-nowrap"
              >
                Explore Views
              </button>
              <button
                type="button"
                onClick={() => onNavigate('reserve')}
                className="gold-glow-btn px-8 py-4 text-[10px] inline-flex items-center gap-3 cursor-pointer whitespace-nowrap"
              >
                <span>Reserve a Table</span>
                <ArrowRight className="w-3.5 h-3.5 stroke-[1.35]" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
