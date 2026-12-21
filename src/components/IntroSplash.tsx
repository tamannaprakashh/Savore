import { useCallback, useEffect, useRef, useState } from 'react';

interface IntroSplashProps {
  onComplete: () => void;
  onExitStart?: () => void;
}

const INTRO_STORAGE_KEY = 'savore_intro_seen_v3';

// 5 organic, off-center floating collage frames (non-linear pop-in / drift / dissolve)
const COLLAGE_CLIPS = [
  {
    id: 'hearth',
    label: 'The Main Open Hearth',
    videoSrc: './intro-panel-hearth.mp4',
    objectPosition: 'center center',
    frameClass: 'top-[-3%] left-[-5%] w-[54vw] sm:w-[36vw] aspect-[16/10]',
    peakOpacity: '0.32',
    duration: '6.2s',
    delay: '-1.2s',
    driftX: '14px',
    driftY: '-10px',
    loadDelayMs: 0,
  },
  {
    id: 'chef',
    label: 'Chef Plating Detail',
    videoSrc: './intro-panel-chef.mp4',
    objectPosition: 'center 22%',
    frameClass: 'top-[20%] right-[-4%] w-[46vw] sm:w-[30vw] aspect-[4/3]',
    peakOpacity: '0.28',
    duration: '5.8s',
    delay: '-0.3s',
    driftX: '-12px',
    driftY: '10px',
    loadDelayMs: 0,
  },
  {
    id: 'terrace',
    label: 'The Starlight Terrace',
    videoSrc: './intro-panel-terrace.mp4',
    objectPosition: 'center center',
    frameClass: 'bottom-[-4%] right-[4%] w-[56vw] sm:w-[37vw] aspect-[16/10]',
    peakOpacity: '0.34',
    duration: '6.8s',
    delay: '0.9s',
    driftX: '-16px',
    driftY: '-12px',
    loadDelayMs: 650,
  },
  {
    id: 'vault',
    label: 'The Private Wine Vault',
    videoSrc: './intro-panel-vault.mp4',
    objectPosition: 'center center',
    frameClass: 'bottom-[3%] left-[-2%] w-[50vw] sm:w-[32vw] aspect-[16/10]',
    peakOpacity: '0.26',
    duration: '6.4s',
    delay: '1.8s',
    driftX: '12px',
    driftY: '-14px',
    loadDelayMs: 1300,
  },
  {
    id: 'crystal',
    label: 'Candlelit Glassware & Alcoves',
    videoSrc: './intro-panel-crystal.mp4',
    objectPosition: 'center center',
    frameClass: 'top-[1%] left-[32%] w-[44vw] sm:w-[29vw] aspect-[16/10]',
    peakOpacity: '0.24',
    duration: '5.6s',
    delay: '0.4s',
    driftX: '10px',
    driftY: '12px',
    loadDelayMs: 1950,
  },
];

// Phase 2: Oversized letter-by-letter dramatic flight specs (240ms stagger)
const FLYING_LETTERS = [
  { char: 'S', fx: '0px', fy: '-140px', fr: '0deg', fs: '4', delay: '950ms', glintDelay: '1340ms' },
  { char: 'A', fx: '-160px', fy: '-90px', fr: '0deg', fs: '3.8', delay: '1190ms', glintDelay: '1580ms' },
  { char: 'V', fx: '0px', fy: '130px', fr: '0deg', fs: '4', delay: '1430ms', glintDelay: '1820ms' },
  { char: 'O', fx: '180px', fy: '-40px', fr: '0deg', fs: '3.8', delay: '1670ms', glintDelay: '2060ms' },
  { char: 'R', fx: '-140px', fy: '110px', fr: '0deg', fs: '3.8', delay: '1910ms', glintDelay: '2300ms' },
  { char: 'È', fx: '150px', fy: '-110px', fr: '12deg', fs: '4.2', delay: '2150ms', glintDelay: '2540ms' },
];

export function hasSeenIntroThisSession(): boolean {
  try {
    return window.sessionStorage.getItem(INTRO_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markIntroSeen(): void {
  try {
    window.sessionStorage.setItem(INTRO_STORAGE_KEY, '1');
  } catch {
    // Ignore storage restrictions inside private iframes
  }
}

export function resetIntroSeen(): void {
  try {
    window.sessionStorage.removeItem(INTRO_STORAGE_KEY);
  } catch {
    // Ignore storage restrictions inside private iframes
  }
}

export function IntroSplash({ onComplete, onExitStart }: IntroSplashProps) {
  const [exiting, setExiting] = useState(false);
  const [failedVideos, setFailedVideos] = useState<Set<string>>(() => new Set());
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
  const exitStartedRef = useRef(false);
  const finishTimerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  const onExitStartRef = useRef(onExitStart);

  useEffect(() => {
    onCompleteRef.current = onComplete;
    onExitStartRef.current = onExitStart;
  }, [onComplete, onExitStart]);

  const markVideoFailed = useCallback((id: string) => {
    setFailedVideos((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const beginExit = useCallback(() => {
    if (exitStartedRef.current) return;
    exitStartedRef.current = true;
    markIntroSeen();
    setExiting(true);
    onExitStartRef.current?.();
    finishTimerRef.current = window.setTimeout(() => {
      onCompleteRef.current();
    }, 950);
  }, []);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Stagger loading & playback so all 5 videos never burst simultaneously on mount
    const loadTimers: number[] = [];
    COLLAGE_CLIPS.forEach((clip, idx) => {
      const startClip = () => {
        const vid = videoRefs.current[idx];
        if (!vid) return;
        vid.muted = true;
        if (!vid.getAttribute('src')) {
          vid.setAttribute('src', clip.videoSrc);
          vid.load();
        }
        const playPromise = vid.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            // Graceful no-op if autoplay is restricted
          });
        }
      };

      if (clip.loadDelayMs === 0) {
        startClip();
      } else {
        loadTimers.push(window.setTimeout(startClip, clip.loadDelayMs));
      }
    });

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const holdDuration = prefersReduced ? 1800 : 4600;

    const autoExitTimer = window.setTimeout(() => {
      beginExit();
    }, holdDuration);

    return () => {
      document.body.style.overflow = prevOverflow;
      loadTimers.forEach((t) => window.clearTimeout(t));
      window.clearTimeout(autoExitTimer);
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
        finishTimerRef.current = null;
      }
    };
  }, [beginExit]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') beginExit();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [beginExit]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Savorè"
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#0B0908] select-none transition-[opacity,transform] duration-[950ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
        exiting
          ? 'opacity-0 scale-[1.04] pointer-events-none'
          : 'opacity-100 scale-100'
      }`}
    >
      {/* 1. Random Scattered Cinematic Background Collage (5 dimmed feathered-edge frames) */}
      <div
        className="absolute inset-0 overflow-hidden pointer-events-none bg-[#0B0908]"
        aria-hidden="true"
      >
        {COLLAGE_CLIPS.map((clip, idx) => (
          <div
            key={clip.id}
            className={`absolute overflow-hidden intro-collage-frame ${clip.frameClass}`}
            style={
              {
                '--peak-opacity': clip.peakOpacity,
                '--drift-x': clip.driftX,
                '--drift-y': clip.driftY,
                animationDuration: clip.duration,
                animationDelay: clip.delay,
                maskImage:
                  'radial-gradient(ellipse 68% 68% at 50% 50%, #000 35%, transparent 100%)',
                WebkitMaskImage:
                  'radial-gradient(ellipse 68% 68% at 50% 50%, #000 35%, transparent 100%)',
              } as React.CSSProperties
            }
          >
            {!failedVideos.has(clip.id) && (
              <video
                ref={(el) => {
                  videoRefs.current[idx] = el;
                }}
                muted
                loop
                playsInline
                preload="none"
                onError={() => markVideoFailed(clip.id)}
                style={{ objectPosition: clip.objectPosition }}
                className="relative w-full h-full object-cover brightness-[0.42] contrast-[1.08]"
              />
            )}
          </div>
        ))}
      </div>

      {/* Rich dark radial vignette centered behind the crest & flying wordmark */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(8, 6, 5, 0.78) 0%, rgba(11, 9, 8, 0.56) 34%, rgba(11, 9, 8, 0.72) 66%, rgba(8, 6, 5, 0.96) 100%)',
        }}
        aria-hidden="true"
      />

      {/* Subtle hairline corner brackets */}
      <span
        className="editorial-bracket top-6 left-6 sm:top-9 sm:left-9 border-t border-l intro-bracket-fade"
        aria-hidden="true"
      />
      <span
        className="editorial-bracket top-6 right-6 sm:top-9 sm:right-9 border-t border-r intro-bracket-fade"
        aria-hidden="true"
      />
      <span
        className="editorial-bracket bottom-6 left-6 sm:bottom-9 sm:left-9 border-b border-l intro-bracket-fade"
        aria-hidden="true"
      />
      <span
        className="editorial-bracket bottom-6 right-6 sm:bottom-9 sm:right-9 border-b border-r intro-bracket-fade"
        aria-hidden="true"
      />

      {/* Center Stage: Phase 1 Crest Pop-In + Phase 2 Oversized Flying Letters + Phase 3 Sheen */}
      <div className="relative z-10 px-6 flex flex-col items-center text-center">
        {/* Phase 1 — Dramatic "S" Crest Pop-In with Expanding Hairline Gold Shockwave Ring */}
        <div className="relative mb-6 sm:mb-8 flex items-center justify-center">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute w-[190px] h-[190px] sm:w-[248px] sm:h-[248px] rounded-full border border-[#D6B270]/70 intro-shockwave-ring"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute w-[190px] h-[190px] sm:w-[248px] sm:h-[248px] rounded-full border border-[#F3E2BE]/35 intro-shockwave-ring-outer"
          />
          <div className="relative intro-crest-pop">
            <img
              src="./savore-crest.png"
              alt="Savorè ornate antique-gold crest"
              loading="eager"
              decoding="sync"
              className="w-[168px] sm:w-[216px] md:w-[244px] h-auto object-contain select-none pointer-events-none"
              style={{
                mixBlendMode: 'screen',
              }}
            />
          </div>
        </div>

        {/* Phase 2 — Oversized Letter-by-Letter Flight: S · A · V · O · R · È */}
        <div className="relative inline-flex items-center justify-center">
          <h1
            aria-label="SAVORÈ"
            className="font-display font-medium text-[clamp(2.5rem,7.2vw,5.4rem)] leading-none tracking-[0.26em] pl-[0.26em] text-[#D6B270] inline-flex items-baseline"
          >
            {FLYING_LETTERS.map((item) => (
              <span
                key={item.char}
                aria-hidden="true"
                className="relative inline-block intro-letter-fly"
                style={
                  {
                    '--fx': item.fx,
                    '--fy': item.fy,
                    '--fr': item.fr,
                    '--fs': item.fs,
                    animationDelay: item.delay,
                  } as React.CSSProperties
                }
              >
                {item.char}
                {/* Delicate warm gold spark pulse on lock */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 sm:w-14 sm:h-14 rounded-full intro-letter-glint"
                  style={{ animationDelay: item.glintDelay }}
                />
              </span>
            ))}
          </h1>

          {/* Phase 3 — Aligned Single Metallic Gold Sheen Sweep gliding across completed SAVORÈ */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 font-display font-medium text-[clamp(2.5rem,7.2vw,5.4rem)] leading-none tracking-[0.26em] pl-[0.26em] intro-sheen-overlay flex items-baseline justify-center"
          >
            SAVORÈ
          </span>
        </div>

        {/* Phase 3 — Hairline Tapered Divider + Italic Subtitle Reveal */}
        <div className="mt-6 sm:mt-7 flex flex-col items-center w-60 sm:w-80">
          <div
            className="h-px w-full bg-gradient-to-r from-transparent via-[#D6B270]/75 to-transparent intro-divider-expand-v3"
            aria-hidden="true"
          />
          <p className="mt-4 font-heading italic text-[17px] sm:text-[20px] tracking-[0.08em] text-[#F3E2BE]/86 intro-subtitle-reveal-v3">
            The Art of Unhurried Dining
          </p>
        </div>
      </div>

      {/* Subtle Hairline Skip Intro Button */}
      <button
        type="button"
        onClick={beginExit}
        className="fixed bottom-7 right-7 sm:bottom-10 sm:right-10 z-20 px-4 py-1.5 border border-[#D6B270]/35 bg-[#0B0908]/55 font-label text-[9.5px] tracking-[0.22em] text-[#BFB5A4] hover:text-[#F3E2BE] hover:border-[#D6B270]/75 transition-colors duration-300 cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#D6B270]"
      >
        Skip Intro
      </button>
    </div>
  );
}
