import { useEffect, useRef, useState } from 'react';
import { Loader2, MessageSquareText, RotateCcw, Send, X } from 'lucide-react';
import type { ChatMessage, PortfolioProject, ProfileData } from '../types/portfolio';
import { buildPortfolioContextPrompt } from '../utils/portfolioLogic';

interface AIAssistantDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: ProfileData;
  projects: PortfolioProject[];
}

const STARTER_QUESTIONS = [
  'What is Krishna currently building & learning?',
  'What are her AI automation career goals?',
  'Show me her best development projects.',
  'How does her marketing background help in AI?',
];

export default function AIAssistantDrawer({
  open,
  onOpenChange,
  profile,
  projects,
}: AIAssistantDrawerProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Hi! I'm ${profile.name}'s portfolio assistant. Ask me about her path toward becoming an AI Automation Specialist & AI Software Engineer, her builds (ClinicQueue, LifeGrid, PortfolioAI, NextAura), what she's learning (n8n, Make, Zapier, Python, Gemini API), or her previous digital marketing experience.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lastFailedQuestion, setLastFailedQuestion] = useState('');
  const [hideNearContactSubmit, setHideNearContactSubmit] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    let intersectionObserver: IntersectionObserver | null = null;
    let observedTarget: HTMLElement | null = null;

    const attach = () => {
      const target = document.getElementById('contact-submit-zone');
      if (target === observedTarget) return;
      intersectionObserver?.disconnect();
      observedTarget = target;
      if (!target) {
        setHideNearContactSubmit(false);
        return;
      }
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          setHideNearContactSubmit(Boolean(entry?.isIntersecting));
        },
        { threshold: 0.05 },
      );
      intersectionObserver.observe(target);
    };

    attach();
    const mutationObserver =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => attach())
        : null;
    mutationObserver?.observe(document.body, { childList: true, subtree: true });

    return () => {
      intersectionObserver?.disconnect();
      mutationObserver?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
    }
    return () => {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
    };
  }, [open]);

  async function askQuestion(questionText: string, options?: { isRetry?: boolean }) {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    const isRetry = Boolean(options?.isRetry);
    const updatedHistory = isRetry
      ? messages
      : [
          ...messages,
          {
            id: `u-${Date.now()}`,
            role: 'user' as const,
            content: trimmed,
          },
        ];
    if (!isRetry) {
      setMessages(updatedHistory);
      setInput('');
    }
    setLoading(true);
    setError('');
    setLastFailedQuestion('');

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 25_000);

    try {
      const contextPrompt = buildPortfolioContextPrompt(profile, projects);
      const response = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          question: trimmed,
          history: updatedHistory,
          contextPrompt,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { reply?: string; error?: string };
      if (!response.ok) {
        throw new Error(data.error || `Assistant returned HTTP ${response.status}. Please retry.`);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: data.reply || 'I could not generate a response right now.',
        },
      ]);
    } catch (err) {
      if (controller.signal.aborted && !timedOut) {
        return;
      }
      setLastFailedQuestion(trimmed);
      if (timedOut) {
        setError('The assistant took longer than 25 seconds to reply. Please retry.');
      } else if (err instanceof TypeError) {
        setError('Network error while reaching the portfolio assistant. Check your connection and retry.');
      } else {
        setError(
          err instanceof Error ? err.message : 'Unable to reach the assistant right now.',
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setLoading(false);
    }
  }

  return (
    <>
      {/* Floating launcher button — tucks out of view when Contact submit zone is visible */}
      {!open && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          aria-label="Open AI Portfolio Assistant"
          aria-hidden={hideNearContactSubmit}
          tabIndex={hideNearContactSubmit ? -1 : 0}
          className={`fixed right-4 bottom-4 z-40 inline-flex items-center gap-2 rounded-xl border border-[#29212b] bg-[#fff19e] px-3.5 py-2.5 text-xs font-semibold text-[#29212b] shadow-[3px_4px_0_#29212b] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#f6b7cb] sm:right-5 sm:bottom-5 sm:px-4 sm:py-3 sm:text-sm ${
            hideNearContactSubmit ? 'pointer-events-none translate-y-4 opacity-0' : 'opacity-100'
          }`}
        >
          <MessageSquareText className="h-4 w-4 text-[#7e2853]" aria-hidden="true" />
          <span className="hidden sm:inline">Ask Portfolio AI</span>
          <span className="sm:hidden">Ask AI</span>
        </button>
      )}

      {/* Slide-over drawer */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="AI Portfolio Assistant"
          className="fixed inset-0 z-50 flex justify-end bg-[#29212b]/50 backdrop-blur-xs"
          onClick={() => onOpenChange(false)}
        >
          <div
            className="paper-dots-bg flex h-full w-full max-w-md flex-col border-l border-[#29212b] bg-[#fffaf0] shadow-[-8px_0_0_#29212b]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#29212b] bg-white px-5 py-4">
              <div>
                <h2 className="font-editorial text-lg font-semibold text-[#29212b]">
                  Portfolio Assistant
                </h2>
                <p className="text-xs text-[#524656]">
                  Grounded in {profile.name}&apos;s actual resume &amp; boards
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label="Close AI Portfolio Assistant"
                className="paper-btn-secondary inline-flex h-9 w-9 items-center justify-center"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Starter prompts */}
            <div className="border-b border-[#29212b]/20 bg-[#ded5ff]/45 px-5 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7e2853]">
                Suggested Questions
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {STARTER_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={loading}
                    onClick={() => void askQuestion(q)}
                    className="rounded-lg border border-[#29212b] bg-white px-2.5 py-1 text-left text-xs font-medium text-[#29212b] shadow-[2px_2px_0_#29212b] transition-colors hover:bg-[#fff19e]"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Chat log */}
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl border border-[#29212b] px-4 py-3 text-sm leading-relaxed shadow-[2px_3px_0_#29212b] ${
                      msg.role === 'user'
                        ? 'bg-[#7e2853] text-[#fffaf0]'
                        : 'bg-white text-[#29212b]'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="paper-card-soft inline-flex items-center gap-2 bg-white px-4 py-3 text-sm text-[#524656]">
                    <Loader2 className="h-4 w-4 animate-spin text-[#7e2853]" aria-hidden="true" />
                    <span>Checking Krishna&apos;s profile...</span>
                  </div>
                </div>
              )}
              {error && (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#29212b] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]"
                >
                  <span className="flex-1">{error}</span>
                  {lastFailedQuestion && (
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => void askQuestion(lastFailedQuestion, { isRetry: true })}
                      className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#991B1B] bg-white px-2.5 py-1 text-[11px] font-bold text-[#991B1B] hover:bg-[#FEE2E2] disabled:opacity-50"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      Retry
                    </button>
                  )}
                </div>
              )}
              <div ref={endRef} />
            </div>

            {/* Input bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void askQuestion(input);
              }}
              className="border-t border-[#29212b] bg-white p-4"
            >
              <div className="flex items-center gap-2">
                <label htmlFor="assistant-input" className="sr-only">
                  Ask a question about Krishna Ladva
                </label>
                <input
                  id="assistant-input"
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about AI automation, n8n/Make, PortfolioAI, Python..."
                  className="w-full rounded-lg border border-[#29212b]/40 bg-[#fffaf0] px-3.5 py-2.5 text-sm text-[#29212b] focus:border-[#7e2853] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Send question"
                  className="paper-btn-primary inline-flex h-10 w-10 shrink-0 items-center justify-center disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
