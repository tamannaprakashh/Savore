import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Flame,
  Leaf,
  Pause,
  Play,
  Sparkles,
  Wheat,
} from 'lucide-react';
import { ASSETS, CULINARY_MASTERS, DISHES, PRESS_ACCOLADES } from '../data/restaurantData';
import { ChefProfile, Dish, MenuCategory, PageRoute } from '../types';
import { getRestaurantOpenStatus } from '../utils/storage';
import { cancelSmoothScroll, smoothScrollToElement } from '../utils/smoothScroll';

interface HomePageProps {
  onNavigate: (route: PageRoute) => void;
  onInspectDish: (dish: Dish) => void;
  onInspectChef: (chef: ChefProfile) => void;
  onJumpToMenu: (options: { category?: MenuCategory; dietary?: 'All' | 'Signature' }) => void;
  isConciergeOpen: boolean;
}

const CHAPTER_COUNT = 5;
const HERO_SLIDE_DURATION_MS = 4500;
const CHAPTER_DURATION_MS = 6500;
const MANUAL_SCROLL_RESUME_MS = 4500;

const CHAPTER_META = [
  { id: 0, label: 'Maison', short: 'Maison' },
  { id: 1, label: 'Menu', short: 'Menu' },
  { id: 2, label: 'Craft', short: 'Craft' },
  { id: 3, label: 'Chefs', short: 'Chefs' },
  { id: 4, label: 'Evening', short: 'Evening' },
];

interface HeroHorizontalSlide {
  id: string;
  scriptTag: string;
  accentLabel: string;
  titleTop: string;
  isWordmark?: boolean;
  subtitle: string;
  image: string;
  videoUrl?: string;
  kenBurns: 'ken-burns-a' | 'ken-burns-b';
  imagePosition?: string;
  shiftSide?: 'right' | 'left';
  shiftAmount?: string;
}

const HERO_SLIDES: HeroHorizontalSlide[] = [
  {
    id: 'maison-hero',
    accentLabel: 'Carpe Noctem · Est. 2019',
    scriptTag: 'Fine Dining by Candlelight',
    titleTop: 'SAVORÉ',
    isWordmark: true,
    subtitle:
      'A hushed, candlelit sanctuary dedicated to open-hearth craft, delicate champagne gold light, and the art of savoring every moment, space, and course.',
    image: './assets/aistudio/054F4143-5EB3-4DA4-88C5-CDA778AA49EB_d0d41d02.jpeg',
    imagePosition: '78% center',
    kenBurns: 'ken-burns-a',
  },
  {
    id: 'live-embers',
    accentLabel: 'Meraki · Open Fire',
    scriptTag: 'Candlelight & Flame',
    titleTop: 'The Open Hearth',
    subtitle:
      'Twenty-four-hour slow-braised heritage cuts finished beside cured fruitwood coals and warm amber light.',
    image: ASSETS.lambShank,
    imagePosition: '78% center',
    shiftSide: 'right',
    shiftAmount: '20%',
    kenBurns: 'ken-burns-b',
  },
  {
    id: 'sanctuary-bar',
    accentLabel: 'In Vino Veritas',
    scriptTag: 'The Candlelit Bar',
    titleTop: 'Gilded Rituals',
    subtitle:
      'Smoked saffron spirits and botanical elixirs poured in frosted crystal beneath antique brass pendants.',
    image: ASSETS.elixirBar,
    imagePosition: '82% center',
    shiftSide: 'right',
    shiftAmount: '22%',
    kenBurns: 'ken-burns-a',
  },
];

const CHAPTER_VIDEOS: { signatures?: string; pass?: string } = {};

const PHILOSOPHY_CARDS = [
  {
    icon: Sparkles,
    title: 'Pampore Saffron',
    caption: 'Single-harvest autumn threads steeped fresh at dusk.',
  },
  {
    icon: Flame,
    title: 'Clay Hearth',
    caption: 'Seasoned applewood and white oak embers at 450°C.',
  },
  {
    icon: Leaf,
    title: 'Direct Estates',
    caption: 'Third-generation growers across Wayanad and Idukki.',
  },
  {
    icon: Wheat,
    title: 'Slow Ferments',
    caption: 'Forty-eight-hour sourdough crusts and simmered dals.',
  },
];

const MARQUEE_DISH_IDS = [
  'smoked-saffron-burrata',
  'smoked-lamb-rack',
  'malabar-lobster-moilee',
  'charcoal-lamb-shank',
  'heirloom-dal-saffron',
  'cardamom-mille-feuille',
  'saffron-ash-old-fashioned',
];

function EditorialFrame({ chapterNum }: { chapterNum: string }) {
  return (
    <>
      <span className="editorial-bracket top-24 left-5 sm:left-10 border-t border-l" aria-hidden="true" />
      <span className="editorial-bracket top-24 right-5 sm:right-10 border-t border-r" aria-hidden="true" />
      <span className="editorial-bracket bottom-16 sm:bottom-8 left-5 sm:left-10 border-b border-l" aria-hidden="true" />
      <span className="editorial-bracket bottom-16 sm:bottom-8 right-5 sm:right-10 border-b border-r" aria-hidden="true" />
      <span
        aria-hidden="true"
        className="hidden md:block absolute top-24 right-14 z-20 font-display text-xs tracking-[0.18em] text-[#F3E2BE]/90 text-over-photo tabular-nums pointer-events-none"
      >
        {chapterNum} / 0{CHAPTER_COUNT}
      </span>
    </>
  );
}

function AmbientMediaLayer({
  image,
  videoUrl,
  alt,
  isActive,
  kenBurnsClass,
  imagePosition = 'center center',
  fetchPriority = 'auto',
  shiftSide,
  shiftAmount = '18%',
}: {
  image: string;
  videoUrl?: string;
  alt: string;
  isActive: boolean;
  kenBurnsClass: 'ken-burns-a' | 'ken-burns-b';
  imagePosition?: string;
  fetchPriority?: 'high' | 'low' | 'auto';
  shiftSide?: 'right' | 'left';
  shiftAmount?: string;
}) {
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const vidRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const vid = vidRef.current;
    if (!vid || videoFailed) return;
    if (isActive && !document.hidden) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [isActive, videoFailed]);

  const shiftClasses =
    shiftSide === 'right'
      ? 'focal-shift-right focal-mask-right'
      : shiftSide === 'left'
        ? 'focal-shift-left focal-mask-left'
        : '';

  return (
    <div
      className={`absolute inset-0 overflow-hidden transition-transform duration-[1400ms] ease-out ${
        isActive ? 'scale-100' : 'scale-[1.03]'
      }`}
    >
      {/* Seamless soft ambient echo so candlelight, bokeh & shadows continue edge-to-edge behind text */}
      {shiftSide && (
        <img
          src={image}
          alt=""
          aria-hidden="true"
          loading={fetchPriority === 'high' ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          className="hidden md:block absolute inset-0 w-full h-full object-cover scale-110 blur-[22px] opacity-42 brightness-[0.52] pointer-events-none"
        />
      )}

      {/* Tack-sharp 4K focal photo shifted smoothly into the open side away from text */}
      <div
        className={`absolute inset-0 overflow-hidden ${shiftClasses}`}
        style={shiftSide ? ({ ['--focal-shift' as string]: shiftAmount }) : undefined}
      >
        <img
          src={image}
          alt={alt}
          loading={fetchPriority === 'high' ? 'eager' : 'lazy'}
          fetchPriority={fetchPriority}
          decoding={fetchPriority === 'high' ? 'sync' : 'async'}
          referrerPolicy="no-referrer"
          style={{ objectPosition: imagePosition }}
          className={`w-full h-full object-cover ${isActive ? kenBurnsClass : ''}`}
        />
        {videoUrl && !videoFailed && (
          <video
            ref={vidRef}
            src={videoUrl}
            muted
            playsInline
            autoPlay
            loop
            preload={isActive ? 'metadata' : 'none'}
            onCanPlay={() => setVideoReady(true)}
            onError={() => setVideoFailed(true)}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
              videoReady ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}
      </div>
    </div>
  );
}

export function HomePage({
  onNavigate,
  onInspectDish,
  onInspectChef,
  onJumpToMenu,
  isConciergeOpen,
}: HomePageProps) {
  // Primary master toggle — ONLY changed when clicking the Auto-Scroll ON/OFF button
  const [isAutoScrollEnabled, setIsAutoScrollEnabled] = useState(true);

  // Temporary pause states (never permanently disable isAutoScrollEnabled)
  const [isHoverPaused, setIsHoverPaused] = useState(false);
  const [isManualTempPaused, setIsManualTempPaused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);

  // Active positions & progress bars
  const [activeChapter, setActiveChapter] = useState(0);
  const [heroSlide, setHeroSlide] = useState(0);
  const [progress, setProgress] = useState(0);
  const [visibleSet, setVisibleSet] = useState<Set<number>>(() => new Set([0]));
  const [openStatus] = useState(() => getRestaurantOpenStatus());

  const chapterRefs = useRef<(HTMLElement | null)[]>([]);
  const rafRef = useRef<number | null>(null);
  const manualResumeTimerRef = useRef<number | null>(null);
  const programmaticScrollTimerRef = useRef<number | null>(null);
  const isProgrammaticScrollRef = useRef(false);
  const elapsedRef = useRef(0);
  const lastTickRef = useRef<number | null>(null);

  const marqueeDishes = MARQUEE_DISH_IDS.map((id) =>
    DISHES.find((d) => d.id === id)
  ).filter((d): d is Dish => Boolean(d));

  const clearRaf = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    lastTickRef.current = null;
  }, []);

  const clearManualResumeTimer = useCallback(() => {
    if (manualResumeTimerRef.current !== null) {
      window.clearTimeout(manualResumeTimerRef.current);
      manualResumeTimerRef.current = null;
    }
  }, []);

  const clearProgrammaticTimer = useCallback(() => {
    if (programmaticScrollTimerRef.current !== null) {
      window.clearTimeout(programmaticScrollTimerRef.current);
      programmaticScrollTimerRef.current = null;
    }
  }, []);

  const resetProgress = useCallback(() => {
    elapsedRef.current = 0;
    lastTickRef.current = null;
    setProgress(0);
  }, []);

  useEffect(() => {
    return () => {
      clearRaf();
      clearManualResumeTimer();
      clearProgrammaticTimer();
      cancelSmoothScroll();
    };
  }, [clearRaf, clearManualResumeTimer, clearProgrammaticTimer]);

  useEffect(() => {
    document.documentElement.classList.add('home-snap');
    return () => {
      document.documentElement.classList.remove('home-snap');
    };
  }, []);

  useEffect(() => {
    const onVis = () => setIsTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const scrollToChapter = useCallback(
    (idx: number) => {
      const target = chapterRefs.current[idx];
      if (!target) return;

      clearRaf();
      clearProgrammaticTimer();
      isProgrammaticScrollRef.current = true;

      setActiveChapter(idx);
      if (idx === 0) {
        setHeroSlide(0);
      }
      resetProgress();

      smoothScrollToElement(target, 1020, () => {
        isProgrammaticScrollRef.current = false;
      });

      programmaticScrollTimerRef.current = window.setTimeout(() => {
        isProgrammaticScrollRef.current = false;
      }, 1250);
    },
    [clearRaf, clearProgrammaticTimer, resetProgress]
  );

  const jumpToHeroSlide = useCallback(
    (slideIdx: number) => {
      clearRaf();
      setHeroSlide(slideIdx);
      resetProgress();
    },
    [clearRaf, resetProgress]
  );

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const idx = Number((entry.target as HTMLElement).dataset.chapter);
          if (entry.isIntersecting && entry.intersectionRatio >= 0.45) {
            setVisibleSet((prev) => {
              if (prev.has(idx)) return prev;
              const next = new Set(prev);
              next.add(idx);
              return next;
            });
            setActiveChapter((prev) => {
              if (prev !== idx) {
                resetProgress();
                return idx;
              }
              return prev;
            });
          }
        });
      },
      { threshold: [0.45, 0.7] }
    );

    chapterRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [resetProgress]);

  useEffect(() => {
    const triggerTempPause = () => {
      if (isProgrammaticScrollRef.current || !isAutoScrollEnabled) return;
      clearManualResumeTimer();
      setIsManualTempPaused(true);
      manualResumeTimerRef.current = window.setTimeout(() => {
        setIsManualTempPaused(false);
        lastTickRef.current = null;
      }, MANUAL_SCROLL_RESUME_MS);
    };

    const onKeyScroll = (e: KeyboardEvent) => {
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Space'].includes(e.code)) {
        triggerTempPause();
      }
    };

    window.addEventListener('wheel', triggerTempPause, { passive: true });
    window.addEventListener('touchmove', triggerTempPause, { passive: true });
    window.addEventListener('keydown', onKeyScroll);

    return () => {
      window.removeEventListener('wheel', triggerTempPause);
      window.removeEventListener('touchmove', triggerTempPause);
      window.removeEventListener('keydown', onKeyScroll);
    };
  }, [isAutoScrollEnabled, clearManualResumeTimer]);

  const handleToggleAutoScroll = useCallback(() => {
    clearRaf();
    clearManualResumeTimer();
    setIsManualTempPaused(false);
    setIsHoverPaused(false);

    setIsAutoScrollEnabled((prev) => {
      const next = !prev;
      if (next) {
        elapsedRef.current = 0;
        lastTickRef.current = null;
        setProgress(0);
      }
      return next;
    });
  }, [clearRaf, clearManualResumeTimer]);

  const isUserTemporarilyPaused =
    isHoverPaused || isManualTempPaused || isTabHidden || isConciergeOpen;

  const isActivelyTicking = isAutoScrollEnabled && !isUserTemporarilyPaused;

  useEffect(() => {
    clearRaf();
    if (!isActivelyTicking) {
      return;
    }

    const duration =
      activeChapter === 0 ? HERO_SLIDE_DURATION_MS : CHAPTER_DURATION_MS;

    const tick = (now: number) => {
      if (lastTickRef.current === null) {
        lastTickRef.current = now;
      }
      const delta = now - lastTickRef.current;
      lastTickRef.current = now;
      elapsedRef.current += delta;

      const pct = Math.min(100, (elapsedRef.current / duration) * 100);
      setProgress(pct);

      if (elapsedRef.current >= duration) {
        elapsedRef.current = 0;
        lastTickRef.current = null;
        setProgress(0);

        if (activeChapter === 0 && heroSlide < HERO_SLIDES.length - 1) {
          setHeroSlide((prev) => prev + 1);
          return;
        }

        const nextChapter = (activeChapter + 1) % CHAPTER_COUNT;
        scrollToChapter(nextChapter);
        return;
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);

    return () => {
      clearRaf();
    };
  }, [isActivelyTicking, activeChapter, heroSlide, scrollToChapter, clearRaf]);

  // Apply ONLY to content elements — NEVER to the Auto-Scroll toggle itself
  const pauseOnHoverProps = {
    onMouseEnter: () => setIsHoverPaused(true),
    onMouseLeave: () => setIsHoverPaused(false),
  };

  const revealed = (idx: number) => (visibleSet.has(idx) ? 'is-visible' : '');

  const railFillPct =
    activeChapter === 0
      ? ((heroSlide + progress / 100) / HERO_SLIDES.length / CHAPTER_COUNT) * 100
      : ((activeChapter + progress / 100) / CHAPTER_COUNT) * 100;

  return (
    <div className="relative bg-[#0B0908]">
      {/* Sleek Ultra-Thin Bottom-Edge Viewport Countdown Progress Line */}
      <div
        aria-hidden="true"
        className="fixed bottom-0 left-0 right-0 h-[2px] z-40 bg-[#F7F2E8]/10 pointer-events-none [transform:translateZ(0)]"
      >
        <div
          className="h-full bg-gradient-to-r from-[#9A6B2F] via-[#D6B270] to-[#F3E2BE]"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Right-Side Minimal Vertical Progress Rail */}
      <aside
        aria-label="Chapter progress navigation"
        className="hidden sm:flex fixed right-3 md:right-5 top-1/2 -translate-y-1/2 z-30 flex-col items-center gap-3"
        {...pauseOnHoverProps}
      >
        <span className="font-display text-[11px] text-[#F3E2BE] tabular-nums tracking-[0.14em]">
          0{activeChapter + 1}
        </span>

        <div className="relative flex flex-col items-center gap-3.5 py-2">
          <div className="absolute top-2 bottom-2 w-px bg-[#F7F2E8]/15 overflow-hidden">
            <div
              className="w-full bg-gradient-to-b from-[#9A6B2F] via-[#D6B270] to-[#F3E2BE]"
              style={{ height: `${Math.min(100, railFillPct)}%` }}
            />
          </div>
          {CHAPTER_META.map((meta, idx) => {
            const active = idx === activeChapter;
            return (
              <button
                key={meta.label}
                type="button"
                title={meta.label}
                aria-label={`Jump to chapter ${idx + 1}: ${meta.label}`}
                onClick={() => scrollToChapter(idx)}
                className={`relative z-10 rotate-45 transition-all duration-500 cursor-pointer ${
                  active
                    ? 'w-2 h-2 bg-[#F3E2BE]'
                    : 'w-1.5 h-1.5 bg-[#F7F2E8]/28 hover:bg-[#D6B270]'
                }`}
              />
            );
          })}
        </div>

        <span className="font-display text-[11px] text-[#BFB5A4] tabular-nums tracking-[0.14em]">
          0{CHAPTER_COUNT}
        </span>
      </aside>

      {/* Bottom-Left Smoked Glass Auto-Scroll Bar (NEVER uses pauseOnHoverProps) */}
      <div className="fixed bottom-5 left-5 sm:bottom-6 sm:left-6 z-30 inline-flex items-center gap-3 px-4 py-2 glass-surface">
        <button
          type="button"
          onClick={handleToggleAutoScroll}
          aria-pressed={isAutoScrollEnabled}
          className={`font-label inline-flex items-center gap-2 text-[9px] transition-colors duration-400 cursor-pointer whitespace-nowrap ${
            isAutoScrollEnabled
              ? 'text-[#F3E2BE] hover:text-[#D6B270]'
              : 'text-[#BFB5A4] hover:text-[#F7F2E8]'
          }`}
        >
          <span
            className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all duration-400 ${
              isAutoScrollEnabled
                ? 'border-[#D6B270] bg-[#D6B270]/16'
                : 'border-[#F7F2E8]/25 bg-transparent'
            }`}
          >
            {isAutoScrollEnabled ? (
              <Pause className="w-2.5 h-2.5 fill-current" />
            ) : (
              <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
            )}
          </span>
          <span>Auto-Scroll: {isAutoScrollEnabled ? 'ON' : 'OFF'}</span>
        </button>

        <span className="h-3.5 w-px bg-[#D6B270]/25" aria-hidden="true" />

        <span className="font-display text-[11px] tracking-[0.14em] text-[#F7F2E8]/90 tabular-nums whitespace-nowrap">
          0{activeChapter + 1} / 0{CHAPTER_COUNT}
          <span className="hidden sm:inline font-label text-[9px] text-[#BFB5A4]">
            {' '}· {CHAPTER_META[activeChapter].short}
          </span>
        </span>
      </div>

      {/* ================= CHAPTER 01: SAVORÉ (WITH HORIZONTAL AUTO-SLIDE REEL) ================= */}
      <section
        ref={(el) => {
          chapterRefs.current[0] = el;
        }}
        data-chapter={0}
        className="chapter-section relative min-h-screen lg:h-[100svh] w-full flex items-center overflow-hidden bg-[#0B0908]"
      >
        <EditorialFrame chapterNum="01" />

        {HERO_SLIDES.map((slide, idx) => {
          const isSlideActive = idx === heroSlide;
          return (
            <div
              key={slide.id}
              aria-hidden={!isSlideActive}
              className={`absolute inset-0 transition-opacity duration-1000 ease-out ${
                isSlideActive ? 'opacity-100 z-0' : 'opacity-0 pointer-events-none'
              }`}
            >
              <AmbientMediaLayer
                image={slide.image}
                videoUrl={slide.videoUrl}
                alt={slide.titleTop}
                isActive={activeChapter === 0 && isSlideActive}
                kenBurnsClass={slide.kenBurns}
                imagePosition={slide.imagePosition}
                shiftSide={slide.shiftSide}
                shiftAmount={slide.shiftAmount}
                fetchPriority={idx === 0 ? 'high' : 'auto'}
              />
            </div>
          );
        })}

        <div className="absolute inset-0 z-10 scrim-left pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-28 z-10 scrim-bottom-tight pointer-events-none" />

        <div
          className={`relative z-20 w-full max-w-[1440px] mx-auto px-8 md:px-14 lg:px-20 pt-24 pb-28 cine-chapter-stage ${
            activeChapter === 0 ? 'is-current' : 'is-departing'
          }`}
        >
          <div key={HERO_SLIDES[heroSlide].id} className="max-w-md lg:max-w-[42%] space-y-5">
            <p className="hero-stagger-1 font-label text-[10px] text-[#D6B270] text-over-photo">
              {HERO_SLIDES[heroSlide].accentLabel}
            </p>
            <p className="hero-stagger-1 font-script text-[34px] sm:text-[42px] leading-[1.32] text-[#F3E2BE] text-over-photo">
              {HERO_SLIDES[heroSlide].scriptTag}
            </p>
            {HERO_SLIDES[heroSlide].isWordmark ? (
              <h1 className="hero-stagger-2 font-display foil-gold-text foil-over-photo text-[clamp(2.9rem,6vw,5.2rem)] font-normal leading-[1.08] tracking-[0.16em]">
                {HERO_SLIDES[heroSlide].titleTop}
              </h1>
            ) : (
              <h1 className="hero-stagger-2 font-script foil-gold-text foil-over-photo text-[clamp(3.2rem,5.6vw,5.1rem)] leading-[1.24]">
                {HERO_SLIDES[heroSlide].titleTop}
              </h1>
            )}
            <div className={`gold-rule-tapered max-w-xs cine-rule-draw ${activeChapter === 0 ? 'is-visible' : ''}`} />
            <p className="hero-stagger-3 font-body text-[18px] sm:text-[19px] text-[#E8DFCE] max-w-md leading-[1.7] text-over-photo">
              {HERO_SLIDES[heroSlide].subtitle}
            </p>
            <div
              className="hero-stagger-4 flex flex-wrap items-center gap-4 pt-3"
              {...pauseOnHoverProps}
            >
              <button
                type="button"
                onClick={() => onNavigate('reserve')}
                className="gold-glow-btn px-8 py-4 text-[10px] inline-flex items-center gap-3 cursor-pointer whitespace-nowrap"
              >
                <span>Reserve a Table</span>
                <ArrowRight className="w-3.5 h-3.5 stroke-[1.35]" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('gallery')}
                className="relative z-20 btn-editorial-outline px-8 py-4 text-[10px] cursor-pointer whitespace-nowrap"
              >
                Explore Table Views
              </button>
            </div>
          </div>
        </div>

        {/* Horizontal Slide Progress Bars */}
        <div
          className="hidden sm:flex absolute bottom-7 left-1/2 -translate-x-1/2 z-20 items-center gap-2.5 px-4 py-2 glass-surface"
          role="tablist"
          aria-label="Chapter 1 horizontal showcase slides"
          {...pauseOnHoverProps}
        >
          {HERO_SLIDES.map((slide, idx) => {
            const active = idx === heroSlide && activeChapter === 0;
            const past = activeChapter === 0 && idx < heroSlide;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Hero slide ${idx + 1}: ${slide.titleTop}`}
                onClick={() => jumpToHeroSlide(idx)}
                className={`relative h-[2px] overflow-hidden transition-all duration-500 cursor-pointer ${
                  active ? 'w-14 bg-[#F7F2E8]/22' : 'w-5 bg-[#F7F2E8]/28 hover:bg-[#D6B270]/65'
                }`}
              >
                <span
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#9A6B2F] via-[#D6B270] to-[#F3E2BE]"
                  style={{
                    width: active ? `${progress}%` : past ? '100%' : '0%',
                  }}
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* ================= CHAPTER 02: SIGNATURE CREATIONS ================= */}
      <section
        ref={(el) => {
          chapterRefs.current[1] = el;
        }}
        data-chapter={1}
        className="chapter-section relative min-h-screen lg:h-[100svh] w-full flex flex-col justify-between overflow-hidden bg-[#0B0908]"
      >
        <EditorialFrame chapterNum="02" />
        <AmbientMediaLayer
          image={ASSETS.burrataChaat}
          videoUrl={CHAPTER_VIDEOS.signatures}
          alt="Close-up fine-dining plating at Savoré"
          isActive={activeChapter === 1}
          kenBurnsClass="ken-burns-b"
          imagePosition="78% center"
          shiftSide="right"
          shiftAmount="16%"
        />
        <div className="absolute inset-0 scrim-left pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-52 scrim-bottom pointer-events-none" />

        <div
          className={`relative z-10 w-full max-w-[1440px] mx-auto px-8 md:px-14 lg:px-20 pt-32 flex-1 flex flex-col justify-center gap-12 cine-chapter-stage ${
            activeChapter === 1 ? 'is-current' : 'is-departing'
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-10">
            <div className="space-y-4 max-w-md lg:max-w-[42%]">
              <p className={`chapter-reveal ${revealed(1)} font-label text-[10px] text-[#D6B270] text-over-photo`}>
                Ambrosia · The Evening Menu
              </p>
              <h2 className={`chapter-reveal chapter-delay-1 ${revealed(1)} font-script text-[clamp(3.1rem,5.4vw,4.9rem)] leading-[1.28] text-[#F3E2BE] text-over-photo`}>
                Signature Creations
              </h2>
              <div className={`chapter-reveal chapter-delay-2 ${revealed(1)} pt-2`} {...pauseOnHoverProps}>
                <button
                  type="button"
                  onClick={() => onJumpToMenu({ category: 'All', dietary: 'Signature' })}
                  className="font-label inline-flex items-center gap-2.5 text-[10px] text-[#D6B270] hover:text-[#F3E2BE] border-b border-[#D6B270]/45 pb-1.5 transition-colors duration-500 cursor-pointer text-over-photo"
                >
                  <span>Inspect All {DISHES.length} Plates</span>
                  <ArrowRight className="w-3.5 h-3.5 stroke-[1.3]" />
                </button>
              </div>
            </div>

            <div className={`chapter-reveal chapter-delay-3 ${revealed(1)} grid grid-cols-1 sm:grid-cols-3 gap-4 lg:max-w-2xl`}>
              {[
                { num: '48-Hour', label: 'Slow-Steeped Dal' },
                { num: 'Applewood', label: 'Live-Fire Hearth' },
                { num: '30 Plates', label: 'Seasonal Archive' },
              ].map((stat) => (
                <div key={stat.label} className="glass-surface px-6 py-5 space-y-1.5">
                  <p className="font-script text-[32px] text-[#F3E2BE] leading-[1.25]">{stat.num}</p>
                  <p className="font-body text-[15px] text-[#BFB5A4]">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Horizontal Auto-Scrolling Signature Dish Ribbon */}
        <div
          className="relative z-10 pb-24 sm:pb-16 pt-4 overflow-hidden"
          {...pauseOnHoverProps}
        >
          <div className="marquee-track">
            {[...marqueeDishes, ...marqueeDishes].map((dish, idx) => (
              <button
                key={`${dish.id}-${idx}`}
                type="button"
                onClick={() => onInspectDish(dish)}
                className="group w-[300px] shrink-0 mx-3 glass-surface hover:border-[#D6B270]/55 flex items-center gap-4 p-3 text-left transition-colors duration-500 cursor-pointer"
              >
                <div className="w-16 h-16 shrink-0 overflow-hidden bg-[#0B0908] warm-vignette">
                  <img
                    src={dish.image}
                    alt={dish.name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    style={{ objectPosition: dish.imagePosition }}
                    className="w-full h-full object-cover luxury-img-zoom"
                  />
                </div>
                <div className="min-w-0 flex-1 pr-1">
                  <p className="font-script text-[24px] leading-[1.3] text-[#F3E2BE] truncate group-hover:text-[#F7F2E8] transition-colors duration-500">
                    {dish.name}
                  </p>
                  <p className="font-body text-[14px] text-[#BFB5A4] tabular-nums">
                    {dish.category} · <span className="text-[#D6B270]">${dish.price}</span>
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ================= CHAPTER 03: CRAFT & PHILOSOPHY (FULL-BLEED, SUBJECT LEFT) ================= */}
      <section
        ref={(el) => {
          chapterRefs.current[2] = el;
        }}
        data-chapter={2}
        className="chapter-section relative min-h-screen lg:h-[100svh] w-full flex items-center overflow-hidden bg-[#0E0B09] border-y border-[#D6B270]/16"
      >
        <EditorialFrame chapterNum="03" />
        <AmbientMediaLayer
          image={ASSETS.breadsSides}
          alt="Artisan breads, blistered naan, and hearth accompaniments"
          isActive={activeChapter === 2}
          kenBurnsClass="ken-burns-a"
          imagePosition="22% center"
          shiftSide="left"
          shiftAmount="20%"
        />
        <div className="absolute inset-0 scrim-right pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-28 scrim-bottom-tight pointer-events-none" />

        <div
          className={`relative z-10 w-full max-w-[1440px] mx-auto px-8 md:px-14 lg:px-20 py-24 flex justify-end cine-chapter-stage ${
            activeChapter === 2 ? 'is-current' : 'is-departing'
          }`}
        >
          <div className="w-full max-w-lg lg:max-w-[48%] space-y-7">
            <div className="space-y-3">
              <p className={`chapter-reveal ${revealed(2)} font-label text-[10px] text-[#D6B270] text-over-photo`}>
                Meraki · Provenance &amp; Craft · Est. 2019
              </p>
              <h2 className={`chapter-reveal chapter-delay-1 ${revealed(2)} font-script text-[clamp(3rem,5vw,4.7rem)] leading-[1.28] text-[#F3E2BE] text-over-photo`}>
                Seasonal Alchemy
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {PHILOSOPHY_CARDS.map((card, i) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.title}
                    className={`chapter-reveal chapter-delay-${Math.min(i + 1, 4)} ${revealed(2)} card-gold-border p-6 space-y-2`}
                    {...pauseOnHoverProps}
                  >
                    <Icon className="w-4 h-4 text-[#D6B270] stroke-[1.3]" />
                    <h3 className="font-script text-[28px] leading-[1.26] text-[#F3E2BE]">{card.title}</h3>
                    <p className="font-body text-[15.5px] text-[#D8CFC0] leading-[1.64]">{card.caption}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ================= CHAPTER 04: MEET THE CULINARY MASTERS (PREVIEW) ================= */}
      <section
        ref={(el) => {
          chapterRefs.current[3] = el;
        }}
        data-chapter={3}
        className="chapter-section relative min-h-screen lg:h-[100svh] w-full flex items-center overflow-hidden bg-[#0B0908]"
      >
        <EditorialFrame chapterNum="04" />
        <AmbientMediaLayer
          image={ASSETS.chefPass}
          videoUrl={CHAPTER_VIDEOS.pass}
          alt="Savoré culinary brigade working beside the open hearth"
          isActive={activeChapter === 3}
          kenBurnsClass="ken-burns-a"
          imagePosition="78% 28%"
          shiftSide="right"
          shiftAmount="18%"
        />
        <div className="absolute inset-0 scrim-left pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-60 scrim-bottom pointer-events-none" />

        <div
          className={`relative z-10 w-full max-w-[1440px] mx-auto px-8 md:px-14 lg:px-20 py-24 space-y-8 cine-chapter-stage ${
            activeChapter === 3 ? 'is-current' : 'is-departing'
          }`}
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-md lg:max-w-[42%] space-y-2.5">
              <p className={`chapter-reveal ${revealed(3)} font-label text-[10px] text-[#D6B270] text-over-photo`}>
                Sine Qua Non · Culinary Visionaries
              </p>
              <h2 className={`chapter-reveal chapter-delay-1 ${revealed(3)} font-script text-[clamp(3rem,4.8vw,4.5rem)] leading-[1.28] text-[#F3E2BE] text-over-photo`}>
                Meet the Culinary Masters
              </h2>
            </div>

            <div className={`chapter-reveal chapter-delay-2 ${revealed(3)}`} {...pauseOnHoverProps}>
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="btn-editorial-outline px-7 py-3 text-[10px] inline-flex items-center gap-2.5 cursor-pointer whitespace-nowrap"
              >
                <span>Our Story &amp; Brigade</span>
                <ArrowRight className="w-3.5 h-3.5 stroke-[1.35]" />
              </button>
            </div>
          </div>

          <div
            className={`chapter-reveal chapter-delay-3 ${revealed(3)} grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5`}
            {...pauseOnHoverProps}
          >
            {CULINARY_MASTERS.map((chef) => (
              <button
                key={chef.id}
                type="button"
                onClick={() => onInspectChef(chef)}
                className="group text-left card-gold-border overflow-hidden cursor-pointer flex flex-col focus:outline-none focus-visible:ring-1 focus-visible:ring-[#D6B270]"
              >
                <div className="relative aspect-[3/4] max-h-[300px] lg:max-h-[38vh] w-full overflow-hidden bg-[#0B0908] warm-vignette">
                  <img
                    src={chef.portrait}
                    alt={`${chef.name} — ${chef.role}`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    style={{ objectPosition: chef.portraitPosition ?? '50% 16%' }}
                    className="w-full h-full object-cover luxury-img-zoom"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-32 scrim-bottom pointer-events-none" />
                  <div className="absolute bottom-3 left-4 right-4">
                    <p className="font-script text-[24px] sm:text-[26px] leading-[1.2] text-[#F3E2BE] truncate text-over-photo">
                      {chef.name}
                    </p>
                    <p className="font-label text-[8px] text-[#D6B270] truncate mt-0.5 text-over-photo">
                      {chef.role}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ================= CHAPTER 05: RESERVATIONS ================= */}
      <section
        ref={(el) => {
          chapterRefs.current[4] = el;
        }}
        data-chapter={4}
        className="chapter-section relative min-h-screen lg:h-[100svh] w-full flex flex-col justify-between overflow-hidden bg-[#0B0908]"
      >
        <EditorialFrame chapterNum="05" />
        <AmbientMediaLayer
          image="./assets/aistudio/3E74DF32-F954-4A73-B394-87D977D2CD61_73a052f1.jpeg"
          alt="The Starlight Terrace at dusk at Savoré"
          isActive={activeChapter === 4}
          kenBurnsClass="ken-burns-b"
        />
        <div className="absolute inset-0 scrim-center pointer-events-none" />

        <div
          className={`relative z-10 w-full max-w-[1440px] mx-auto px-8 sm:px-14 lg:px-20 pt-28 flex-1 flex flex-col items-center justify-center text-center gap-5 cine-chapter-stage ${
            activeChapter === 4 ? 'is-current' : 'is-departing'
          }`}
        >
          <div className={`chapter-reveal ${revealed(4)} inline-flex items-center gap-2.5 px-5 py-2.5 glass-surface`}>
            <Clock className="w-3.5 h-3.5 text-[#D6B270] stroke-[1.35]" />
            <span className={`font-label text-[9px] ${openStatus.isOpen ? 'text-[#F3E2BE]' : 'text-[#D6B270]'}`}>
              {openStatus.label}
            </span>
          </div>

          <p className={`chapter-reveal ${revealed(4)} font-label text-[10px] text-[#D6B270] pt-1 text-over-photo`}>
            Carpe Noctem
          </p>

          <h2 className={`chapter-reveal chapter-delay-1 ${revealed(4)} font-script foil-gold-text foil-over-photo text-[clamp(3.6rem,7vw,6.2rem)] leading-[1.32] max-w-4xl`}>
            Reserve Your Evening
          </h2>

          <p className={`chapter-reveal chapter-delay-2 ${revealed(4)} font-body text-[18px] sm:text-[19px] text-[#E8DFCE] max-w-xl leading-[1.72] text-over-photo`}>
            Six curated dining views · Open Hearth · Starlight Terrace · Glass Conservatory · Private Wine Vault
          </p>

          <div
            className={`chapter-reveal chapter-delay-3 ${revealed(4)} flex flex-wrap items-center justify-center gap-4 pt-3`}
            {...pauseOnHoverProps}
          >
            <button
              type="button"
              onClick={() => onNavigate('reserve')}
              className="gold-glow-btn px-9 py-4 text-[10px] inline-flex items-center gap-3 cursor-pointer whitespace-nowrap"
            >
              <span>Reserve a Table</span>
              <ArrowRight className="w-3.5 h-3.5 stroke-[1.35]" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('gallery')}
              className="relative z-20 btn-editorial-outline px-8 py-4 text-[10px] cursor-pointer whitespace-nowrap"
            >
              Explore 6 Dining Views
            </button>
          </div>
        </div>

        {/* Press Accolades Ribbon */}
        <div
          className="relative z-10 border-t border-[#D6B270]/18 bg-[#0B0908]/88 py-5 pb-20 sm:pb-5 overflow-hidden"
          {...pauseOnHoverProps}
        >
          <div className="marquee-track">
            {[...PRESS_ACCOLADES, ...PRESS_ACCOLADES].map((item, idx) => (
              <div
                key={`${item.publication}-${idx}`}
                className="shrink-0 px-8 flex items-center gap-4"
              >
                <span className="font-label text-[9px] text-[#D6B270]">
                  {item.publication}
                </span>
                <span className="text-[#F7F2E8]/85 italic font-body text-[18px]">
                  {item.quote}
                </span>
                <span className="text-[#D6B270]/55 text-[8px]" aria-hidden="true">◆</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
