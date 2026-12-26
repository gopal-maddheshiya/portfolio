import { PERSONAL_INFO } from "@/data/profile";
import {
  buildContextualFollowUps,
  buildSystemContextFromData,
  generateInstantKnowledgeResponse,
  type ChatMessage,
} from "@/lib/ai-knowledge";
import { DEFAULT_PORTFOLIO_DATA, fetchPortfolioData, type PortfolioData } from "@/lib/supabase";
import { fetchLeetCodeStats } from "@/server/leetcode";

// Verified live Gemini Flash-Lite models benchmarked against Google Generative Language API (Dec 2026)
const STABLE_FAST_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-3.1-flash-lite",
];

const MODEL_CONNECT_TIMEOUT_MS = 7000;
const STREAM_IDLE_TIMEOUT_MS = 15000;
const OVERALL_TRY_BUDGET_MS = 18000;

function formatConversationContents(
  history: ChatMessage[],
  userPrompt: string,
): { role: "user" | "model"; parts: { text: string }[] }[] {
  const contents: { role: "user" | "model"; parts: { text: string }[] }[] = [];

  for (const m of history) {
    if (!m.content || typeof m.content !== "string") continue;
    if (contents.length === 0 && m.role !== "user") continue;

    const role: "user" | "model" = m.role === "assistant" ? "model" : "user";
    const lastItem = contents[contents.length - 1];
    if (lastItem && lastItem.role === role) {
      const part = lastItem.parts[0];
      if (part) {
        part.text += `\n${m.content}`;
      } else {
        lastItem.parts.push({ text: m.content });
      }
    } else {
      contents.push({ role, parts: [{ text: m.content }] });
    }
  }

  const lastTurn = contents[contents.length - 1];
  if (lastTurn && lastTurn.role === "user") {
    const part = lastTurn.parts[0];
    if (part) {
      part.text += `\n${userPrompt}`;
    } else {
      lastTurn.parts.push({ text: userPrompt });
    }
  } else {
    contents.push({
      role: "user",
      parts: [{ text: userPrompt }],
    });
  }

  return contents;
}

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise<T>((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch(() => {
        clearTimeout(timer);
        resolve(fallback);
      });
  });
}

async function resolveLiveContext(): Promise<{
  portfolioData: PortfolioData;
  leetCodeTotal?: number;
}> {
  const portfolioData = await withTimeout(fetchPortfolioData(), 1500, DEFAULT_PORTFOLIO_DATA);

  let leetCodeTotal: number | undefined;
  const handle = portfolioData.personalInfo.leetcodeUsername || PERSONAL_INFO.leetcodeUsername;
  const stats = await withTimeout(fetchLeetCodeStats(handle), 1500, null);
  if (stats && typeof stats.totalSolved === "number" && stats.totalSolved > 0) {
    leetCodeTotal = stats.totalSolved;
  }

  return leetCodeTotal !== undefined ? { portfolioData, leetCodeTotal } : { portfolioData };
}

function enqueueInstantFallback(
  controller: ReadableStreamDefaultController<Uint8Array>,
  encoder: TextEncoder,
  message: string,
  portfolioData: PortfolioData,
  leetCodeTotal?: number,
) {
  const instantResult = generateInstantKnowledgeResponse(message, {
    portfolioData,
    leetCodeTotal,
  });
  const words = instantResult.reply.split(" ");
  let idx = 0;
  const chunkSize = 4;
  while (idx < words.length) {
    const piece =
      words.slice(idx, idx + chunkSize).join(" ") + (idx + chunkSize < words.length ? " " : "");
    controller.enqueue(encoder.encode(`data: ${JSON.stringify({ chunk: piece })}\n\n`));
    idx += chunkSize;
  }

  controller.enqueue(
    encoder.encode(
      `data: ${JSON.stringify({
        done: true,
        suggestions: instantResult.suggestions,
        actions: instantResult.actions,
      })}\n\n`,
    ),
  );
}

function streamInstantResponse(
  message: string,
  portfolioData: PortfolioData,
  leetCodeTotal?: number,
): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      enqueueInstantFallback(controller, encoder, message, portfolioData, leetCodeTotal);
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}

function readServerApiKey(serverEnv?: Record<string, unknown>): string {
  const fromServerEnv =
    (typeof serverEnv?.["GEMINI_API_KEY"] === "string" && serverEnv["GEMINI_API_KEY"]) ||
    (typeof serverEnv?.["AI_API_KEY"] === "string" && serverEnv["AI_API_KEY"]) ||
    (typeof serverEnv?.["GOOGLE_AI_KEY"] === "string" && serverEnv["GOOGLE_AI_KEY"]);

  if (fromServerEnv) return fromServerEnv;

  if (typeof process !== "undefined" && process.env) {
    return (
      process.env["GEMINI_API_KEY"] ||
      process.env["AI_API_KEY"] ||
      process.env["GOOGLE_AI_KEY"] ||
      ""
    );
  }

  return "";
}

async function readChunkWithIdleTimeout(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  ms: number,
): Promise<ReadableStreamReadResult<Uint8Array>> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      reader.read(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Upstream stream idle timeout")), ms);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

/**
 * Server-only SSE streaming chat handler for `/api/chat`.
 */
export async function handleAiChatStream(
  message: string,
  history: ChatMessage[],
  serverEnv?: Record<string, unknown>,
  requestSignal?: AbortSignal,
): Promise<Response> {
  const apiKey = readServerApiKey(serverEnv);
  const { portfolioData, leetCodeTotal } = await resolveLiveContext();
  const encoder = new TextEncoder();

  if (!apiKey) {
    return streamInstantResponse(message, portfolioData, leetCodeTotal);
  }

  const systemInstruction = buildSystemContextFromData(portfolioData, leetCodeTotal);
  const contents = formatConversationContents(history, message);
  const deadline = Date.now() + OVERALL_TRY_BUDGET_MS;

  let upstreamResponse: Response | null = null;

  for (const model of STABLE_FAST_MODELS) {
    if (requestSignal?.aborted) break;
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 1000) break;

    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      Math.min(MODEL_CONNECT_TIMEOUT_MS, remainingMs),
    );
    const onRequestAbort = () => controller.abort();
    requestSignal?.addEventListener("abort", onRequestAbort, { once: true });

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          signal: controller.signal,
          body: JSON.stringify({
            contents,
            systemInstruction: {
              parts: [{ text: systemInstruction }],
            },
            generationConfig: {
              temperature: 0.6,
              maxOutputTokens: 800,
            },
          }),
        },
      );

      clearTimeout(timeoutId);

      if (res.ok && res.body) {
        upstreamResponse = res;
        break;
      } else {
        console.warn(`Model ${model} returned non-200:`, res.status);
        requestSignal?.removeEventListener("abort", onRequestAbort);
      }
    } catch (modelErr) {
      clearTimeout(timeoutId);
      requestSignal?.removeEventListener("abort", onRequestAbort);
      if (requestSignal?.aborted) break;
      console.warn(`Model ${model} failed, trying next:`, modelErr);
    }
  }

  if (requestSignal?.aborted) {
    return new Response(null, { status: 499 });
  }

  if (!upstreamResponse || !upstreamResponse.body) {
    return streamInstantResponse(message, portfolioData, leetCodeTotal);
  }

  const reader = upstreamResponse.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let emittedAnyChunk = false;
  const activeResume = portfolioData.personalInfo.resume || PERSONAL_INFO.resume;
  const activeWhatsapp = portfolioData.personalInfo.whatsapp || PERSONAL_INFO.whatsapp;
  const followUps = buildContextualFollowUps(message, {
    portfolioData,
    resumeUrl: activeResume,
    whatsappNumber: activeWhatsapp,
  });

  const customStream = new ReadableStream({
    async start(controller) {
      try {
        while (!requestSignal?.aborted) {
          const { done, value } = await readChunkWithIdleTimeout(reader, STREAM_IDLE_TIMEOUT_MS);
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const jsonStr = trimmed.slice(5).trim();
            if (!jsonStr) continue;

            try {
              const parsed = JSON.parse(jsonStr) as {
                candidates?: { content?: { parts?: { text?: string }[] } }[];
              };
              const parts = parsed.candidates?.[0]?.content?.parts;
              if (Array.isArray(parts)) {
                for (const p of parts) {
                  if (p && typeof p.text === "string" && p.text) {
                    emittedAnyChunk = true;
                    controller.enqueue(
                      encoder.encode(`data: ${JSON.stringify({ chunk: p.text })}\n\n`),
                    );
                  }
                }
              }
            } catch {
              // Partial JSON line
            }
          }
        }

        if (requestSignal?.aborted) {
          await reader.cancel().catch(() => {});
          return;
        }

        if (!emittedAnyChunk) {
          enqueueInstantFallback(controller, encoder, message, portfolioData, leetCodeTotal);
          return;
        }

        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({
              done: true,
              suggestions: followUps.suggestions,
              actions: followUps.actions,
            })}\n\n`,
          ),
        );
      } catch (err) {
        console.error("Stream forward error:", err);
        if (!emittedAnyChunk) {
          enqueueInstantFallback(controller, encoder, message, portfolioData, leetCodeTotal);
        } else {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                error: "Response stream was interrupted.",
                suggestions: followUps.suggestions,
                actions: followUps.actions,
              })}\n\n`,
            ),
          );
        }
      } finally {
        await reader.cancel().catch(() => {});
        try {
          controller.close();
        } catch {
          // Stream already closed
        }
      }
    },
    cancel() {
      void reader.cancel().catch(() => {});
    },
  });

  return new Response(customStream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
