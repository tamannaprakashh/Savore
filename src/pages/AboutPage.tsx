import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

// Matched to HomePage HERO_SLIDE_DURATION_MS (4500ms) & silk glide speed (1020ms)
const OPENING_HOLD_MS = 4500;
const CHEF_SLIDE_MS = 4500;
const CHAPTER_3_HOLD_MS = 4500;
const MILESTONE_SLIDE_MS = 3000; // Matches Gallery slide pace for brisk editorial rhythm
const FINAL_MILESTONE_HOLD_MS = 4500;
const SCROLL_GLIDE_MS = 1020;

const MILESTONE_BACKGROUNDS: Record<string, { image: string; alt: string; position: string }> = {
  '2019': {
    image: './assets/aistudio/054F4143-5EB3-4DA4-88C5-CDA778AA49EB_d0d41d02.jpeg',
    alt: 'The Main Open Hearth glowing at Savoré',
    position: '76% center',
  },
  '2021': {
    image: ASSETS.heritageFeast,
    alt: 'Heritage saffron and spice harvest presentation',
    position: '24% center',
  },
  '2023': {
    image: './assets/aistudio/1F32A4AE-524A-4EF8-8C2F-808C1F0E12BC_45e310ff.jpeg',
    alt: 'The Private Wine Vault bathed in warm amber cellar light',
    position: '74% center',
  },
  '2024': {
    image: './assets/aistudio/ADB5A8C7-1AA0-4756-AB3A-958221502F95_d67099ab.jpeg',
    alt: 'The Salon Alcoves framed by sheer champagne curtains and brass lanterns',
    position: '26% center',
  },
  '2026': {
    image: './assets/aistudio/772CC98C-66D7-4E12-8D04-7F9634F893F0_9e3de09c.jpeg',
    alt: 'The Glass Conservatory illuminated beneath evening skies',
    position: '74% center',
  },
};

type StorySlide =
  | { id: string; kind: 'team'; shortTab: string; badge: string; durationMs: number }
  | {
      id: string;
      kind: 'chef';
      shortTab: string;
      badge: string;
      durationMs: number;
      chef: ChefProfile;
      chefIndex: number;
    }
  | { id: string; kind: 'chapter3'; shortTab: string; badge: string; durationMs: number }
  | {
      id: string;
      kind: 'milestone';
      shortTab: string;
      badge: string;
      durationMs: number;
      milestone: (typeof MILESTONES)[number];
      milestoneIndex: number;
      isFinal: boolean;
    };

export function AboutPage({
  onNavigate,
  onInspectChef,
  isModalOpen = false,
}: AboutPageProps) {
  const slides: StorySlide[] = useMemo(() => {
    const list: StorySlide[] = [
      {
        id: 'meet-culinary-team',
        kind: 'team',
        shortTab: 'Team',
        badge: 'Meet the Team',
        durationMs: OPENING_HOLD_MS,
      },
    ];

    CULINARY_MASTERS.forEach((chef, idx) => {
      const firstName = chef.name.replace(/^Chef\s+/i, '').split(' ')[0];
      list.push({
        id: `chef-${chef.id}`,
        kind: 'chef',
        shortTab: firstName,
        badge: `Master 0${idx + 1} / 0${CULINARY_MASTERS.length}`,
        durationMs: CHEF_SLIDE_MS,
        chef,
        chefIndex: idx,
      });
    });

    list.push({
      id: 'chapter-3-provenance',
      kind: 'chapter3',
      shortTab: 'Ch. III',
      badge: 'Chapter III',
      durationMs: CHAPTER_3_HOLD_MS,
    });

    MILESTONES.forEach((milestone, idx) => {
      const isFinal = idx === MILESTONES.length - 1;
      list.push({
        id: `milestone-${milestone.year}`,
        kind: 'milestone',
        shortTab: milestone.year,
        badge: `${milestone.year} · Milestone`,
        durationMs: isFinal ? FINAL_MILESTONE_HOLD_MS : MILESTONE_SLIDE_MS,
        milestone,
        milestoneIndex: idx,
        isFinal,
      });
    });

    return list;
  }, []);

  const [activeSlide, setActiveSlide] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isAutoScrollEnabled, setIsAutoScrollEnabled] = useState(true);
  const [isHoverPaused, setIsHoverPaused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(
    () => (typeof document !== 'undefined' ? document.hidden : false)
  );

  const sectionRefs = useRef<(HTMLElement | null)[]>([]);
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);
  const isProgrammaticScrollRef = useRef(false);
  const programmaticTimerRef = useRef<number | null>(null);
  const activeSlideRef = useRef(activeSlide);

  useEffect(() => {
    activeSlideRef.current = activeSlide;
  }, [activeSlide]);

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

  // Clear timers, RAF & active scroll animations cleanly on unmount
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

  // Track active full-viewport slide via IntersectionObserver
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        let bestIdx = -1;
        let bestRatio = 0;
        for (const entry of entries) {
          if (entry.intersectionRatio > bestRatio) {
            bestRatio = entry.intersectionRatio;
            const attr = entry.target.getAttribute('data-story-slide');
            if (attr !== null) bestIdx = Number(attr);
          }
        }
        if (bestIdx >= 0 && bestRatio >= 0.42 && bestIdx !== activeSlideRef.current) {
          activeSlideRef.current = bestIdx;
          resetProgress();
          setActiveSlide(bestIdx);
        }
      },
      { threshold: [0.3, 0.5, 0.7] }
    );

    sectionRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [slides.length, resetProgress]);

  const scrollToSlide = useCallback(
    (index: number, keepAutoScroll: boolean) => {
      const clamped = ((index % slides.length) + slides.length) % slides.length;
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

      activeSlideRef.current = clamped;
      setActiveSlide(clamped);
      resetProgress();

      smoothScrollToElement(target, SCROLL_GLIDE_MS, () => {
        isProgrammaticScrollRef.current = false;
      });
    },
    [slides.length, clearRaf, clearProgrammaticTimer, resetProgress]
  );

  // Smart pause on manual wheel or touch scroll so auto-scroll never fights the guest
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

  // Frame-accurate 60fps requestAnimationFrame sequence:
  // Meet the Culinary Team -> Chef 1..4 -> Chapter 3 (hold) -> Key Milestones 2019..2026 -> loop
  useEffect(() => {
    clearRaf();
    if (!isActivelyTicking) {
      return;
    }

    const slideDuration = slides[activeSlide]?.durationMs ?? OPENING_HOLD_MS;

    const tick = (now: number) => {
      if (lastTickRef.current === null) {
        lastTickRef.current = now;
      }
      const delta = now - lastTickRef.current;
      lastTickRef.current = now;
      elapsedRef.current += delta;

      const pct = Math.min(100, (elapsedRef.current / slideDuration) * 100);
      setProgress(pct);

      if (elapsedRef.current >= slideDuration) {
        resetProgress();
        const nextSlide = (activeSlide + 1) % slides.length;
        scrollToSlide(nextSlide, true);
        return;
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);

    return () => {
      clearRaf();
    };
  }, [isActivelyTicking, activeSlide, slides, scrollToSlide, clearRaf, resetProgress]);

  const handleToggleAutoScroll = useCallback(() => {
    clearRaf();
    clearProgrammaticTimer();

    setIsAutoScrollEnabled((prev) => {
      const next = !prev;
      if (next) {
        setIsHoverPaused(false);
        resetProgress();
        const currentNode = sectionRefs.current[activeSlideRef.current];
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

  const stageClass = (idx: number) =>
    `cine-chapter-stage ${activeSlide === idx ? 'is-current' : 'is-departing'}`;
  const isCurrent = (idx: number) => (activeSlide === idx ? 'is-visible' : '');
  const activeMeta = slides[activeSlide] ?? slides[0];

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

      {/* Floating Auto-Scroll ON/OFF Pill */}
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
          {activeMeta.badge}
        </span>
      </div>

      {/* Minimal Right-Edge Vertical Progress Dots */}
      <nav
        aria-label="Story sequence navigation"
        className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-40 flex flex-col items-end gap-2.5 [transform:translateZ(0)]"
      >
        {slides.map((slide, idx) => {
          const isActive = activeSlide === idx;
          return (
            <button
              key={slide.id}
              type="button"
              onClick={() => scrollToSlide(idx, false)}
              aria-label={`Jump to ${slide.badge}`}
              aria-current={isActive ? 'true' : undefined}
              className="group flex items-center gap-2.5 cursor-pointer py-0.5 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#D6B270]"
            >
              <span
                className={`hidden md:inline font-label text-[8px] tracking-[0.18em] transition-all duration-300 ${
                  isActive
                    ? 'text-[#F3E2BE] opacity-100 translate-x-0'
                    : 'text-[#BFB5A4] opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0'
                }`}
              >
                {slide.shortTab}
              </span>
              <span
                className={`relative block overflow-hidden rounded-full border transition-all duration-500 ${
                  isActive
                    ? 'w-2.5 h-6 bg-[#F7F2E8]/15 border-[#F3E2BE] shadow-[0_0_12px_rgba(214,178,112,0.45)]'
                    : 'w-1.5 h-1.5 bg-transparent border-[#D6B270]/50 group-hover:border-[#F3E2BE] group-hover:bg-[#D6B270]/35'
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

      {/* ================= SLIDES 01–11: SEQUENTIAL STORY AUTO-SCROLL ================= */}
      {slides.map((slide, idx) => {
        const rev = isCurrent(idx);

        /* ---------- 1. MEET THE CULINARY TEAM — FULL-SCREEN OPENING SLIDE ---------- */
        if (slide.kind === 'team') {
          return (
            <section
              key={slide.id}
              ref={(el) => {
                sectionRefs.current[idx] = el;
              }}
              data-story-slide={idx}
              style={{ scrollSnapAlign: 'start' }}
              className="relative min-h-screen w-full flex items-center overflow-hidden bg-[#0B0908] border-b border-[#D6B270]/16 pt-20 pb-20"
            >
              <div className={`absolute inset-0 z-0 overflow-hidden cine-media-settle ${rev}`}>
                <SafeImage
                  src={ASSETS.teamGroup}
                  alt="All four culinary masters of Savoré gathered inside the candlelit open kitchen"
                  objectPosition="72% 20%"
                  loading="eager"
                  fetchPriority="high"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 scrim-left pointer-events-none" />
                <div className="absolute inset-x-0 bottom-0 h-32 scrim-bottom-tight pointer-events-none" />
              </div>

              <div
                className={`relative z-10 w-full max-w-[1440px] mx-auto px-8 md:px-14 lg:px-20 pb-8 ${stageClass(idx)}`}
              >
                <div
                  className="max-w-md lg:max-w-[40%] space-y-5"
                  onMouseEnter={() => {
                    if (activeSlide === idx) setIsHoverPaused(true);
                  }}
                  onMouseLeave={() => setIsHoverPaused(false)}
                >
                  <p className={`chapter-reveal ${rev} font-label text-[10px] text-[#D6B270] text-over-photo`}>
                    Meraki · Our Story · The Maison
                  </p>
                  <h1
                    className={`chapter-reveal chapter-delay-1 ${rev} font-script text-[clamp(3.2rem,5.4vw,5rem)] text-[#F3E2BE] leading-[1.2] text-over-photo`}
                  >
                    Meet the Culinary Team
                  </h1>
                  <div className={`gold-rule-tapered max-w-[220px] origin-left cine-rule-draw ${rev}`} />
                  <p className={`chapter-reveal chapter-delay-2 ${rev} font-body text-[18px] text-[#E8DFCE] leading-[1.74] text-over-photo`}>
                    Four distinct voices guiding our open hearth, delicate heirloom reductions, pastry atelier, and subterranean wine vault. Rooted in craft and tempered by candlelight, each evening unfolds under their quiet precision.
                  </p>
                  <div className={`chapter-reveal chapter-delay-3 ${rev} flex flex-wrap items-center gap-3 pt-2`}>
                    <button
                      type="button"
                      onClick={() => scrollToSlide(1, true)}
                      className="relative z-20 gold-glow-btn px-7 py-3.5 text-[10px] inline-flex items-center gap-2.5 cursor-pointer whitespace-nowrap"
                    >
                      <span>Meet Each Master</span>
                      <ArrowRight className="w-3.5 h-3.5 stroke-[1.35]" />
                    </button>
                  </div>
                </div>
              </div>
            </section>
          );
        }

        /* ---------- 2. INDIVIDUAL CHEF SHOWCASE (CHEF 1 -> 2 -> 3 -> 4) ---------- */
        if (slide.kind === 'chef') {
          const { chef, chefIndex } = slide;
          const isPortraitLeft = chefIndex % 2 === 1;

          return (
            <section
              key={slide.id}
              ref={(el) => {
                sectionRefs.current[idx] = el;
              }}
              data-story-slide={idx}
              style={{ scrollSnapAlign: 'start' }}
              className="relative min-h-screen w-full flex items-center overflow-hidden bg-[#0B0908] border-b border-[#D6B270]/16 py-24 lg:py-28"
            >
              {/* Full-bleed seamless ambient backdrop echoing the chef's own warm lighting */}
              <div className={`absolute inset-0 z-0 overflow-hidden cine-media-settle ${rev}`}>
                <img
                  src={chef.portrait}
                  alt=""
                  aria-hidden="true"
                  loading={Math.abs(activeSlide - idx) <= 1 ? 'eager' : 'lazy'}
                  className="absolute inset-0 w-full h-full object-cover scale-110 blur-[26px] opacity-38 brightness-[0.42] pointer-events-none"
                />

                {/* Full-height sharp portrait framed strictly on the open side away from text */}
                <div
                  className={`absolute inset-y-0 w-full md:w-[56%] lg:w-[50%] overflow-hidden ${
                    isPortraitLeft ? 'left-0 focal-mask-left' : 'right-0 focal-mask-right'
                  }`}
                >
                  <SafeImage
                    src={chef.portrait}
                    alt={`${chef.name} — ${chef.role}`}
                    objectPosition={chef.portraitPosition ?? '50% 15%'}
                    loading={Math.abs(activeSlide - idx) <= 1 ? 'eager' : 'lazy'}
                    fetchPriority={activeSlide === idx ? 'high' : 'auto'}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div
                  aria-hidden="true"
                  className={`absolute inset-0 pointer-events-none ${
                    isPortraitLeft ? 'scrim-right' : 'scrim-left'
                  }`}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-28 scrim-bottom-tight pointer-events-none"
                />
              </div>

              <div
                className={`relative z-10 max-w-[1440px] mx-auto w-full pb-10 flex ${
                  isPortraitLeft
                    ? 'justify-end px-8 md:px-14 lg:pl-20 lg:pr-24'
                    : 'justify-start px-8 md:px-14 lg:px-20'
                } ${stageClass(idx)}`}
              >
                <article
                  className="w-full max-w-md lg:max-w-[44%] space-y-5"
                  onMouseEnter={() => {
                    if (activeSlide === idx) setIsHoverPaused(true);
                  }}
                  onMouseLeave={() => setIsHoverPaused(false)}
                >
                  <div className={`flex flex-wrap items-center gap-3 chapter-reveal ${rev}`}>
                    <span className="font-display text-xs tracking-[0.22em] text-[#D6B270] tabular-nums text-over-photo">
                      MASTER 0{chefIndex + 1} / 0{CULINARY_MASTERS.length}
                    </span>
                    <span className="text-[#D6B270]/50" aria-hidden="true">·</span>
                    <span className="font-label text-[9.5px] text-[#E6DEC8]/90 text-over-photo">
                      {chef.tenure}
                    </span>
                  </div>

                  <h2
                    className={`chapter-reveal chapter-delay-1 ${rev} font-script text-[clamp(3rem,5.2vw,4.7rem)] text-[#F3E2BE] leading-[1.2] text-over-photo`}
                  >
                    {chef.name}
                  </h2>

                  <p className={`chapter-reveal chapter-delay-1 ${rev} font-label text-[10px] text-[#D6B270] text-over-photo`}>
                    {chef.role} · {chef.discipline}
                  </p>

                  <div className={`gold-rule-tapered max-w-[200px] origin-left cine-rule-draw ${rev}`} />

                  <p className={`chapter-reveal chapter-delay-2 ${rev} font-body text-[17.5px] text-[#E8DFCE] leading-[1.74] text-over-photo`}>
                    {chef.fullStory}
                  </p>

                  <blockquote
                    className={`chapter-reveal chapter-delay-3 ${rev} border-l border-[#D6B270]/55 pl-5 py-0.5 space-y-1`}
                  >
                    <p className="font-label text-[8.5px] text-[#D6B270] text-over-photo">
                      Culinary Philosophy
                    </p>
                    <p className="font-heading italic text-[19px] text-[#F3E2BE] leading-[1.52] text-over-photo">
                      “{chef.philosophy}”
                    </p>
                  </blockquote>

                  <div className={`chapter-reveal chapter-delay-3 ${rev} pt-2 space-y-4`}>
                    <div>
                      <p className="font-label text-[8.5px] text-[#BFB5A4] text-over-photo">
                        Signature Specialty
                      </p>
                      <p className="font-body italic text-[17px] text-[#F7F2E8] mt-0.5 text-over-photo">
                        {chef.signatureDish}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setIsAutoScrollEnabled(false);
                        onInspectChef(chef);
                      }}
                      className="relative z-20 btn-editorial-outline px-6 py-3 text-[9.5px] inline-flex items-center gap-2.5 cursor-pointer whitespace-nowrap"
                    >
                      <span>Read Full Portrait</span>
                      <ArrowRight className="w-3 h-3 stroke-[1.35]" />
                    </button>
                  </div>
                </article>
              </div>
            </section>
          );
        }

        /* ---------- 3. CHAPTER 3 — PAUSE SLIDE (BETWEEN CHEF 4 & KEY MILESTONES) ---------- */
        if (slide.kind === 'chapter3') {
          return (
            <section
              key={slide.id}
              ref={(el) => {
                sectionRefs.current[idx] = el;
              }}
              data-story-slide={idx}
              style={{ scrollSnapAlign: 'start' }}
              className="relative min-h-screen w-full flex items-center overflow-hidden bg-[#0B0908] border-b border-[#D6B270]/16 py-24 lg:py-28"
            >
              {/* Full-bleed seamless background photo with subject shifted cleanly right */}
              <div className={`absolute inset-0 z-0 overflow-hidden cine-media-settle ${rev}`}>
                <img
                  src={ASSETS.tandoorLamb}
                  alt=""
                  aria-hidden="true"
                  loading={Math.abs(activeSlide - idx) <= 1 ? 'eager' : 'lazy'}
                  className="hidden md:block absolute inset-0 w-full h-full object-cover scale-110 blur-[22px] opacity-42 brightness-[0.52] pointer-events-none"
                />
                <div
                  className="absolute inset-0 overflow-hidden focal-shift-right focal-mask-right"
                  style={{ ['--focal-shift' as string]: '22%' }}
                >
                  <SafeImage
                    src={ASSETS.tandoorLamb}
                    alt="Heritage lamb rack finished over open wood fire"
                    objectPosition="78% center"
                    loading={Math.abs(activeSlide - idx) <= 1 ? 'eager' : 'lazy'}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="absolute inset-0 scrim-left pointer-events-none" />
                <div className="absolute inset-x-0 bottom-0 h-28 scrim-bottom-tight pointer-events-none" />
              </div>

              <div
                className={`relative z-10 max-w-[1440px] mx-auto w-full px-8 md:px-14 lg:px-20 pb-10 ${stageClass(idx)}`}
              >
                <div
                  className="max-w-md lg:max-w-[42%] space-y-5 flex flex-col justify-center"
                  onMouseEnter={() => {
                    if (activeSlide === idx) setIsHoverPaused(true);
                  }}
                  onMouseLeave={() => setIsHoverPaused(false)}
                >
                  <p className={`chapter-reveal ${rev} font-label text-[10px] text-[#D6B270] text-over-photo`}>
                    From Estate to Table · Chapter III
                  </p>
                  <h2 className={`chapter-reveal chapter-delay-1 ${rev} font-script text-[clamp(2.9rem,4.6vw,4.3rem)] text-[#F3E2BE] leading-[1.24] text-over-photo`}>
                    Direct estates, wild wood, unhurried craft
                  </h2>
                  <p className={`chapter-reveal chapter-delay-2 ${rev} font-body text-[17.5px] text-[#E8DFCE] leading-[1.74] text-over-photo`}>
                    We partner directly with small family cooperatives across France, India, and Northern California. Pampore saffron threads are harvested by hand at dawn each autumn; single-origin Malabar peppercorns arrive sun-dried on burlap; pasture-raised lamb comes exclusively from coastal hills.
                  </p>
                  <p className={`chapter-reveal chapter-delay-3 ${rev} font-body text-[17.5px] text-[#D8CFC0] leading-[1.74] text-over-photo`}>
                    Our custom stone hearth burns seasoned applewood and white oak rather than gas. The fluctuating warmth of fading coals—sometimes searing at 450°C, sometimes holding a gentle glow at 90°C—dictates the rhythm of every marinade, slow-braise, and blistered sourdough flatbread.
                  </p>

                  <div className={`gold-rule-tapered my-1 origin-left cine-rule-draw ${rev}`} />

                  <div className={`chapter-reveal chapter-delay-4 ${rev} grid grid-cols-1 sm:grid-cols-2 gap-6 pt-1`}>
                    <div>
                      <h3 className="font-script text-[28px] text-[#F3E2BE] mb-0.5 leading-[1.25] text-over-photo">
                        Heritage Aromatics
                      </h3>
                      <p className="font-body text-[15.5px] text-[#D8CFC0] leading-[1.64] text-over-photo">
                        Whole roasted in small cast-iron pans every afternoon to preserve delicate floral oils.
                      </p>
                    </div>
                    <div>
                      <h3 className="font-script text-[28px] text-[#F3E2BE] mb-0.5 leading-[1.25] text-over-photo">
                        Living Embers
                      </h3>
                      <p className="font-body text-[15.5px] text-[#D8CFC0] leading-[1.64] text-over-photo">
                        No artificial smoke—only cured fruitwood embers and traditional clay vessel sealing.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          );
        }

        /* ---------- 4. KEY MILESTONES — CONTINUOUS AUTO-SCROLL WITH BACKGROUND IMAGERY ---------- */
        const { milestone, milestoneIndex, isFinal } = slide;
        const bg = MILESTONE_BACKGROUNDS[milestone.year] ?? {
          image: ASSETS.heroDining,
          alt: milestone.title,
          position: '76% center',
        };
        const isTextRight = milestoneIndex % 2 === 1;

        return (
          <section
            key={slide.id}
            ref={(el) => {
              sectionRefs.current[idx] = el;
            }}
            data-story-slide={idx}
            style={{ scrollSnapAlign: 'start' }}
            className="relative min-h-screen w-full flex items-center overflow-hidden bg-[#0B0908] border-b border-[#D6B270]/16 py-24 lg:py-28"
          >
            <div className={`absolute inset-0 z-0 overflow-hidden cine-media-settle ${rev}`}>
              <SafeImage
                src={bg.image}
                alt={bg.alt}
                objectPosition={bg.position}
                loading={Math.abs(activeSlide - idx) <= 1 ? 'eager' : 'lazy'}
                fetchPriority={activeSlide === idx ? 'high' : 'auto'}
                className="w-full h-full object-cover"
              />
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

            <div
              className={`relative z-10 max-w-[1440px] mx-auto w-full pb-12 flex ${
                isTextRight
                  ? 'justify-end px-8 md:px-14 lg:pl-20 lg:pr-24'
                  : 'justify-start px-8 md:px-14 lg:px-20'
              } ${stageClass(idx)}`}
            >
              <article
                className="w-full max-w-md lg:max-w-[44%] space-y-5"
                onMouseEnter={() => {
                  if (activeSlide === idx) setIsHoverPaused(true);
                }}
                onMouseLeave={() => setIsHoverPaused(false)}
              >
                <div className={`flex items-center gap-3.5 chapter-reveal ${rev}`}>
                  <span className="font-label text-[10px] text-[#D6B270] text-over-photo">
                    Key Milestones
                  </span>
                  <span className={`h-px w-10 bg-[#D6B270]/60 origin-left cine-rule-draw ${rev}`} />
                  <span className="font-display text-xs tracking-[0.2em] text-[#F3E2BE]/90 tabular-nums text-over-photo">
                    0{milestoneIndex + 1} / 0{MILESTONES.length}
                  </span>
                </div>

                <p className={`chapter-reveal chapter-delay-1 ${rev} font-display text-[clamp(2.4rem,4.4vw,3.6rem)] tracking-[0.16em] text-[#D6B270] tabular-nums leading-none text-over-photo`}>
                  {milestone.year}
                </p>

                <h2 className={`chapter-reveal chapter-delay-1 ${rev} font-script text-[clamp(2.9rem,5vw,4.5rem)] text-[#F3E2BE] leading-[1.2] text-over-photo`}>
                  {milestone.title}
                </h2>

                <div className={`gold-rule-tapered max-w-[200px] origin-left cine-rule-draw ${rev}`} />

                <p className={`chapter-reveal chapter-delay-2 ${rev} font-body text-[18.5px] text-[#E8DFCE] leading-[1.76] text-over-photo`}>
                  {milestone.detail}
                </p>

                {isFinal && (
                  <div className={`chapter-reveal chapter-delay-3 ${rev} flex flex-wrap items-center gap-3 pt-4`}>
                    <button
                      type="button"
                      onClick={() => onNavigate('gallery')}
                      className="relative z-20 btn-editorial-outline px-7 py-4 text-[10px] cursor-pointer whitespace-nowrap"
                    >
                      Explore Views
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('reserve')}
                      className="relative z-20 gold-glow-btn px-8 py-4 text-[10px] inline-flex items-center gap-3 cursor-pointer whitespace-nowrap"
                    >
                      <span>Reserve a Table</span>
                      <ArrowRight className="w-3.5 h-3.5 stroke-[1.35]" />
                    </button>
                  </div>
                )}
              </article>
            </div>
          </section>
        );
      })}
    </div>
  );
}
