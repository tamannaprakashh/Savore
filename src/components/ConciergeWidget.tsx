import { FormEvent, useEffect, useRef, useState } from 'react';
import { MessageSquare, RotateCcw, Send, X } from 'lucide-react';
import { PageRoute } from '../types';
import { MaisonMonogram } from './MaisonMonogram';

interface ConciergeMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  isError?: boolean;
  isStreaming?: boolean;
}

const QUICK_PROMPTS = [
  'Recommend a signature main',
  "What's vegetarian & nut-free?",
  'Tell me about the tasting menu',
  'Which dining view is most romantic?',
];

const WELCOME_MESSAGE: ConciergeMessage = {
  id: 'welcome',
  role: 'model',
  text: "Welcome to Savoré. I am your private maître d'—here to help you savor every moment, space, and course. How may I assist with tonight's seasonal menu, our culinary masters, our six dining spaces, or reserving your table?",
};

interface ConciergeWidgetProps {
  onNavigate: (route: PageRoute) => void;
  onOpenChange?: (open: boolean) => void;
}

const STREAM_TIMEOUT_MS = 7000;

export function ConciergeWidget({ onNavigate, onOpenChange }: ConciergeWidgetProps) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ConciergeMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const lastSendRef = useRef<number>(0);

  const updateOpen = (next: boolean) => {
    setOpen(next);
    onOpenChange?.(next);
  };

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, open]);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 140);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') updateOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    const now = Date.now();
    if (!trimmed || loading || now - lastSendRef.current < 1200) return;
    lastSendRef.current = now;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const timeoutId = window.setTimeout(() => {
      controller.abort();
    }, STREAM_TIMEOUT_MS);

    const userMsg: ConciergeMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    const botId = `mm-${Date.now() + 1}`;

    // Cap outgoing history strictly to last 4 messages for ultra-fast responses
    const historyPayload = [...messages.filter((m) => !m.isError && m.id !== 'welcome'), userMsg]
      .slice(-4)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [
      ...prev,
      userMsg,
      { id: botId, role: 'model', text: '', isStreaming: true },
    ]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('/api/concierge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: historyPayload }),
        signal: controller.signal,
      });

      const contentType = response.headers.get('content-type') || '';

      if (!response.ok || !contentType.includes('text/event-stream')) {
        const errData = (await response.json().catch(() => ({}))) as { error?: string };
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botId
              ? {
                  ...m,
                  isStreaming: false,
                  isError: false,
                  text:
                    errData.error ||
                    'Our live digital concierge is unavailable on this preview link. Please explore our Menu, Seven-Course Tasting, and Gallery, reserve directly online, or reach our Maître d’ at +1 (415) 555-0192 or concierge@savore.dining.',
                }
              : m
          )
        );
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Streaming reader unavailable');
      }

      const decoder = new TextDecoder();
      let buffer = '';
      let receivedAny = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const raw of events) {
          const line = raw.trim();
          if (!line.startsWith('data:')) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;

          const payload = JSON.parse(jsonStr) as {
            delta?: string;
            error?: string;
            done?: boolean;
          };

          if (payload.delta) {
            receivedAny = true;
            window.clearTimeout(timeoutId);
            setMessages((prev) =>
              prev.map((m) =>
                m.id === botId ? { ...m, text: m.text + payload.delta } : m
              )
            );
          }

          if (payload.error) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === botId
                  ? {
                      ...m,
                      isStreaming: false,
                      isError: !receivedAny,
                      text: receivedAny ? m.text : payload.error || 'Error receiving reply.',
                    }
                  : m
              )
            );
          }
        }
      }

      setMessages((prev) =>
        prev.map((m) => (m.id === botId ? { ...m, isStreaming: false } : m))
      );
    } catch (err: unknown) {
      const isAbort = err instanceof Error && err.name === 'AbortError';
      setMessages((prev) =>
        prev.map((m) =>
          m.id === botId
            ? {
                ...m,
                isStreaming: false,
                isError: true,
                text: isAbort
                  ? 'Connection timed out. Please tap to try again.'
                  : 'Network interruption while reaching our concierge. Please try again.',
              }
            : m
        )
      );
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleReset = () => {
    abortRef.current?.abort();
    setLoading(false);
    setMessages([WELCOME_MESSAGE]);
    setInput('');
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 flex flex-col items-end gap-3">
      {open && (
        <section
          aria-label="Savoré Private Concierge"
          className="modal-enter w-[calc(100vw-2.5rem)] max-w-[398px] h-[550px] max-h-[78vh] glass-surface rounded-[1px] flex flex-col overflow-hidden"
        >
          {/* Private Digital Concierge Card Header */}
          <div className="px-6 py-4 bg-[#0B0908]/92 border-b border-[#D6B270]/22 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <MaisonMonogram size="sm" />
              <div className="min-w-0">
                <h2 className="font-display text-base tracking-[0.22em] text-[#F7F2E8] leading-tight truncate">
                  SAVORÉ
                </h2>
                <p className="font-script text-[19px] leading-[1.15] text-[#D6B270] truncate">
                  Private Maître d’
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleReset}
                title="Start new conversation"
                aria-label="Start new conversation"
                className="w-8 h-8 flex items-center justify-center text-[#BFB5A4] hover:text-[#F3E2BE] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 stroke-[1.35]" />
              </button>
              <button
                type="button"
                onClick={() => updateOpen(false)}
                aria-label="Close concierge card"
                className="w-8 h-8 flex items-center justify-center text-[#BFB5A4] hover:text-[#F7F2E8] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4 stroke-[1.35]" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[86%] px-4 py-3 font-body text-[13.5px] leading-[1.65] whitespace-pre-wrap ${
                      isUser
                        ? 'bg-gradient-to-br from-[#D6B270] to-[#B8924C] text-[#0B0908]'
                        : msg.isError
                          ? 'bg-[#2B1517]/80 border border-rose-500/35 text-rose-200'
                          : 'bg-[#0B0908]/80 border border-[#D6B270]/22 text-[#F7F2E8]'
                    }`}
                  >
                    {msg.text ? (
                      <>
                        {msg.text}
                        {msg.isStreaming && <span className="typing-caret" aria-hidden="true" />}
                      </>
                    ) : (
                      <span className="font-heading italic text-[15px] text-[#F3E2BE]">
                        Composing a note…
                      </span>
                    )}
                  </div>
                </div>
              );
            })}

            {messages.length <= 2 && !loading && (
              <div className="pt-2 space-y-2.5">
                <p className="font-label text-[9px] text-[#BFB5A4]">At Your Service</p>
                <div className="flex flex-wrap gap-2">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className="font-body text-left px-3 py-1.5 text-[12px] text-[#F7F2E8]/90 bg-[#16120F]/85 border border-[#D6B270]/22 hover:border-[#F3E2BE] hover:text-[#F3E2BE] transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Direct Reservation Link */}
          <div className="px-5 py-2.5 bg-[#0B0908]/84 border-t border-[#D6B270]/16 flex items-center justify-between">
            <span className="font-heading italic text-[14.5px] text-[#BFB5A4]">By Reservation</span>
            <button
              type="button"
              onClick={() => {
                updateOpen(false);
                onNavigate('reserve');
              }}
              className="font-label text-[9px] text-[#D6B270] hover:text-[#F3E2BE] cursor-pointer"
            >
              Reserve →
            </button>
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="p-3.5 bg-[#0B0908]/95 border-t border-[#D6B270]/22 flex items-center gap-2.5"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about dishes, pairings, or hours…"
              disabled={loading}
              className="flex-1 bg-[#16120F] border border-[#D6B270]/22 px-3.5 py-2.5 font-body text-[13.5px] text-[#F7F2E8] placeholder:text-[#BFB5A4]/55 focus:outline-none focus:border-[#D6B270] disabled:opacity-60 transition-colors"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message to concierge"
              className="w-10 h-10 gold-glow-btn flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Send className="w-3.5 h-3.5 stroke-[1.4]" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Toggle Card Button */}
      <button
        type="button"
        onClick={() => updateOpen(!open)}
        aria-label={open ? 'Close Savoré concierge' : 'Open Savoré concierge'}
        className="h-11 px-4 glass-surface text-[#F3E2BE] hover:border-[#F3E2BE] hover:bg-[#1E1814]/90 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] inline-flex items-center gap-2 cursor-pointer"
      >
        {open ? (
          <X className="w-4 h-4 stroke-[1.4] text-[#D6B270]" />
        ) : (
          <MessageSquare className="w-4 h-4 stroke-[1.35] text-[#D6B270]" />
        )}
        <span className="font-label text-[10px] hidden sm:inline">Concierge</span>
      </button>
    </div>
  );
}
