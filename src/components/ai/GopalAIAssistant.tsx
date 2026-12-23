import { useEffect, useRef, useState } from "react";
import { ArrowUp, Bot, Loader2, Maximize2, Minimize2, RotateCcw, X } from "lucide-react";
import { gsap } from "gsap";

import { prefersReducedMotion } from "@/lib/motion";
import { PERSONAL_INFO } from "@/data/profile";
import { usePortfolio } from "@/context/PortfolioContext";
import { useLeetCodeStats } from "@/hooks/useLeetCodeStats";
import { askGopalAiStream } from "@/lib/ai-client";
import type { ChatAction, ChatMessage } from "@/lib/ai-knowledge";
import { scrollToId } from "@/lib/scroll";
import { cn } from "@/lib/utils";
import { AIChatMessage } from "./AIChatMessage";

const INITIAL_SUGGESTIONS = [
  "What projects has Gopal built?",
  "Tell me about his DSA skills",
  "Download Resume",
];

const createWelcomeMessage = (): ChatMessage => ({
  role: "assistant",
  content: `Hello! I'm **Ask Gopal**, Gopal Maddheshiya's portfolio assistant.\n\nFeel free to ask me anything about his projects, skills, DSA problem solving, or background!`,
  suggestions: INITIAL_SUGGESTIONS,
});

export function GopalAIAssistant() {
  const { data } = usePortfolio();
  const info = data?.personalInfo || PERSONAL_INFO;
  const { total: leetCodeTotal } = useLeetCodeStats(info.leetcodeUsername);

  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [createWelcomeMessage()]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [showDiscoveryCue, setShowDiscoveryCue] = useState(false);
  const [isVisible, setIsVisible] = useState(true);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const modalRef = useRef<HTMLElement>(null);
  const launcherRef = useRef<HTMLDivElement>(null);
  const lastScrollYRef = useRef(0);
  const scrollStopTimerRef = useRef<NodeJS.Timeout | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Auto-dismissing discovery cue 2.5s after mount, hides after 8.5s
  useEffect(() => {
    const showTimer = setTimeout(() => setShowDiscoveryCue(true), 2500);
    const hideTimer = setTimeout(() => setShowDiscoveryCue(false), 8500);
    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  // Scroll-aware auto-hide with flip guard so BackToTop never gets spammed per scroll pixel
  const isVisibleRef = useRef(true);
  useEffect(() => {
    let rafId: number | null = null;

    const updateVisibility = (visible: boolean) => {
      if (isVisibleRef.current === visible) return;
      isVisibleRef.current = visible;
      setIsVisible(visible);
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("ai-assistant-visibility", { detail: { isVisible: visible } }),
        );
      }
    };

    const evaluateScroll = () => {
      rafId = null;
      if (typeof window === "undefined") return;
      const currentScrollY = window.__lenis
        ? window.__lenis.scroll
        : window.scrollY || document.documentElement.scrollTop;
      const prevScrollY = lastScrollYRef.current;
      const delta = currentScrollY - prevScrollY;

      if (scrollStopTimerRef.current) {
        clearTimeout(scrollStopTimerRef.current);
      }

      if (currentScrollY <= 80) {
        updateVisibility(true);
      } else if (delta > 8) {
        updateVisibility(false);
        setShowDiscoveryCue((prev) => (prev ? false : prev));
      } else if (delta < -8) {
        updateVisibility(true);
      }

      scrollStopTimerRef.current = setTimeout(() => {
        updateVisibility(true);
      }, 180);

      lastScrollYRef.current = currentScrollY;
    };

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(evaluateScroll);
    };

    const handleScrollEnd = () => {
      if (scrollStopTimerRef.current) {
        clearTimeout(scrollStopTimerRef.current);
      }
      updateVisibility(true);
    };

    let lenisAttached = false;
    let nativeAttached = false;
    const detachNative = () => {
      if (nativeAttached) {
        window.removeEventListener("scroll", handleScroll);
        nativeAttached = false;
      }
    };
    const attachLenis = () => {
      if (window.__lenis && !lenisAttached) {
        detachNative();
        window.__lenis.on("scroll", handleScroll);
        lenisAttached = true;
        return true;
      }
      return false;
    };

    if (!attachLenis()) {
      window.addEventListener("scroll", handleScroll, { passive: true });
      nativeAttached = true;
      window.addEventListener("lenis:ready", attachLenis, { once: true });
    }

    window.addEventListener("scrollend", handleScrollEnd, { passive: true });
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("lenis:ready", attachLenis);
      detachNative();
      window.removeEventListener("scrollend", handleScrollEnd);
      if (window.__lenis && lenisAttached) {
        window.__lenis.off("scroll", handleScroll);
      }
      if (scrollStopTimerRef.current) {
        clearTimeout(scrollStopTimerRef.current);
      }
    };
  }, []);

  // Typewriter Streaming Engine Refs
  const bufferRef = useRef<string>("");
  const isDoneRef = useRef<boolean>(false);
  const completionDataRef = useRef<{
    suggestions: string[];
    actions?: ChatAction[] | undefined;
  } | null>(null);
  const timerRef = useRef<number | null>(null);

  // Auto-scroll to bottom smoothly
  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isStreaming, loading, isOpen]);

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen]);

  // Page Load Entrance: Assistant button slides in from the right to its resting position
  useEffect(() => {
    const launcher = launcherRef.current;
    if (!launcher || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        launcher,
        { x: 180, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 1.0,
          ease: "power3.out",
          delay: 0.35,
          clearProps: "transform,opacity",
        },
      );
    }, launcherRef);

    return () => ctx.revert();
  }, []);

  const handleSendMessageRef = useRef<(text?: string) => Promise<void>>(async () => {});

  // Listen for open-gopal-ai-assistant trigger event from FAQ or CTA buttons
  useEffect(() => {
    const handleOpenEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ question?: string }>;
      setIsOpen(true);
      setIsVisible(true);
      if (customEvent.detail?.question) {
        setTimeout(() => {
          handleSendMessageRef.current?.(customEvent.detail.question);
        }, 300);
      }
    };
    window.addEventListener("open-gopal-ai-assistant", handleOpenEvent);
    return () => window.removeEventListener("open-gopal-ai-assistant", handleOpenEvent);
  }, []);

  const handleClose = () => {
    abortControllerRef.current?.abort();
    const modal = modalRef.current;
    if (modal && !prefersReducedMotion()) {
      gsap.to(modal, {
        opacity: 0,
        scale: 0.92,
        y: 14,
        duration: 0.2,
        ease: "power2.in",
        overwrite: "auto",
        onComplete: () => {
          setIsOpen(false);
        },
      });
    } else {
      setIsOpen(false);
    }
  };

  // Close open assistant window on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  // Animate Chat Window Open with GSAP (respects reduced motion + cleans up cleanly)
  useEffect(() => {
    const modal = modalRef.current;
    if (!isOpen || !modal || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        modal,
        { opacity: 0, scale: 0.9, y: 20, transformOrigin: "bottom right" },
        {
          opacity: 1,
          scale: 1,
          y: 0,
          duration: 0.34,
          ease: "back.out(1.2)",
          clearProps: "transform",
        },
      );
    }, modalRef);

    return () => ctx.revert();
  }, [isOpen]);

  // Isolate wheel scrolling to chat window, prevent background website scrolling
  useEffect(() => {
    if (!isOpen) return;

    const aside = modalRef.current;
    const messagesEl = scrollRef.current;
    if (!aside || !messagesEl) return;

    const onWheel = (e: WheelEvent) => {
      e.stopPropagation();

      const target = e.target as Node | null;
      const isInsideMessages = target && messagesEl.contains(target);

      if (isInsideMessages) {
        // Inside messages: allow native vertical scroll, but cancel window scroll chaining at top/bottom bounds
        const isAtTop = messagesEl.scrollTop <= 0 && e.deltaY < 0;
        const isAtBottom =
          messagesEl.scrollTop + messagesEl.clientHeight >= messagesEl.scrollHeight - 1 &&
          e.deltaY > 0;
        if (isAtTop || isAtBottom) {
          e.preventDefault();
        }
      } else {
        // Outside messages (e.g. header, borders, input area): forward scroll to messages list
        messagesEl.scrollTop += e.deltaY;
        e.preventDefault();
      }
    };

    aside.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      aside.removeEventListener("wheel", onWheel);
    };
  }, [isOpen]);

  // Cleanup active streams and typewriter timer on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  const startTypewriterLoop = () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const tick = () => {
      if (bufferRef.current.length > 0) {
        // Fast, fluid typewriter cadence — never keeps user waiting
        const len = bufferRef.current.length;
        const charsToTake = len > 120 ? 18 : len > 60 ? 10 : len > 20 ? 5 : 2;
        const piece = bufferRef.current.slice(0, charsToTake);
        bufferRef.current = bufferRef.current.slice(charsToTake);

        setMessages((prev) => {
          const next = [...prev];
          const last = next[next.length - 1];
          if (last && last.role === "assistant") {
            next[next.length - 1] = {
              ...last,
              content: last.content + piece,
            };
          }
          return next;
        });

        timerRef.current = window.setTimeout(tick, 14);
      } else if (isDoneRef.current) {
        // Buffer is empty and stream generation is complete
        if (completionDataRef.current) {
          const comp = completionDataRef.current;
          setMessages((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];
            if (last && last.role === "assistant") {
              next[next.length - 1] = {
                ...last,
                suggestions: comp.suggestions,
                actions: comp.actions,
              };
            }
            return next;
          });
        }
        setIsStreaming(false);
        setLoading(false);
        timerRef.current = null;
      } else {
        // Still waiting for more network chunks
        timerRef.current = window.setTimeout(tick, 20);
      }
    };

    timerRef.current = window.setTimeout(tick, 14);
  };

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || input).trim();
    if (!query || loading) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setInput("");
    const now = Date.now();
    const userMsg: ChatMessage = {
      role: "user",
      content: query,
      timestamp: now,
    };

    const initialAssistantMsg: ChatMessage = {
      role: "assistant",
      content: "",
      timestamp: now + 1,
    };

    const previousHistory = messages.filter((m) => m.content.length > 0).slice(-6);

    // Reset typewriter buffer & flags
    bufferRef.current = "";
    isDoneRef.current = false;
    completionDataRef.current = null;

    setMessages((prev) => [...prev, userMsg, initialAssistantMsg]);
    setLoading(true);
    setIsStreaming(true);

    startTypewriterLoop();

    try {
      await askGopalAiStream({
        message: query,
        history: previousHistory,
        portfolioData: data,
        leetCodeTotal,
        resumeUrl: info.resume,
        whatsappNumber: info.whatsapp,
        signal: controller.signal,
        onChunk: (chunk) => {
          bufferRef.current += chunk;
        },
        onComplete: ({ suggestions, actions }) => {
          completionDataRef.current = { suggestions, actions };
          isDoneRef.current = true;
        },
        onError: (err) => {
          console.error("AI assistant stream error:", err);
          bufferRef.current +=
            "\n\nYou can contact " + info.name + " directly at " + info.email + " or on WhatsApp.";
          completionDataRef.current = {
            suggestions: ["What projects has Gopal built?", "Tell me about his DSA skills"],
            actions: [
              {
                label: "💬 Message on WhatsApp",
                url: `https://wa.me/${info.whatsapp || PERSONAL_INFO.whatsapp}`,
                action: "whatsapp",
              },
              { label: "📄 Download Resume", url: info.resume, action: "resume" },
            ],
          };
          isDoneRef.current = true;
        },
      });
    } catch (err) {
      console.error("Failed to query AI assistant:", err);
      isDoneRef.current = true;
    }
  };
  handleSendMessageRef.current = handleSendMessage;

  const handleActionClick = (action: NonNullable<ChatMessage["actions"]>[number]) => {
    if (action.url) {
      window.open(action.url, "_blank", "noopener,noreferrer");
      return;
    }

    if (action.action === "projects" || action.action === "dsa" || action.action === "contact") {
      if (window.innerWidth < 640) {
        handleClose();
      }
      scrollToId(action.action);
    } else if (action.action === "resume") {
      window.open(info.resume || PERSONAL_INFO.resume, "_blank", "noopener,noreferrer");
    } else if (action.action === "whatsapp") {
      window.open(
        `https://wa.me/${info.whatsapp || PERSONAL_INFO.whatsapp}`,
        "_blank",
        "noopener,noreferrer",
      );
    }
  };

  const handleClearHistory = () => {
    abortControllerRef.current?.abort();
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    bufferRef.current = "";
    isDoneRef.current = false;
    completionDataRef.current = null;
    setIsStreaming(false);
    setLoading(false);
    setMessages([createWelcomeMessage()]);
  };

  return (
    <>
      {/* Floating Trigger Button in Bottom-Right */}
      {!isOpen && (
        <div
          ref={launcherRef}
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 pointer-events-auto"
        >
          {/* Scroll-aware animated wrapper: slides down immediately when scrolling down; when reappearing, delays slightly (150ms) so the BackToTop arrow has already lifted out of the way */}
          <div
            className={cn(
              "transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
              isVisible
                ? "translate-y-0 opacity-100 pointer-events-auto delay-100"
                : "translate-y-24 opacity-0 pointer-events-none delay-0",
            )}
          >
            {/* First-time visitor discovery tooltip bubble */}
            {showDiscoveryCue && isVisible && (
              <div className="absolute -top-10 right-0 sm:right-2 z-10 pointer-events-none select-none animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="relative flex items-center rounded-full bg-primary px-3 py-1 text-[11px] font-medium text-primary-foreground shadow-lift whitespace-nowrap">
                  <span>Ask me anything about Gopal!</span>
                  <div className="absolute -bottom-1 right-5 sm:right-7 size-2 rotate-45 bg-primary" />
                </div>
              </div>
            )}

            <div data-paused={!isVisible ? "true" : "false"} className="animate-float-slow">
              <button
                type="button"
                onClick={() => {
                  setShowDiscoveryCue(false);
                  setIsOpen(true);
                }}
                aria-label="Open Ask Gopal AI Portfolio Assistant"
                className="group relative flex items-center justify-center sm:justify-start gap-2.5 rounded-full border border-primary/35 hover:border-primary bg-card/97 lg:bg-card/95 p-2 sm:px-3.5 sm:py-2 text-foreground shadow-[0_8px_30px_rgba(0,0,0,0.45)] ring-1 ring-white/10 hover:ring-primary/40 lg:backdrop-blur-xl transition-[transform,border-color,box-shadow] duration-300 hover:shadow-[0_8px_30px_rgba(0,0,0,0.55),0_0_24px_rgba(249,115,22,0.18)] hover:scale-105 active:scale-95 cursor-pointer size-[44px] sm:size-auto"
              >
                {/* Bot Avatar */}
                <div className="flex size-7.5 sm:size-7 items-center justify-center rounded-full bg-primary font-mono text-xs font-bold text-primary-foreground shadow-sm shadow-primary/30 shrink-0">
                  <Bot className="size-4 shrink-0 transition-transform group-hover:rotate-12 duration-200" />
                </div>

                {/* Text Label: Hidden on mobile (circular FAB) to save space, compact pill on desktop */}
                <div className="hidden sm:flex flex-col text-left pr-1">
                  <span className="font-display text-xs font-bold text-foreground group-hover:text-primary transition-colors whitespace-nowrap">
                    Ask Gopal
                  </span>
                  <span className="text-[9px] text-muted-foreground font-mono leading-none">
                    AI Assistant
                  </span>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Expandable Chat Window */}
      {isOpen && (
        <aside
          ref={modalRef}
          data-lenis-prevent="true"
          aria-label="Ask Gopal Portfolio Assistant Chat Window"
          className={cn(
            "fixed z-50 flex flex-col border border-primary/30 bg-background/99 lg:bg-background/98 lg:backdrop-blur-2xl shadow-2xl ring-1 ring-white/10 transition-[width,height] duration-300 overscroll-contain touch-pan-y",
            // Mobile full screen drawer or fixed widget
            "inset-x-2 bottom-2 top-14 sm:inset-auto sm:right-6 sm:bottom-6 rounded-3xl overflow-hidden",
            isExpanded ? "sm:w-[44rem] sm:h-[44rem]" : "sm:w-[28rem] sm:h-[38rem]",
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border/70 bg-surface/92 lg:bg-surface/80 px-4 py-3 sm:px-5 sm:py-3.5 lg:backdrop-blur-md">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 sm:size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground font-mono text-xs font-bold shadow-xs">
                <Bot className="size-4.5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="font-display text-sm sm:text-base font-bold text-foreground leading-none">
                    Ask Gopal
                  </h2>
                  <span className="rounded bg-primary/10 px-1.5 py-0.2 font-mono text-[9px] font-medium text-primary uppercase">
                    Assistant
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-0.5">
                  {isStreaming ? (
                    <span className="flex items-center gap-1 text-primary">
                      <Loader2 className="size-2.5 animate-spin" aria-hidden="true" />
                      <span>Thinking & typing...</span>
                    </span>
                  ) : (
                    <span>Portfolio Representative</span>
                  )}
                </div>
              </div>
            </div>

            {/* Header control buttons */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleClearHistory}
                title="Clear Chat History"
                className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-all active:scale-95 cursor-pointer"
              >
                <RotateCcw className="size-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                title={isExpanded ? "Restore Size" : "Expand Size"}
                className="hidden sm:flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-all active:scale-95 cursor-pointer"
              >
                {isExpanded ? (
                  <Minimize2 className="size-3.5" />
                ) : (
                  <Maximize2 className="size-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={handleClose}
                title="Close Assistant"
                className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-all active:scale-95 cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          {/* Chat Messages Body */}
          <div
            ref={scrollRef}
            data-lenis-prevent="true"
            className="flex-1 overflow-y-auto overscroll-contain touch-pan-y p-4 sm:p-5 space-y-4 text-sm"
          >
            {messages
              .filter((msg) => msg.content.length > 0)
              .map((msg, index, visibleMessages) => {
                const isLastAssistant =
                  index === visibleMessages.length - 1 && msg.role === "assistant";
                return (
                  <AIChatMessage
                    key={`${msg.role}-${msg.timestamp ?? index}-${index}`}
                    message={msg}
                    isStreaming={isLastAssistant && isStreaming}
                    onActionClick={handleActionClick}
                    onSuggestionClick={(sug) => handleSendMessage(sug)}
                  />
                );
              })}

            {/* Initial Typing indicator before first character arrives */}
            {loading && !messages[messages.length - 1]?.content && (
              <div className="w-full rounded-2xl rounded-tl-xs border border-border/80 bg-card/95 px-4 py-3 text-xs sm:text-sm text-card-foreground backdrop-blur-md shadow-soft animate-in fade-in-50">
                <div className="flex items-center gap-1.5 text-[11px] font-mono font-medium text-primary mb-2 border-b border-border/50 pb-1.5">
                  <Bot className="size-3.5" />
                  <span>Ask Gopal</span>
                </div>
                <div className="flex items-center gap-1.5 py-1">
                  <span className="size-1.5 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]" />
                  <span className="size-1.5 rounded-full bg-primary animate-bounce [animation-delay:-0.15s]" />
                  <span className="size-1.5 rounded-full bg-primary animate-bounce" />
                </div>
              </div>
            )}
          </div>

          {/* Input Footer */}
          <div className="border-t border-border/80 bg-surface/92 lg:bg-surface/70 p-3 sm:p-3.5 lg:backdrop-blur-md">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="relative flex items-center gap-2"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about projects, skills, DSA, college..."
                disabled={loading}
                className="w-full rounded-xl border border-input bg-background/90 px-3.5 py-2.5 sm:py-3 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary/30 focus-visible:outline-none disabled:opacity-60 pr-12 shadow-xs transition-all"
              />

              {/* Modern Sleek Elevated Send Button */}
              <button
                type="submit"
                disabled={!input.trim() || loading}
                aria-label="Send message"
                className={cn(
                  "absolute right-1.5 flex size-8 sm:size-8.5 items-center justify-center rounded-lg transition-all duration-200 cursor-pointer",
                  input.trim() && !loading
                    ? "bg-primary text-primary-foreground shadow-sm shadow-primary/30 hover:opacity-90 active:scale-95"
                    : "bg-muted text-muted-foreground/40 cursor-not-allowed opacity-50",
                )}
              >
                {loading ? (
                  <Loader2 className="size-4 animate-spin text-foreground" />
                ) : (
                  <ArrowUp className="size-4 stroke-[2.5]" />
                )}
              </button>
            </form>

            <div className="mt-1.5 flex items-center justify-between text-[10px] text-muted-foreground/70 px-1 font-mono">
              <span>Ask Gopal Portfolio Assistant</span>
              <span className="hidden sm:inline">Press Enter ↵ to send</span>
            </div>
          </div>
        </aside>
      )}
    </>
  );
}
