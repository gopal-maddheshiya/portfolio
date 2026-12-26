import { PERSONAL_INFO } from "@/data/profile";
import {
  buildContextualFollowUps,
  generateInstantKnowledgeResponse,
  type ChatAction,
  type ChatMessage,
} from "@/lib/ai-knowledge";
import type { PortfolioData } from "@/lib/supabase";

/**
 * Client-side SSE streaming helper for Ask Gopal chat.
 * Falls back cleanly to the synchronized instant knowledge engine if `/api/chat` is unavailable.
 */
export async function askGopalAiStream({
  message,
  history,
  portfolioData,
  leetCodeTotal,
  onChunk,
  onComplete,
  onError,
  resumeUrl,
  whatsappNumber,
  signal,
}: {
  message: string;
  history?: ChatMessage[] | undefined;
  portfolioData?: Partial<PortfolioData> | null | undefined;
  leetCodeTotal?: number | undefined;
  onChunk: (chunk: string) => void;
  onComplete: (data: { suggestions: string[]; actions?: ChatAction[] | undefined }) => void;
  onError?: ((err: Error) => void) | undefined;
  resumeUrl?: string | undefined;
  whatsappNumber?: string | undefined;
  signal?: AbortSignal | undefined;
}): Promise<void> {
  const activeResume = resumeUrl || portfolioData?.personalInfo?.resume || PERSONAL_INFO.resume;
  const activeWhatsapp =
    whatsappNumber || portfolioData?.personalInfo?.whatsapp || PERSONAL_INFO.whatsapp;

  const sanitizeActions = (actions?: ChatAction[]): ChatAction[] | undefined =>
    actions?.map((act) => {
      if (act.action === "resume") return { ...act, url: activeResume };
      if (act.action === "whatsapp") return { ...act, url: `https://wa.me/${activeWhatsapp}` };
      return act;
    });

  let rateLimited = false;

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: signal ?? null,
      body: JSON.stringify({
        message,
        history,
      }),
    });

    if (res.status === 429) {
      rateLimited = true;
    } else if (res.ok && res.body) {
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let hasReceivedAnyChunk = false;
      let streamError: Error | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done || signal?.aborted) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue;
          const dataStr = trimmed.slice(5).trim();
          if (!dataStr) continue;

          let data: {
            chunk?: string;
            done?: boolean;
            error?: string;
            suggestions?: string[];
            actions?: ChatAction[];
          };
          try {
            data = JSON.parse(dataStr) as typeof data;
          } catch {
            // Partial SSE chunk line
            continue;
          }

          if (data.chunk) {
            hasReceivedAnyChunk = true;
            onChunk(data.chunk);
          }

          if (data.error) {
            if (hasReceivedAnyChunk) {
              const followUps = buildContextualFollowUps(message, {
                portfolioData,
                resumeUrl: activeResume,
                whatsappNumber: activeWhatsapp,
              });
              onComplete({
                suggestions: data.suggestions ?? followUps.suggestions,
                actions: sanitizeActions(data.actions ?? followUps.actions),
              });
              return;
            }
            streamError = new Error(data.error);
            break;
          }

          if (data.done) {
            onComplete({
              suggestions: data.suggestions ?? [],
              actions: sanitizeActions(data.actions),
            });
            return;
          }
        }

        if (streamError) break;
      }

      if (streamError) {
        throw streamError;
      }

      if (signal?.aborted) return;

      if (hasReceivedAnyChunk) {
        const followUps = buildContextualFollowUps(message, {
          portfolioData,
          resumeUrl: activeResume,
          whatsappNumber: activeWhatsapp,
        });
        onComplete({
          suggestions: followUps.suggestions,
          actions: sanitizeActions(followUps.actions),
        });
        return;
      }
    }
  } catch (err) {
    if (signal?.aborted || (err instanceof DOMException && err.name === "AbortError")) {
      return;
    }
    console.warn("API /api/chat unavailable, using synced local fallback:", err);
  }

  if (signal?.aborted) return;

  try {
    const instant = generateInstantKnowledgeResponse(message, {
      portfolioData,
      leetCodeTotal,
      resumeUrl: activeResume,
      whatsappNumber: activeWhatsapp,
    });
    const fullReply = rateLimited
      ? `*Live AI is temporarily busy (rate limit). Showing an instant verified answer:*\n\n${instant.reply}`
      : instant.reply;
    const words = fullReply.split(" ");
    await new Promise<void>((resolve) => {
      let i = 0;
      const timer = setInterval(() => {
        if (signal?.aborted) {
          clearInterval(timer);
          resolve();
          return;
        }
        if (i < words.length) {
          const chunk = words.slice(i, i + 4).join(" ") + (i + 4 < words.length ? " " : "");
          onChunk(chunk);
          i += 4;
        } else {
          clearInterval(timer);
          onComplete({
            suggestions: instant.suggestions,
            actions: instant.actions,
          });
          resolve();
        }
      }, 28);
    });
  } catch (fallbackErr) {
    onError?.(fallbackErr instanceof Error ? fallbackErr : new Error(String(fallbackErr)));
  }
}
