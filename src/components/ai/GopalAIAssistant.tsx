import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp, Bot, Loader2, Maximize2, Minimize2, RotateCcw, Square, X } from "lucide-react";
import { gsap } from "gsap";

import { prefersReducedMotion } from "@/lib/motion";
import { DEFAULT_AI_CONFIG, PERSONAL_INFO, type AiConfig } from "@/data/profile";
import { usePortfolio } from "@/context/PortfolioContext";
import { useLeetCodeStats } from "@/hooks/useLeetCodeStats";
import { askGopalAiStream } from "@/lib/ai-client";
import type { ChatAction, ChatMessage } from "@/lib/ai-knowledge";
import { pauseSmoothScroll, resumeSmoothScroll, scrollToId } from "@/lib/scroll";
import { cn } from "@/lib/utils";
import { AIChatMessage } from "./AIChatMessage";

const CHAT_STORAGE_KEY = "ask_gopal_chat_session_v1";
const MAX_STORED_MESSAGES = 40;

let msgSeq = 0;
function createMessageId(prefix: string): string {
  msgSeq += 1;
  return `${prefix}-${Date.now()}-${msgSeq}`;
}

function createWelcomeMessage(config: AiConfig): ChatMessage {
  return {
    id: createMessageId("welcome"),
    role: "assistant",
    content: config.welcomeMessage || DEFAULT_AI_CONFIG.welcomeMessage,
    suggestions:
      config.starterQuestions?.length > 0
        ? config.starterQuestions
        : DEFAULT_AI_CONFIG.starterQuestions,
  };
}

function isValidStoredMessage(item: unknown): item is ChatMessage {
  if (!item || typeof item !== "object") return false;
  const m = item as Record<string, unknown>;
  return (
    (m["role"] === "user" || m["role"] === "assistant") &&
    typeof m["content"] === "string" &&
    m["content"].length > 0
  );
}

export function GopalAIAssistant() {
  const { data } = usePortfolio();
  const info = data?.personalInfo || PERSONAL_INFO;
  const aiConfig: AiConfig = useMemo(
    () => ({
      enabled: data?.aiConfig?.enabled ?? DEFAULT_AI_CONFIG.enabled,
      welcomeMessage: data?.aiConfig?.welcomeMessage?.trim()
        ? data.aiConfig.welcomeMessage
        : DEFAULT_AI_CONFIG.welcomeMessage,
      starterQuestions:
        Array.isArray(data?.aiConfig?.starterQuestions) && data.aiConfig.starterQuestions.length > 0
          ? data.aiConfig.starterQuestions
          : DEFAULT_AI_CONFIG.starterQuestions,
    }),
    [data?.aiConfig],
  );
  const { total: leetCodeTotal } = useLeetCodeStats(info.leetcodeUsername);

  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createWelcomeMessage(DEFAULT_AI_CONFIG),
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [showDiscoveryCue, setShowDiscoveryCue] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [mobileViewportStyle, setMobileViewportStyle] = useState<{
    top: number;
    height: number;
  } | null>(null);

  const hydratedRef = useRef(false);
  const messagesRef = useRef<ChatMessage[]>(messages);
  messagesRef.current = messages;

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const modalRef = useRef<HTMLElement>(null);
  const launcherRef = useRef<HTMLDivElement>(null);
  const launcherBtnRef = useRef<HTMLButtonElement>(null);
  const lastScrollYRef = useRef(0);
  const scrollStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingQuestionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const isNearBottomRef = useRef(true);
  const wasOpenRef = useRef(false);

  // Typewriter Streaming Engine Refs
  const bufferRef = useRef<string>("");
  const isDoneRef = useRef<boolean>(false);
  const completionDataRef = useRef<{
    suggestions: string[];
    actions?: ChatAction[] | undefined;
  } | null>(null);
  const timerRef = useRef<number | null>(null);

  const dispatchVisibility = useCallback((visible: boolean) => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("ai-assistant-visibility", { detail: { isVisible: visible } }),
      );
    }
  }, []);

  const stopActiveStream = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    // Flush any already-buffered text cleanly before stopping so partial answer stays readable
    const remaining = bufferRef.current;
    bufferRef.current = "";
    completionDataRef.current = null;
    isDoneRef.current = true;
    if (remaining) {
      setMessages((prev) => {
        const next = [...prev];
        const last = next[next.length - 1];
        if (last && last.role === "assistant") {
          next[next.length - 1] = { ...last, content: last.content + remaining };
        }
        return next;
      });
    }
    setIsStreaming(false);
    setLoading(false);
  }, []);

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
      dispatchVisibility(visible);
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
  }, [dispatchVisibility]);

  // Track whether user is near bottom so streaming never fights manual scroll-up
  useEffect(() => {
    const el = scrollRef.current;
    if (!isOpen || !el) return;

    const handleMessagesScroll = () => {
      const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
      isNearBottomRef.current = distanceFromBottom < 96;
    };

    handleMessagesScroll();
    el.addEventListener("scroll", handleMessagesScroll, { passive: true });
    return () => el.removeEventListener("scroll", handleMessagesScroll);
  }, [isOpen]);

  // Auto-scroll only when near bottom; instant during streaming to prevent smooth-scroll jitter
  useEffect(() => {
    if (!isOpen || !scrollRef.current || !isNearBottomRef.current) return;
    scrollRef.current.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: isStreaming ? "auto" : "smooth",
    });
  }, [messages, isStreaming, loading, isOpen]);

  // Mobile body scroll lock + soft-keyboard visualViewport tracking
  useEffect(() => {
    if (!isOpen || typeof window === "undefined") {
      setMobileViewportStyle(null);
      return;
    }

    const mq = window.matchMedia("(max-width: 639px)");
    const isMobile = mq.matches;
    let prevOverflow = "";

    if (isMobile) {
      pauseSmoothScroll();
      prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }

    const syncViewport = () => {
      if (!mq.matches || !window.visualViewport) {
        setMobileViewportStyle(null);
        return;
      }
      const vv = window.visualViewport;
      const topGap = 12;
      const bottomGap = 8;
      const top = Math.max(topGap, Math.round(vv.offsetTop) + topGap);
      const height = Math.max(240, Math.round(vv.height) - topGap - bottomGap);
      setMobileViewportStyle({ top, height });
    };

    syncViewport();
    const vv = window.visualViewport;
    vv?.addEventListener("resize", syncViewport);
    vv?.addEventListener("scroll", syncViewport);
    window.addEventListener("resize", syncViewport);

    return () => {
      vv?.removeEventListener("resize", syncViewport);
      vv?.removeEventListener("scroll", syncViewport);
      window.removeEventListener("resize", syncViewport);
      if (isMobile) {
        document.body.style.overflow = prevOverflow;
        resumeSmoothScroll();
      }
    };
  }, [isOpen]);

  // Focus input when chat opens; restore focus to launcher when chat closes
  useEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true;
      const t = setTimeout(() => inputRef.current?.focus(), 150);
      return () => clearTimeout(t);
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      const t = setTimeout(() => launcherBtnRef.current?.focus(), 50);
      return () => clearTimeout(t);
    }
    return undefined;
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

  // Hydrate persisted conversation from sessionStorage post-mount (zero SSR hydration mismatch)
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(CHAT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          const valid = parsed.filter(isValidStoredMessage).slice(-MAX_STORED_MESSAGES);
          if (valid.length > 0) {
            setMessages(valid);
            hydratedRef.current = true;
            return;
          }
        }
      }
    } catch {
      // Ignore storage errors (private browsing, corrupted data)
    }
    hydratedRef.current = true;
  }, []);

  // Keep fresh welcome bubble synced with Admin AI config when user hasn't started chatting
  useEffect(() => {
    if (!hydratedRef.current) return;
    setMessages((prev) => {
      if (prev.length !== 1 || !prev[0]?.id?.startsWith("welcome-")) return prev;
      const cur = prev[0];
      const sameContent = cur.content === aiConfig.welcomeMessage;
      const sameStarters =
        JSON.stringify(cur.suggestions || []) === JSON.stringify(aiConfig.starterQuestions);
      if (sameContent && sameStarters) return prev;
      return [createWelcomeMessage(aiConfig)];
    });
  }, [aiConfig]);

  // Persist completed conversation history to sessionStorage
  useEffect(() => {
    if (!hydratedRef.current || isStreaming) return;
    try {
      const toSave = messages.filter((m) => m.content.length > 0).slice(-MAX_STORED_MESSAGES);
      if (toSave.length <= 1 && toSave[0]?.id?.startsWith("welcome-")) {
        window.sessionStorage.removeItem(CHAT_STORAGE_KEY);
      } else {
        window.sessionStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(toSave));
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [messages, isStreaming]);

  // Ensure BackToTop resets cleanly if Admin disables the assistant
  useEffect(() => {
    if (!aiConfig.enabled) {
      stopActiveStream();
      setIsOpen(false);
      isVisibleRef.current = true;
      setIsVisible(true);
      dispatchVisibility(true);
    }
  }, [aiConfig.enabled, dispatchVisibility, stopActiveStream]);

  // Listen for open-gopal-ai-assistant trigger event from FAQ or CTA buttons
  useEffect(() => {
    const handleOpenEvent = (e: Event) => {
      if (!aiConfig.enabled) return;
      const customEvent = e as CustomEvent<{ question?: string }>;
      setIsOpen(true);
      isVisibleRef.current = true;
      setIsVisible(true);
      dispatchVisibility(true);
      if (pendingQuestionTimerRef.current) {
        clearTimeout(pendingQuestionTimerRef.current);
      }
      if (customEvent.detail?.question) {
        const question = customEvent.detail.question;
        pendingQuestionTimerRef.current = setTimeout(() => {
          pendingQuestionTimerRef.current = null;
          void handleSendMessageRef.current?.(question);
        }, 300);
      }
    };
    window.addEventListener("open-gopal-ai-assistant", handleOpenEvent);
    return () => {
      window.removeEventListener("open-gopal-ai-assistant", handleOpenEvent);
      if (pendingQuestionTimerRef.current) {
        clearTimeout(pendingQuestionTimerRef.current);
        pendingQuestionTimerRef.current = null;
      }
    };
  }, [aiConfig.enabled, dispatchVisibility]);

  const handleClose = useCallback(() => {
    stopActiveStream();
    if (pendingQuestionTimerRef.current) {
      clearTimeout(pendingQuestionTimerRef.current);
      pendingQuestionTimerRef.current = null;
    }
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
  }, [stopActiveStream]);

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
  }, [isOpen, handleClose]);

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
        const isAtTop = messagesEl.scrollTop <= 0 && e.deltaY < 0;
        const isAtBottom =
          messagesEl.scrollTop + messagesEl.clientHeight >= messagesEl.scrollHeight - 1 &&
          e.deltaY > 0;
        if (isAtTop || isAtBottom) {
          e.preventDefault();
        }
      } else {
        messagesEl.scrollTop += e.deltaY;
        e.preventDefault();
      }
    };

    aside.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      aside.removeEventListener("wheel", onWheel);
    };
  }, [isOpen]);

  // Cleanup active streams and timers on unmount
  useEffect(() => {
    return () => {
      stopActiveStream();
      if (pendingQuestionTimerRef.current) {
        clearTimeout(pendingQuestionTimerRef.current);
        pendingQuestionTimerRef.current = null;
      }
    };
  }, [stopActiveStream]);

  const startTypewriterLoop = () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const tick = () => {
      if (bufferRef.current.length > 0) {
        // Smooth ~30fps typewriter cadence — fluid visuals with half the re-render churn
        const len = bufferRef.current.length;
        const charsToTake = len > 140 ? 28 : len > 70 ? 16 : len > 25 ? 8 : 3;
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

        timerRef.current = window.setTimeout(tick, 32);
      } else if (isDoneRef.current) {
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
          completionDataRef.current = null;
        }
        setIsStreaming(false);
        setLoading(false);
        timerRef.current = null;
      } else {
        timerRef.current = window.setTimeout(tick, 40);
      }
    };

    timerRef.current = window.setTimeout(tick, 24);
  };

  const streamAssistantReply = async ({
    query,
    previousHistory,
    baseMessages,
  }: {
    query: string;
    previousHistory: ChatMessage[];
    baseMessages: ChatMessage[];
  }) => {
    stopActiveStream();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    isNearBottomRef.current = true;
    const initialAssistantMsg: ChatMessage = {
      id: createMessageId("assistant"),
      role: "assistant",
      content: "",
      timestamp: Date.now() + 1,
    };

    bufferRef.current = "";
    isDoneRef.current = false;
    completionDataRef.current = null;

    setMessages([...baseMessages, initialAssistantMsg]);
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
          bufferRef.current += `\n\nYou can contact ${info.name} directly at ${info.email} or on WhatsApp.`;
          completionDataRef.current = {
            suggestions: ["What projects has Gopal built?", "Tell me about his DSA skills"],
            actions: [
              {
                label: "Message on WhatsApp",
                url: `https://wa.me/${info.whatsapp || PERSONAL_INFO.whatsapp}`,
                action: "whatsapp",
              },
              { label: "Download Resume", url: info.resume, action: "resume" },
            ],
          };
          isDoneRef.current = true;
        },
      });
    } catch (err) {
      if (controller.signal.aborted) return;
      console.error("Failed to query AI assistant:", err);
      bufferRef.current += `Sorry, something went wrong. You can reach ${info.name} at ${info.email}.`;
      completionDataRef.current = {
        suggestions: ["What projects has Gopal built?", "Download Resume"],
        actions: [{ label: "Download Resume", url: info.resume, action: "resume" }],
      };
      isDoneRef.current = true;
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || input).trim();
    if (!query || loading) return;

    // Fast local shortcut for Resume button chips — opens PDF without spending LLM quota
    if (/^(download|open|view)(\s+gopal'?s)?\s+(resume|cv)$/i.test(query)) {
      const resumeUrl = info.resume || PERSONAL_INFO.resume;
      window.open(resumeUrl, "_blank", "noopener,noreferrer");
      setInput("");
      isNearBottomRef.current = true;
      const now = Date.now();
      setMessages((prev) => [
        ...prev,
        { id: createMessageId("user"), role: "user", content: query, timestamp: now },
        {
          id: createMessageId("assistant"),
          role: "assistant",
          content: `Opening **${info.name}'s Resume (PDF)** in a new tab. You can also download it again below anytime.`,
          timestamp: now + 1,
          suggestions: ["What projects has Gopal built?", "Tell me about his DSA skills"],
          actions: [
            { label: "Download Resume", url: resumeUrl, action: "resume" },
            { label: "View Projects", action: "projects" },
          ],
        },
      ]);
      return;
    }

    setInput("");
    const userMsg: ChatMessage = {
      id: createMessageId("user"),
      role: "user",
      content: query,
      timestamp: Date.now(),
    };
    const previousHistory = messagesRef.current
      .filter((m) => m.content.length > 0 && !m.id?.startsWith("welcome-"))
      .slice(-6);

    await streamAssistantReply({
      query,
      previousHistory,
      baseMessages: [...messagesRef.current, userMsg],
    });
  };
  handleSendMessageRef.current = handleSendMessage;

  const handleRetryMessage = useCallback(
    (targetMsg: ChatMessage) => {
      if (loading || isStreaming) return;
      const current = messagesRef.current;
      const idx = current.findIndex((m) =>
        targetMsg.id ? m.id === targetMsg.id : m === targetMsg,
      );
      if (idx <= 0) return;

      let userIdx = -1;
      for (let i = idx - 1; i >= 0; i -= 1) {
        if (current[i]?.role === "user") {
          userIdx = i;
          break;
        }
      }
      if (userIdx === -1) return;
      const prompt = current[userIdx]?.content?.trim();
      if (!prompt) return;

      const baseMessages = current.slice(0, userIdx + 1);
      const previousHistory = current
        .slice(0, userIdx)
        .filter((m) => m.content.length > 0 && !m.id?.startsWith("welcome-"))
        .slice(-6);

      void streamAssistantReply({ query: prompt, previousHistory, baseMessages });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [loading, isStreaming, data, leetCodeTotal, info.name, info.email, info.resume, info.whatsapp],
  );

  const handleActionClick = useCallback(
    (action: NonNullable<ChatMessage["actions"]>[number]) => {
      if (action.url) {
        window.open(action.url, "_blank", "noopener,noreferrer");
        return;
      }

      if (action.action === "case-study" && action.projectTitle) {
        if (window.innerWidth < 640) {
          handleClose();
        }
        window.dispatchEvent(
          new CustomEvent("open-project-case-study", { detail: { title: action.projectTitle } }),
        );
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
      } else if (action.action === "leetcode") {
        window.open(info.leetcode || PERSONAL_INFO.leetcode, "_blank", "noopener,noreferrer");
      }
    },
    [handleClose, info.leetcode, info.resume, info.whatsapp],
  );

  const handleSuggestionClick = useCallback((sug: string) => {
    void handleSendMessageRef.current(sug);
  }, []);

  const handleClearHistory = () => {
    stopActiveStream();
    isNearBottomRef.current = true;
    try {
      window.sessionStorage.removeItem(CHAT_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setMessages([createWelcomeMessage(aiConfig)]);
  };

  if (!aiConfig.enabled) {
    return null;
  }

  return (
    <>
      {/* Floating Trigger Button in Bottom-Right */}
      {!isOpen && (
        <div
          ref={launcherRef}
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 pointer-events-auto"
        >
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
                ref={launcherBtnRef}
                type="button"
                onClick={() => {
                  setShowDiscoveryCue(false);
                  setIsOpen(true);
                }}
                aria-label="Open Ask Gopal AI Portfolio Assistant"
                className="group relative flex items-center justify-center sm:justify-start gap-2.5 rounded-full border border-primary/35 hover:border-primary bg-card/97 lg:bg-card/95 p-2 sm:px-3.5 sm:py-2 text-foreground shadow-[0_8px_30px_rgba(0,0,0,0.45)] ring-1 ring-white/10 hover:ring-primary/40 lg:backdrop-blur-xl transition-[transform,border-color,box-shadow] duration-300 hover:shadow-[0_8px_30px_rgba(0,0,0,0.55),0_0_22px_color-mix(in_oklch,var(--color-primary)_24%,transparent)] hover:scale-105 active:scale-95 cursor-pointer size-[44px] sm:size-auto"
              >
                <div className="flex size-7.5 sm:size-7 items-center justify-center rounded-full bg-primary font-mono text-xs font-bold text-primary-foreground shadow-sm shadow-primary/30 shrink-0">
                  <Bot className="size-4 shrink-0 transition-transform group-hover:rotate-12 duration-200" />
                </div>

                <div className="hidden sm:flex flex-col text-left pr-1">
                  <span className="font-display text-xs font-bold text-foreground group-hover:text-primary transition-colors whitespace-nowrap">
                    Ask Gopal
                  </span>
                  <span className="text-[10px] text-muted-foreground font-mono leading-none">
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
          role="dialog"
          aria-modal={mobileViewportStyle ? true : undefined}
          aria-labelledby="ask-gopal-title"
          data-lenis-prevent="true"
          style={
            mobileViewportStyle
              ? { top: `${mobileViewportStyle.top}px`, height: `${mobileViewportStyle.height}px` }
              : undefined
          }
          className={cn(
            "fixed z-50 flex flex-col border border-primary/30 bg-background/99 lg:bg-background/98 lg:backdrop-blur-2xl shadow-2xl ring-1 ring-white/10 transition-[width,height] duration-300 overscroll-contain touch-pan-y",
            "inset-x-2 bottom-2 top-3 max-h-[calc(100dvh-1.25rem)] sm:inset-auto sm:top-auto sm:max-h-none sm:right-6 sm:bottom-6 rounded-3xl overflow-hidden",
            isExpanded
              ? "sm:w-[min(44rem,calc(100vw-3rem))] sm:h-[min(44rem,calc(100dvh-5rem))]"
              : "sm:w-[28rem] sm:h-[min(38rem,calc(100dvh-5rem))]",
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border/70 bg-surface/95 lg:bg-surface/80 px-4 py-3 sm:px-5 sm:py-3.5 lg:backdrop-blur-md shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 sm:size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground font-mono text-xs font-bold shadow-xs">
                <Bot className="size-4.5" aria-hidden="true" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h2
                    id="ask-gopal-title"
                    className="font-display text-sm sm:text-base font-bold text-foreground leading-none"
                  >
                    Ask Gopal
                  </h2>
                  <span className="rounded bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-primary uppercase">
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

            {/* Header control buttons (40px touch target on mobile) */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleClearHistory}
                title="Clear Chat History"
                aria-label="Clear Chat History"
                className="flex size-10 sm:size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors active:scale-95 cursor-pointer"
              >
                <RotateCcw className="size-4 sm:size-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                title={isExpanded ? "Restore Size" : "Expand Size"}
                aria-label={isExpanded ? "Restore chat window size" : "Expand chat window size"}
                className="hidden sm:flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors active:scale-95 cursor-pointer"
              >
                {isExpanded ? (
                  <Minimize2 className="size-3.5" aria-hidden="true" />
                ) : (
                  <Maximize2 className="size-3.5" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={handleClose}
                title="Close Assistant"
                aria-label="Close Assistant"
                className="flex size-10 sm:size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors active:scale-95 cursor-pointer"
              >
                <X className="size-4.5 sm:size-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Chat Messages Body */}
          <div
            ref={scrollRef}
            data-lenis-prevent="true"
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-4 sm:p-5 space-y-4 text-sm"
          >
            {messages
              .filter((msg) => msg.content.length > 0)
              .map((msg, index, visibleMessages) => {
                const isLastAssistant =
                  index === visibleMessages.length - 1 && msg.role === "assistant";
                return (
                  <AIChatMessage
                    key={msg.id || `${msg.role}-${msg.timestamp ?? index}-${index}`}
                    message={msg}
                    isStreaming={isLastAssistant && isStreaming}
                    canRetry={
                      msg.role === "assistant" &&
                      !msg.id?.startsWith("welcome-") &&
                      !loading &&
                      !isStreaming
                    }
                    onActionClick={handleActionClick}
                    onSuggestionClick={handleSuggestionClick}
                    onRetry={handleRetryMessage}
                  />
                );
              })}

            {/* Initial Typing indicator before first character arrives */}
            {loading && !messages[messages.length - 1]?.content && (
              <div className="w-full rounded-2xl rounded-tl-xs border border-border/80 bg-card px-4 py-3 text-xs sm:text-sm text-card-foreground shadow-soft animate-in fade-in-50">
                <div className="flex items-center gap-1.5 text-[11px] font-mono font-medium text-primary mb-2 border-b border-border/50 pb-1.5">
                  <Bot className="size-3.5" aria-hidden="true" />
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
          <div className="border-t border-border/80 bg-surface/95 lg:bg-surface/70 p-3 sm:p-3.5 lg:backdrop-blur-md shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSendMessage();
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
                aria-label="Ask Gopal a question"
                className="w-full rounded-xl border border-input bg-background/95 px-3.5 py-2.5 sm:py-3 text-base sm:text-sm text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary/30 focus-visible:outline-none disabled:opacity-60 pr-12 shadow-xs transition-colors"
              />

              {loading || isStreaming ? (
                <button
                  type="button"
                  onClick={stopActiveStream}
                  aria-label="Stop generating response"
                  title="Stop generating"
                  className="absolute right-1.5 flex size-9 sm:size-8.5 items-center justify-center rounded-lg bg-primary/15 text-primary border border-primary/30 hover:bg-primary/25 active:scale-95 transition-colors cursor-pointer"
                >
                  <Square className="size-3.5 fill-current" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim()}
                  aria-label="Send message"
                  className={cn(
                    "absolute right-1.5 flex size-9 sm:size-8.5 items-center justify-center rounded-lg transition-all duration-200 cursor-pointer",
                    input.trim()
                      ? "bg-primary text-primary-foreground shadow-sm shadow-primary/30 hover:opacity-90 active:scale-95"
                      : "bg-muted text-muted-foreground/40 cursor-not-allowed opacity-50",
                  )}
                >
                  <ArrowUp className="size-4 stroke-[2.5]" aria-hidden="true" />
                </button>
              )}
            </form>

            <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground/75 px-1 font-mono">
              <span>Ask Gopal Portfolio Assistant</span>
              <span className="hidden sm:inline">Press Enter ↵ to send</span>
            </div>
          </div>
        </aside>
      )}
    </>
  );
}
