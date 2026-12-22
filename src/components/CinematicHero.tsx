import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Pause, Play } from 'lucide-react';
import { ASSETS } from '../data/restaurantData';
import { MenuCategory, PageRoute } from '../types';

interface HeroChapter {
  id: string;
  label: string;
  eyebrow: string;
  headlineLine1: string;
  headlineAccent: string;
  description: string;
  image: string;
  videoUrl: string;
  kenBurns: 'ken-burns-a' | 'ken-burns-b';
  primaryCta: string;
  secondaryCta?: string;
  onAction: 'reserve' | 'signatures' | 'team' | 'bar';
}

const CHAPTERS: HeroChapter[] = [
  {
    id: 'hearth',
    label: 'The Hearth',
    eyebrow: 'Chapter 01 · The Hearth',
    headlineLine1: 'Heritage Fire.',
    headlineAccent: 'Modern Craft.',
    description:
      'Aged applewood embers, rare Kashmiri saffron, and quiet architectural restraint meet in an intimate evening ritual.',
    image: ASSETS.heroDining,
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-chef-flambing-food-in-a-frying-pan-43612-large.mp4',
    kenBurns: 'ken-burns-a',
    primaryCta: 'Reserve a Table',
    secondaryCta: 'Explore the Menu',
    onAction: 'reserve',
  },
  {
    id: 'burrata',
    label: 'Signature Dish',
    eyebrow: 'Chapter 02 · Smoked Saffron Burrata',
    headlineLine1: 'Artistry on',
    headlineAccent: 'Every Plate.',
    description:
      'Blistered heirloom tomatoes, torn artisan burrata, aged tamarind ribbons, and fragrant drops of Kashmir saffron oil.',
    image: ASSETS.burrataChaat,
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-sauce-being-poured-over-a-dish-42874-large.mp4',
    kenBurns: 'ken-burns-b',
    primaryCta: 'View Signature Dishes',
    onAction: 'signatures',
  },
  {
    id: 'chef',
    label: 'Behind the Pass',
    eyebrow: 'Chapter 03 · Executive Chef',
    headlineLine1: 'Crafted by',
    headlineAccent: 'Master Hands.',
    description:
      'Every spice is whole-roasted moments before service beneath the golden lamps of our open clay hearth pass.',
    image: ASSETS.chefPass,
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-chef-preparing-a-dish-in-a-restaurant-kitchen-43618-large.mp4',
    kenBurns: 'ken-burns-a',
    primaryCta: 'Meet the Team',
    onAction: 'team',
  },
  {
    id: 'bar',
    label: 'Alchemist’s Bar',
    eyebrow: 'Chapter 04 · The Elixirs',
    headlineLine1: 'Spirits Infused',
    headlineAccent: 'with Spice.',
    description:
      'Hand-carved crystal ice, smoked applewood wisps, green cardamom bitters, and zero-proof botanical infusions.',
    image: ASSETS.elixirBar,
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-pouring-whiskey-in-a-glass-with-ice-42897-large.mp4',
    kenBurns: 'ken-burns-b',
    primaryCta: 'See the Bar Menu',
    onAction: 'bar',
  },
];

const SLIDE_DURATION_MS = 7000;

interface CinematicHeroProps {
  onNavigate: (route: PageRoute) => void;
  onJumpToMenu: (options: { category?: MenuCategory; dietary?: 'All' | 'Signature' }) => void;
}

export function CinematicHero({ onNavigate, onJumpToMenu }: CinematicHeroProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const [progress, setProgress] = useState(0);
  const [videoReady, setVideoReady] = useState<Record<string, boolean>>({});
  const [videoFailed, setVideoFailed] = useState<Record<string, boolean>>({});

  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const elapsedRef = useRef(0);
  const lastTickRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  const activeChapter = CHAPTERS[activeIndex];
  const isPlaying = !isPaused && !isTabHidden;

  const advanceToNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % CHAPTERS.length);
    elapsedRef.current = 0;
    lastTickRef.current = null;
    setProgress(0);
  }, []);

  const jumpToChapter = (index: number) => {
    setActiveIndex(index);
    elapsedRef.current = 0;
    lastTickRef.current = null;
    setProgress(0);
    const targetVideo = videoRefs.current[index];
    if (targetVideo) {
      targetVideo.currentTime = 0;
      if (isPlaying) {
        targetVideo.play().catch(() => {});
      }
    }
  };

  // Pause auto-advance when browser tab is hidden
  useEffect(() => {
    const onVisibility = () => setIsTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Control active video playback cleanly
  useEffect(() => {
    videoRefs.current.forEach((vid, idx) => {
      if (!vid) return;
      if (idx === activeIndex && isPlaying && !videoFailed[CHAPTERS[idx].id]) {
        vid.play().catch(() => {});
      } else {
        vid.pause();
      }
    });
  }, [activeIndex, isPlaying, videoFailed]);

  // Synchronized RAF progress loop (syncs to active video if playing, else smooth 7s timer)
  useEffect(() => {
    if (!isPlaying) {
      lastTickRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (lastTickRef.current === null) {
        lastTickRef.current = now;
      }
      const delta = now - lastTickRef.current;
      lastTickRef.current = now;

      const activeVid = videoRefs.current[activeIndex];
      const hasLiveVideo =
        activeVid &&
        videoReady[activeChapter.id] &&
        !videoFailed[activeChapter.id] &&
        !activeVid.paused &&
        activeVid.duration > 0 &&
        Number.isFinite(activeVid.duration);

      if (hasLiveVideo) {
        const capDuration = Math.min(activeVid.duration, 9);
        const pct = Math.min(100, (activeVid.currentTime / capDuration) * 100);
        setProgress(pct);
        if (activeVid.currentTime >= capDuration) {
          advanceToNext();
          return;
        }
      } else {
        elapsedRef.current += delta;
        const pct = Math.min(100, (elapsedRef.current / SLIDE_DURATION_MS) * 100);
        setProgress(pct);
        if (elapsedRef.current >= SLIDE_DURATION_MS) {
          advanceToNext();
          return;
        }
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, [activeIndex, activeChapter.id, isPlaying, videoReady, videoFailed, advanceToNext]);

  const handlePrimaryAction = (action: HeroChapter['onAction']) => {
    if (action === 'reserve') {
      onNavigate('reserve');
    } else if (action === 'signatures') {
      onJumpToMenu({ category: 'All', dietary: 'Signature' });
    } else if (action === 'team') {
      onNavigate('about');
    } else if (action === 'bar') {
      onJumpToMenu({ category: 'Elixirs & Cocktails', dietary: 'All' });
    }
  };

  return (
    <section
      aria-label="Saffron & Ash cinematic showcase"
      className="relative min-h-screen w-full flex items-end lg:items-center overflow-hidden bg-[#0B0D0C]"
    >
      {/* Background media reel layers */}
      {CHAPTERS.map((chapter, idx) => {
        const isActive = idx === activeIndex;
        const ready = Boolean(videoReady[chapter.id]);
        const failed = Boolean(videoFailed[chapter.id]);

        return (
          <div
            key={chapter.id}
            aria-hidden={!isActive}
            className={`absolute inset-0 transition-opacity duration-1000 ease-out will-change-transform ${
              isActive ? 'opacity-100 z-0 scale-100' : 'opacity-0 pointer-events-none scale-[1.04]'
            }`}
            style={{
              transitionProperty: 'opacity, transform',
              transitionDuration: '1100ms, 1400ms',
              transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            {/* Soft full-bleed ambient echo so candlelight/bokeh flows seamlessly behind left text */}
            <img
              src={chapter.image}
              alt=""
              aria-hidden="true"
              loading={idx === 0 ? 'eager' : 'lazy'}
              referrerPolicy="no-referrer"
              className="hidden md:block absolute inset-0 w-full h-full object-cover scale-110 blur-[22px] opacity-45 brightness-[0.55] pointer-events-none"
            />

            {/* Always-ready Ken Burns animated photography layer, shifted cleanly into open right zone */}
            <div
              className="absolute inset-0 overflow-hidden focal-shift-right focal-mask-right"
              style={{ ['--focal-shift' as string]: '20%' }}
            >
              <img
                key={isActive ? `${chapter.id}-active` : chapter.id}
                src={chapter.image}
                alt={chapter.label}
                loading={idx === 0 ? 'eager' : 'lazy'}
                referrerPolicy="no-referrer"
                className={`w-full h-full object-cover object-[78%_center] ${
                  isActive && isPlaying ? chapter.kenBurns : ''
                }`}
              />
            </div>

            {/* Optional live muted MP4 video layer fading cleanly in when buffered */}
            {!failed && (
              <div
                className="absolute inset-0 overflow-hidden focal-shift-right focal-mask-right"
                style={{ ['--focal-shift' as string]: '20%' }}
              >
                <video
                  ref={(el) => {
                    videoRefs.current[idx] = el;
                  }}
                  src={chapter.videoUrl}
                  muted
                  playsInline
                  preload="auto"
                  onCanPlay={() =>
                    setVideoReady((prev) => ({ ...prev, [chapter.id]: true }))
                  }
                  onError={() =>
                    setVideoFailed((prev) => ({ ...prev, [chapter.id]: true }))
                  }
                  onEnded={() => {
                    if (idx === activeIndex && isPlaying) {
                      advanceToNext();
                    }
                  }}
                  className={`w-full h-full object-cover object-[78%_center] transition-opacity duration-700 ${
                    ready ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </div>
            )}
          </div>
        );
      })}

      {/* Scoped directional gradient scrim — dark only behind left text column */}
      <div className="absolute inset-0 z-10 scrim-left pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-28 z-10 scrim-bottom-tight pointer-events-none" />

      {/* Active Chapter Editorial Copy */}
      <div className="relative z-20 w-full max-w-[1440px] mx-auto px-8 md:px-14 lg:px-20 pt-36 pb-28 lg:pb-24">
        <div key={activeChapter.id} className="max-w-md lg:max-w-[42%] space-y-6">
          <p className="hero-stagger-1 text-xs tracking-[0.22em] text-[#D4AF37] text-over-photo">
            {activeChapter.eyebrow}
          </p>

          <h1 className="hero-stagger-2 font-serif text-[clamp(2.7rem,4.9vw,4.6rem)] font-medium leading-[1.03] tracking-[0.01em] text-[#F4EFE6] text-over-photo">
            {activeChapter.headlineLine1}
            <br />
            <span className="italic text-[#E5C76B]">{activeChapter.headlineAccent}</span>
          </h1>

          <p className="hero-stagger-3 text-base sm:text-lg text-[#F4EFE6]/90 leading-relaxed max-w-md font-light text-over-photo">
            {activeChapter.description}
          </p>

          <div className="hero-stagger-4 flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => handlePrimaryAction(activeChapter.onAction)}
              className="gold-glow-btn px-7 py-3.5 text-xs font-semibold tracking-[0.08em] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <span>{activeChapter.primaryCta}</span>
              <ArrowRight className="w-4 h-4 stroke-[1.6]" />
            </button>

            {activeChapter.secondaryCta && (
              <button
                type="button"
                onClick={() => onNavigate('menu')}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 text-xs font-medium tracking-[0.08em] text-[#F4EFE6] border border-[#D4AF37]/40 hover:border-[#D4AF37] hover:bg-[#D4AF37]/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{activeChapter.secondaryCta}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Apple-Style Minimal Pill Progress Indicators + Pause/Play */}
      <div className="absolute bottom-8 sm:bottom-10 left-0 right-0 z-20 flex items-center justify-center px-6">
        <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-full bg-[#0B0D0C]/65 backdrop-blur-md border border-[#D4AF37]/20">
          <div className="flex items-center gap-2" role="tablist" aria-label="Hero showcase chapters">
            {CHAPTERS.map((chapter, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={chapter.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Jump to chapter ${idx + 1}: ${chapter.label}`}
                  onClick={() => jumpToChapter(idx)}
                  className={`relative h-1.5 rounded-full overflow-hidden transition-all duration-500 cursor-pointer ${
                    active ? 'w-14 bg-[#F4EFE6]/25' : 'w-2.5 bg-[#F4EFE6]/30 hover:bg-[#F4EFE6]/55'
                  }`}
                >
                  {active && (
                    <span
                      className="absolute inset-y-0 left-0 bg-[#D4AF37] rounded-full will-change-transform"
                      style={{ width: `${progress}%` }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <span className="h-3.5 w-px bg-[#F4EFE6]/15" aria-hidden="true" />

          <button
            type="button"
            onClick={() => setIsPaused((prev) => !prev)}
            aria-label={isPaused ? 'Resume showcase playback' : 'Pause showcase playback'}
            className="w-7 h-7 rounded-full flex items-center justify-center text-[#F4EFE6]/85 hover:text-[#D4AF37] hover:bg-[#D4AF37]/10 transition-colors cursor-pointer"
          >
            {isPaused ? (
              <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
            ) : (
              <Pause className="w-3.5 h-3.5 fill-current" />
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
