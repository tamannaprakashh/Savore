import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Volume2, VolumeX } from 'lucide-react';

interface AmbientAudioContextValue {
  isMuted: boolean;
  toggleMute: () => void;
}

const AmbientAudioContext = createContext<AmbientAudioContextValue>({
  isMuted: false,
  toggleMute: () => {},
});

export function useAmbientAudio() {
  return useContext(AmbientAudioContext);
}

const TARGET_VOLUME = 0.25;
const FADE_IN_SECONDS = 1.5;
const TOGGLE_FADE_SECONDS = 0.45;
const CHORD_DURATION_MS = 9500;
const CHORD_FADE_SEC = 4.2;

// Warm, soothing late-evening fine-dining chord progression (Hz):
// Fmaj9 -> Dm9 -> Bbmaj9 -> C6add9
const CHORDS: number[][] = [
  [87.31, 130.81, 220.0, 329.63, 392.0], // Fmaj9
  [73.42, 110.0, 174.61, 261.63, 329.63], // Dm9
  [116.54, 174.61, 293.66, 440.0, 523.25], // Bbmaj9
  [130.81, 196.0, 220.0, 293.66, 329.63], // C6add9
];

const UNLOCK_EVENTS: Array<keyof WindowEventMap> = [
  'pointerdown',
  'click',
  'touchstart',
  'keydown',
  'wheel',
];

function createHallImpulse(ctx: AudioContext, durationSec = 3.8, decay = 2.6): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const impulse = ctx.createBuffer(2, length, sampleRate);

  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.pow(1 - t, decay) * Math.min(1, i / (sampleRate * 0.04));
      // One-pole low-pass on white noise for a velvety warm hall tail
      const white = Math.random() * 2 - 1;
      last = last * 0.72 + white * 0.28;
      data[i] = last * env;
    }
  }
  return impulse;
}

interface AmbientAudioProviderProps {
  children: ReactNode;
  /** Optional external MP3/OGG path (relative to base './'). Falls back to Web Audio pad if omitted or unavailable. */
  audioSrc?: string;
}

export function AmbientAudioProvider({ children, audioSrc }: AmbientAudioProviderProps) {
  const [isMuted, setIsMuted] = useState(false);

  const isMutedRef = useRef(false);
  const hasFadedInRef = useRef(false);
  const isPlayingRef = useRef(false);
  const unmountedRef = useRef(false);

  // HTML5 Audio fallback/override refs (used only when audioSrc is explicitly provided)
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const htmlFadeRafRef = useRef<number | null>(null);
  const usingHtmlAudioRef = useRef(false);

  // Web Audio API refs
  const ctxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const chordTimerRef = useRef<number | null>(null);
  const shimmerTimerRef = useRef<number | null>(null);
  const chordIndexRef = useRef(0);
  const listenersAttachedRef = useRef(false);
  const unlockHandlerRef = useRef<(() => void) | null>(null);

  const removeUnlockListeners = useCallback(() => {
    if (!listenersAttachedRef.current || !unlockHandlerRef.current) return;
    const handler = unlockHandlerRef.current;
    UNLOCK_EVENTS.forEach((evt) => {
      window.removeEventListener(evt, handler);
    });
    listenersAttachedRef.current = false;
  }, []);

  const stopHtmlFade = useCallback(() => {
    if (htmlFadeRafRef.current !== null) {
      window.cancelAnimationFrame(htmlFadeRafRef.current);
      htmlFadeRafRef.current = null;
    }
  }, []);

  const fadeHtmlAudioTo = useCallback(
    (target: number, durationSec: number) => {
      const el = audioElRef.current;
      if (!el) return;
      stopHtmlFade();
      const startVol = el.volume;
      const startTime = performance.now();
      const durationMs = Math.max(50, durationSec * 1000);

      const step = (now: number) => {
        if (!audioElRef.current) return;
        const t = Math.min(1, (now - startTime) / durationMs);
        // Smooth ease-out curve
        const eased = 1 - Math.pow(1 - t, 2);
        audioElRef.current.volume = Math.max(
          0,
          Math.min(1, startVol + (target - startVol) * eased)
        );
        if (t < 1) {
          htmlFadeRafRef.current = window.requestAnimationFrame(step);
        } else {
          htmlFadeRafRef.current = null;
        }
      };
      htmlFadeRafRef.current = window.requestAnimationFrame(step);
    },
    [stopHtmlFade]
  );

  const fadeMasterGainTo = useCallback((target: number, durationSec: number) => {
    const ctx = ctxRef.current;
    const master = masterGainRef.current;
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    try {
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(target, now + durationSec);
    } catch {
      // Ignore audio scheduling errors silently
    }
  }, []);

  const triggerInitialFadeIn = useCallback(() => {
    if (hasFadedInRef.current) return;
    hasFadedInRef.current = true;
    isPlayingRef.current = true;
    removeUnlockListeners();

    if (usingHtmlAudioRef.current) {
      fadeHtmlAudioTo(isMutedRef.current ? 0 : TARGET_VOLUME, FADE_IN_SECONDS);
    } else {
      fadeMasterGainTo(isMutedRef.current ? 0 : TARGET_VOLUME, FADE_IN_SECONDS);
    }
  }, [fadeHtmlAudioTo, fadeMasterGainTo, removeUnlockListeners]);

  const scheduleChord = useCallback(
    (ctx: AudioContext, padBus: GainNode, reverbSend: GainNode) => {
      if (unmountedRef.current || ctx.state === 'closed') return;

      const freqs = CHORDS[chordIndexRef.current % CHORDS.length];
      chordIndexRef.current += 1;
      const now = ctx.currentTime;
      const holdSec = CHORD_DURATION_MS / 1000;
      const totalSec = holdSec + CHORD_FADE_SEC;

      const chordGain = ctx.createGain();
      chordGain.gain.setValueAtTime(0.0001, now);
      chordGain.gain.linearRampToValueAtTime(1.0, now + CHORD_FADE_SEC);
      chordGain.gain.setValueAtTime(1.0, now + holdSec);
      chordGain.gain.linearRampToValueAtTime(0.0001, now + totalSec);

      const chordFilter = ctx.createBiquadFilter();
      chordFilter.type = 'lowpass';
      chordFilter.frequency.setValueAtTime(460, now);
      chordFilter.frequency.linearRampToValueAtTime(640, now + holdSec * 0.55);
      chordFilter.frequency.linearRampToValueAtTime(430, now + totalSec);
      chordFilter.Q.setValueAtTime(0.55, now);

      chordFilter.connect(chordGain);
      chordGain.connect(padBus);
      chordGain.connect(reverbSend);

      freqs.forEach((freq, idx) => {
        const oscMain = ctx.createOscillator();
        const oscDetune = ctx.createOscillator();
        const voiceGain = ctx.createGain();

        oscMain.type = idx === 0 ? 'sine' : 'triangle';
        oscMain.frequency.setValueAtTime(freq, now);

        oscDetune.type = 'sine';
        oscDetune.frequency.setValueAtTime(freq, now);
        oscDetune.detune.setValueAtTime(idx % 2 === 0 ? 4.5 : -4.5, now);

        const baseLevel = idx === 0 ? 0.22 : idx === 1 ? 0.14 : 0.085;
        voiceGain.gain.setValueAtTime(baseLevel, now);

        oscMain.connect(voiceGain);
        oscDetune.connect(voiceGain);
        voiceGain.connect(chordFilter);

        oscMain.start(now);
        oscDetune.start(now);
        oscMain.stop(now + totalSec + 0.2);
        oscDetune.stop(now + totalSec + 0.2);
      });
    },
    []
  );

  const scheduleShimmerNote = useCallback((ctx: AudioContext, reverbSend: GainNode) => {
    if (unmountedRef.current || ctx.state === 'closed') return;
    if (ctx.state !== 'running') {
      shimmerTimerRef.current = window.setTimeout(() => {
        if (ctxRef.current && ctxRef.current.state !== 'closed') {
          scheduleShimmerNote(ctxRef.current, reverbSend);
        }
      }, 1500);
      return;
    }

    const prevIdx = Math.max(0, (chordIndexRef.current - 1) % CHORDS.length);
    const chord = CHORDS[prevIdx];
    // Pick one of the upper warm notes for a delicate felt-piano/harp overtone
    const baseFreq = chord[2 + Math.floor(Math.random() * (chord.length - 2))];
    const freq = Math.random() > 0.55 ? baseFreq * 2 : baseFreq;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const noteGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);

    noteGain.gain.setValueAtTime(0.0001, now);
    noteGain.gain.linearRampToValueAtTime(0.055, now + 0.08);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 4.4);

    osc.connect(filter);
    filter.connect(noteGain);
    noteGain.connect(reverbSend);

    osc.start(now);
    osc.stop(now + 4.6);

    const nextDelay = 3000 + Math.random() * 2400;
    shimmerTimerRef.current = window.setTimeout(() => {
      if (ctxRef.current && ctxRef.current.state !== 'closed') {
        scheduleShimmerNote(ctxRef.current, reverbSend);
      }
    }, nextDelay);
  }, []);

  const initWebAudioPad = useCallback((): AudioContext | null => {
    if (ctxRef.current) return ctxRef.current;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    try {
      const ctx = new AudioCtx();
      ctxRef.current = ctx;

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0, ctx.currentTime);
      masterGainRef.current = masterGain;

      // Subtle warm output tone shaping
      const masterTone = ctx.createBiquadFilter();
      masterTone.type = 'lowpass';
      masterTone.frequency.setValueAtTime(2400, ctx.currentTime);
      masterTone.Q.setValueAtTime(0.4, ctx.currentTime);

      const padBus = ctx.createGain();
      padBus.gain.setValueAtTime(0.62, ctx.currentTime);

      const reverbSend = ctx.createGain();
      reverbSend.gain.setValueAtTime(0.55, ctx.currentTime);

      const convolver = ctx.createConvolver();
      convolver.buffer = createHallImpulse(ctx);

      const reverbReturn = ctx.createGain();
      reverbReturn.gain.setValueAtTime(0.75, ctx.currentTime);

      padBus.connect(masterTone);
      reverbSend.connect(convolver);
      convolver.connect(reverbReturn);
      reverbReturn.connect(masterTone);
      masterTone.connect(masterGain);
      masterGain.connect(ctx.destination);

      // Gentle continuous chord loop (only schedule subsequent chords once running)
      scheduleChord(ctx, padBus, reverbSend);
      chordTimerRef.current = window.setInterval(() => {
        if (ctxRef.current && ctxRef.current.state === 'running') {
          scheduleChord(ctxRef.current, padBus, reverbSend);
        }
      }, CHORD_DURATION_MS);

      // Sparse delicate felt-piano/harp overtones
      shimmerTimerRef.current = window.setTimeout(() => {
        if (ctxRef.current && ctxRef.current.state !== 'closed') {
          scheduleShimmerNote(ctxRef.current, reverbSend);
        }
      }, 1800);

      ctx.onstatechange = () => {
        if (!unmountedRef.current && ctx.state === 'running') {
          triggerInitialFadeIn();
        }
      };

      return ctx;
    } catch {
      return null;
    }
  }, [scheduleChord, scheduleShimmerNote, triggerInitialFadeIn]);

  const attachUnlockListeners = useCallback(() => {
    if (listenersAttachedRef.current || isPlayingRef.current) return;

    const handleUnlock = () => {
      if (isPlayingRef.current) {
        removeUnlockListeners();
        return;
      }

      if (usingHtmlAudioRef.current && audioElRef.current) {
        const el = audioElRef.current;
        el.play()
          .then(() => {
            if (!unmountedRef.current) {
              triggerInitialFadeIn();
            }
          })
          .catch(() => {
            // Silently wait for a gesture that the browser permits (e.g., pointerdown/keydown)
            if (!isPlayingRef.current) {
              removeUnlockListeners();
              attachUnlockListeners();
            }
          });
        return;
      }

      const ctx = initWebAudioPad();
      if (!ctx) return;

      if (ctx.state === 'running') {
        triggerInitialFadeIn();
        return;
      }

      ctx
        .resume()
        .then(() => {
          if (!unmountedRef.current && ctx.state === 'running') {
            triggerInitialFadeIn();
          } else if (!isPlayingRef.current) {
            removeUnlockListeners();
            attachUnlockListeners();
          }
        })
        .catch(() => {
          if (!isPlayingRef.current) {
            removeUnlockListeners();
            attachUnlockListeners();
          }
        });
    };

    unlockHandlerRef.current = handleUnlock;
    listenersAttachedRef.current = true;
    UNLOCK_EVENTS.forEach((evt) => {
      window.addEventListener(evt, handleUnlock, { passive: true, once: true });
    });
  }, [initWebAudioPad, removeUnlockListeners, triggerInitialFadeIn]);

  // Mount once globally and attempt immediate autoplay silently
  useEffect(() => {
    unmountedRef.current = false;

    const startWebAudio = () => {
      usingHtmlAudioRef.current = false;
      const ctx = initWebAudioPad();
      if (!ctx) return;

      if (ctx.state === 'running') {
        triggerInitialFadeIn();
        return;
      }

      // Attempt immediate resume without requiring a button click
      ctx
        .resume()
        .then(() => {
          if (!unmountedRef.current && ctx.state === 'running') {
            triggerInitialFadeIn();
          } else {
            attachUnlockListeners();
          }
        })
        .catch(() => {
          attachUnlockListeners();
        });
    };

    if (audioSrc) {
      try {
        const el = new Audio(audioSrc);
        el.loop = true;
        el.autoplay = true;
        el.preload = 'auto';
        el.volume = 0;
        el.setAttribute('playsinline', 'true');
        audioElRef.current = el;
        usingHtmlAudioRef.current = true;

        const handleError = () => {
          if (unmountedRef.current) return;
          audioElRef.current = null;
          usingHtmlAudioRef.current = false;
          startWebAudio();
        };
        el.addEventListener('error', handleError, { once: true });

        const playPromise = el.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(() => {
              if (!unmountedRef.current) {
                triggerInitialFadeIn();
              }
            })
            .catch(() => {
              // Autoplay blocked — silently wait for first interaction
              attachUnlockListeners();
            });
        }
      } catch {
        startWebAudio();
      }
    } else {
      startWebAudio();
    }

    return () => {
      unmountedRef.current = true;
      removeUnlockListeners();
      stopHtmlFade();
      if (chordTimerRef.current !== null) {
        window.clearInterval(chordTimerRef.current);
        chordTimerRef.current = null;
      }
      if (shimmerTimerRef.current !== null) {
        window.clearTimeout(shimmerTimerRef.current);
        shimmerTimerRef.current = null;
      }
      if (audioElRef.current) {
        try {
          audioElRef.current.pause();
          audioElRef.current.src = '';
        } catch {
          // Ignore cleanup errors
        }
        audioElRef.current = null;
      }
      if (ctxRef.current) {
        try {
          ctxRef.current.onstatechange = null;
          void ctxRef.current.close();
        } catch {
          // Ignore cleanup errors
        }
        ctxRef.current = null;
      }
    };
  }, [
    audioSrc,
    attachUnlockListeners,
    initWebAudioPad,
    removeUnlockListeners,
    stopHtmlFade,
    triggerInitialFadeIn,
  ]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      isMutedRef.current = next;

      // Ensure audio engine is resumed on this explicit click if still suspended
      if (!next && !isPlayingRef.current) {
        if (usingHtmlAudioRef.current && audioElRef.current) {
          audioElRef.current
            .play()
            .then(() => triggerInitialFadeIn())
            .catch(() => {});
        } else {
          const ctx = initWebAudioPad();
          if (ctx) {
            ctx
              .resume()
              .then(() => {
                if (ctx.state === 'running') {
                  triggerInitialFadeIn();
                }
              })
              .catch(() => {});
          }
        }
        return next;
      }

      if (usingHtmlAudioRef.current) {
        fadeHtmlAudioTo(next ? 0 : TARGET_VOLUME, TOGGLE_FADE_SECONDS);
      } else {
        fadeMasterGainTo(next ? 0 : TARGET_VOLUME, TOGGLE_FADE_SECONDS);
      }
      return next;
    });
  }, [fadeHtmlAudioTo, fadeMasterGainTo, initWebAudioPad, triggerInitialFadeIn]);

  return (
    <AmbientAudioContext.Provider value={{ isMuted, toggleMute }}>
      {children}
    </AmbientAudioContext.Provider>
  );
}

interface AmbientMuteButtonProps {
  variant?: 'inline' | 'pill' | 'floating';
}

export function AmbientMuteButton({ variant = 'pill' }: AmbientMuteButtonProps) {
  const { isMuted, toggleMute } = useAmbientAudio();
  const label = isMuted ? 'Unmute ambient audio' : 'Mute ambient audio';

  if (variant === 'inline') {
    return (
      <button
        type="button"
        onClick={toggleMute}
        aria-label={label}
        aria-pressed={!isMuted}
        title={label}
        className={`w-6 h-6 rounded-full inline-flex items-center justify-center border transition-colors duration-300 cursor-pointer shrink-0 ${
          isMuted
            ? 'border-[#F7F2E8]/22 text-[#BFB5A4] hover:text-[#F7F2E8] hover:border-[#D6B270]/50'
            : 'border-[#D6B270]/70 bg-[#D6B270]/14 text-[#F3E2BE] hover:bg-[#D6B270]/24'
        }`}
      >
        {isMuted ? (
          <VolumeX className="w-3 h-3 stroke-[1.6]" />
        ) : (
          <Volume2 className="w-3 h-3 stroke-[1.6]" />
        )}
      </button>
    );
  }

  if (variant === 'floating') {
    return (
      <button
        type="button"
        onClick={toggleMute}
        aria-label={label}
        aria-pressed={!isMuted}
        title={label}
        className={`fixed bottom-5 left-5 sm:bottom-6 sm:left-6 z-30 h-10 w-10 rounded-full border inline-flex items-center justify-center glass-surface shadow-[0_12px_28px_rgba(0,0,0,0.45)] transition-colors duration-300 cursor-pointer ${
          isMuted
            ? 'border-[#F7F2E8]/22 text-[#BFB5A4] hover:text-[#F7F2E8]'
            : 'border-[#D6B270]/45 text-[#F3E2BE] hover:border-[#F3E2BE]'
        }`}
      >
        {isMuted ? (
          <VolumeX className="w-4 h-4 stroke-[1.5]" />
        ) : (
          <Volume2 className="w-4 h-4 stroke-[1.5]" />
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleMute}
      aria-label={label}
      aria-pressed={!isMuted}
      title={label}
      className={`h-11 w-11 rounded-full border inline-flex items-center justify-center shadow-[0_14px_34px_rgba(0,0,0,0.55)] transition-colors duration-300 cursor-pointer shrink-0 ${
        isMuted
          ? 'bg-[#16120F]/94 text-[#BFB5A4] border-[#F7F2E8]/25 hover:text-[#F3E2BE] hover:border-[#D6B270]/50'
          : 'bg-[#16120F]/94 text-[#F3E2BE] border-[#D6B270]/45 hover:border-[#F3E2BE]'
      }`}
    >
      {isMuted ? (
        <VolumeX className="w-4 h-4 stroke-[1.5]" />
      ) : (
        <Volume2 className="w-4 h-4 stroke-[1.5]" />
      )}
    </button>
  );
}
