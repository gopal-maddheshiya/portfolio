import { memo, useState } from "react";
import {
  ArrowUpRight,
  Bot,
  Check,
  Code2,
  Copy,
  ExternalLink,
  FileText,
  Mail,
  MessageCircle,
  Rocket,
  RotateCcw,
  Trophy,
} from "lucide-react";

import type { ChatAction, ChatMessage } from "@/lib/ai-knowledge";

function CodeBlock({
  code,
  language,
  isStreaming,
}: {
  code: string;
  language?: string | undefined;
  isStreaming?: boolean | undefined;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  return (
    <div className="relative my-2.5 overflow-hidden rounded-xl border border-border/80 bg-surface font-mono text-xs shadow-xs">
      <div className="flex items-center justify-between border-b border-border/60 bg-muted/40 px-3 py-1.5 text-[11px] text-muted-foreground">
        <span className="font-medium text-foreground/80 uppercase">{language || "code"}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="size-3 text-primary" />
              <span className="text-primary text-[11px]">Copied</span>
            </>
          ) : (
            <>
              <Copy className="size-3" />
              <span className="text-[11px]">Copy</span>
            </>
          )}
        </button>
      </div>
      <pre
        data-lenis-prevent="true"
        className="overflow-x-auto overscroll-contain p-3 text-xs leading-relaxed text-foreground"
      >
        <code>
          {code}
          {isStreaming ? (
            <span className="inline-block w-1.5 h-3.5 bg-primary animate-pulse ml-0.5 align-middle rounded-xs" />
          ) : null}
        </code>
      </pre>
    </div>
  );
}

function formatInline(str: string, depth = 0): React.ReactNode[] {
  if (depth >= 3) return [str];

  const parts: React.ReactNode[] = [];
  let remaining = str;
  let key = 0;

  while (remaining.length > 0) {
    // Markdown link [text](url)
    const linkMatch = remaining.match(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+|mailto:[^\s)]+)\)/,
    );
    // Bold **text**
    const boldMatch = remaining.match(/\*\*([^*]+(?:\*(?!\*)[^*]*)*)\*\*/);
    // Italic *text* (never matches **bold** or spaced multiplication `a * b`)
    const italicMatch = remaining.match(/(?<!\*)\*(?!\s|\*)([^*\n]+?)(?<!\s|\*)\*(?!\*)/);
    // Inline `code`
    const codeMatch = remaining.match(/`([^`]+)`/);

    type MatchInfo = { index: number; length: number; render: () => React.ReactNode };
    const matches: MatchInfo[] = [];

    if (linkMatch && linkMatch.index !== undefined && linkMatch[1] && linkMatch[2]) {
      const href = linkMatch[2];
      const label = linkMatch[1];
      const isExternal = href.startsWith("http");
      matches.push({
        index: linkMatch.index,
        length: linkMatch[0].length,
        render: () => (
          <a
            key={`${depth}-${key++}`}
            href={href}
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noopener noreferrer" : undefined}
            className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline underline-offset-2 transition-colors"
          >
            <span>{label}</span>
            {isExternal ? (
              <ExternalLink className="size-2.5 inline-block ml-0.5 opacity-70" />
            ) : null}
          </a>
        ),
      });
    }

    if (boldMatch && boldMatch.index !== undefined && boldMatch[1]) {
      const inner = boldMatch[1];
      matches.push({
        index: boldMatch.index,
        length: boldMatch[0].length,
        render: () => (
          <strong key={`${depth}-${key++}`} className="font-semibold text-foreground">
            {formatInline(inner, depth + 1)}
          </strong>
        ),
      });
    }

    if (italicMatch && italicMatch.index !== undefined && italicMatch[1]) {
      const inner = italicMatch[1];
      matches.push({
        index: italicMatch.index,
        length: italicMatch[0].length,
        render: () => (
          <em key={`${depth}-${key++}`} className="italic text-foreground/90">
            {formatInline(inner, depth + 1)}
          </em>
        ),
      });
    }

    if (codeMatch && codeMatch.index !== undefined && codeMatch[1] !== undefined) {
      const codeText = codeMatch[1];
      matches.push({
        index: codeMatch.index,
        length: codeMatch[0].length,
        render: () => (
          <code
            key={`${depth}-${key++}`}
            className="rounded-md border border-border/70 bg-muted/70 px-1.5 py-0.5 font-mono text-[11px] font-medium text-primary"
          >
            {codeText}
          </code>
        ),
      });
    }

    if (matches.length === 0) {
      parts.push(remaining);
      break;
    }

    matches.sort((a, b) => a.index - b.index || b.length - a.length);
    const earliest = matches[0]!;

    if (earliest.index > 0) {
      parts.push(remaining.slice(0, earliest.index));
    }

    parts.push(earliest.render());
    remaining = remaining.slice(earliest.index + earliest.length);
  }

  return parts;
}

function renderFormattedMarkdown(text: string, isStreaming?: boolean) {
  const segments: React.ReactNode[] = [];
  let cursor = 0;
  let segKey = 0;

  while (cursor < text.length) {
    const fenceStart = text.indexOf("```", cursor);
    if (fenceStart === -1) {
      segments.push(renderTextLines(text.slice(cursor), segKey++, isStreaming));
      cursor = text.length;
      break;
    }

    if (fenceStart > cursor) {
      segments.push(renderTextLines(text.slice(cursor, fenceStart), segKey++, false));
    }

    const headerEnd = text.indexOf("\n", fenceStart + 3);
    if (headerEnd === -1) {
      // Opening fence still arriving mid-stream
      if (isStreaming) {
        segments.push(
          <CodeBlock
            key={`fence-${segKey++}`}
            code=""
            language={text.slice(fenceStart + 3).trim() || undefined}
            isStreaming
          />,
        );
      } else {
        segments.push(renderTextLines(text.slice(fenceStart), segKey++, false));
      }
      break;
    }

    const language = text.slice(fenceStart + 3, headerEnd).trim() || undefined;
    const fenceClose = text.indexOf("```", headerEnd + 1);
    if (fenceClose === -1) {
      // Unclosed fenced code block (prevents flashing raw backticks while streaming)
      const code = text.slice(headerEnd + 1).replace(/^\n/, "");
      segments.push(
        <CodeBlock
          key={`fence-${segKey++}`}
          code={code}
          language={language}
          isStreaming={isStreaming}
        />,
      );
      break;
    }

    const code = text.slice(headerEnd + 1, fenceClose).trim();
    segments.push(<CodeBlock key={`fence-${segKey++}`} code={code} language={language} />);
    cursor = fenceClose + 3;
    if (text[cursor] === "\n") cursor += 1;
  }

  return segments;
}

function renderTextLines(rawText: string, groupKey: number, isStreaming?: boolean) {
  const lines = rawText.split("\n");

  return (
    <div key={`group-${groupKey}`} className="space-y-0.5">
      {lines.map((line, lineIdx) => {
        const trimmed = line.trim();
        const isLastLine = lineIdx === lines.length - 1;

        if (!trimmed) {
          return <div key={lineIdx} className="h-1.5" />;
        }

        // Headings (###, ##, #)
        if (trimmed.startsWith("### ")) {
          return (
            <h4
              key={lineIdx}
              className="font-display text-xs sm:text-sm font-bold text-foreground mt-2.5 mb-1 flex items-center gap-1.5"
            >
              <span className="size-1.5 rounded-full bg-primary shrink-0" />
              <span>{formatInline(trimmed.slice(4))}</span>
            </h4>
          );
        }
        if (trimmed.startsWith("## ") || trimmed.startsWith("# ")) {
          const headingText = trimmed.replace(/^#+\s*/, "");
          return (
            <h3
              key={lineIdx}
              className="font-display text-sm font-bold text-foreground mt-2.5 mb-1 border-b border-border/40 pb-1"
            >
              {formatInline(headingText)}
            </h3>
          );
        }

        // Bullet points
        if (trimmed.startsWith("- ") || trimmed.startsWith("* ") || trimmed.startsWith("• ")) {
          const bulletText = trimmed.slice(2);
          return (
            <div
              key={lineIdx}
              className="flex items-start gap-2 my-1 text-xs sm:text-sm leading-relaxed"
            >
              <span className="size-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
              <span className="flex-1 min-w-0">
                {formatInline(bulletText)}
                {isStreaming && isLastLine ? (
                  <span className="inline-block w-1.5 h-3.5 bg-primary animate-pulse ml-0.5 align-middle rounded-xs" />
                ) : null}
              </span>
            </div>
          );
        }

        // Numbered list
        const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
        if (numMatch && numMatch[1] && numMatch[2]) {
          return (
            <div
              key={lineIdx}
              className="flex items-start gap-2 my-1 text-xs sm:text-sm leading-relaxed"
            >
              <span className="font-mono text-[11px] font-bold text-primary shrink-0 mt-0.5 bg-primary/10 size-4.5 rounded-full flex items-center justify-center">
                {numMatch[1]}
              </span>
              <span className="flex-1 min-w-0">
                {formatInline(numMatch[2])}
                {isStreaming && isLastLine ? (
                  <span className="inline-block w-1.5 h-3.5 bg-primary animate-pulse ml-0.5 align-middle rounded-xs" />
                ) : null}
              </span>
            </div>
          );
        }

        return (
          <p key={lineIdx} className="text-xs sm:text-sm leading-relaxed my-1 text-foreground/90">
            {formatInline(line)}
            {isStreaming && isLastLine ? (
              <span className="inline-block w-1.5 h-3.5 bg-primary animate-pulse ml-0.5 align-middle rounded-xs" />
            ) : null}
          </p>
        );
      })}
    </div>
  );
}

function getActionIcon(action?: ChatAction["action"]) {
  switch (action) {
    case "resume":
      return <FileText className="size-3.5 text-primary shrink-0" aria-hidden="true" />;
    case "projects":
    case "case-study":
      return <Rocket className="size-3.5 text-primary shrink-0" aria-hidden="true" />;
    case "whatsapp":
      return <MessageCircle className="size-3.5 text-primary shrink-0" aria-hidden="true" />;
    case "dsa":
      return <Code2 className="size-3.5 text-primary shrink-0" aria-hidden="true" />;
    case "leetcode":
      return <Trophy className="size-3.5 text-primary shrink-0" aria-hidden="true" />;
    case "email":
      return <Mail className="size-3.5 text-primary shrink-0" aria-hidden="true" />;
    default:
      return <ArrowUpRight className="size-3.5 text-primary shrink-0" aria-hidden="true" />;
  }
}

export const AIChatMessage = memo(function AIChatMessage({
  message,
  isStreaming,
  canRetry,
  onActionClick,
  onSuggestionClick,
  onRetry,
}: {
  message: ChatMessage;
  isStreaming?: boolean;
  canRetry?: boolean;
  onActionClick?: (action: ChatAction) => void;
  onSuggestionClick?: (suggestion: string) => void;
  onRetry?: (message: ChatMessage) => void;
}) {
  const [copiedMsg, setCopiedMsg] = useState(false);
  const isUser = message.role === "user";

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 1800);
    } catch {
      // Ignore clipboard failure (e.g. non-secure context)
    }
  };

  if (isUser) {
    return (
      <div className="flex justify-end w-full animate-in fade-in-50 slide-in-from-bottom-1">
        <div className="max-w-[85%] sm:max-w-[78%] rounded-2xl rounded-tr-xs bg-primary text-primary-foreground px-4 py-2.5 text-xs sm:text-sm font-medium shadow-xs">
          <p className="leading-relaxed whitespace-pre-wrap">{message.content}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-1.5 animate-in fade-in-50 slide-in-from-bottom-1">
      {/* Full-width Assistant Card (no mobile backdrop-blur for smooth scrolling) */}
      <div className="w-full rounded-2xl rounded-tl-xs border border-border/80 bg-card px-4 py-3 text-xs sm:text-sm text-card-foreground shadow-soft">
        <div className="flex items-center justify-between gap-2 mb-2 border-b border-border/50 pb-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-mono font-medium text-primary">
            <Bot className="size-3.5" aria-hidden="true" />
            <span>Ask Gopal</span>
          </div>

          {!isStreaming ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleCopyMessage}
                aria-label="Copy response"
                title="Copy response"
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-mono text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors cursor-pointer"
              >
                {copiedMsg ? (
                  <>
                    <Check className="size-3 text-primary" aria-hidden="true" />
                    <span className="text-primary">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="size-3" aria-hidden="true" />
                    <span className="hidden sm:inline">Copy</span>
                  </>
                )}
              </button>

              {canRetry && onRetry ? (
                <button
                  type="button"
                  onClick={() => onRetry(message)}
                  aria-label="Regenerate response"
                  title="Regenerate response"
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-mono text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors cursor-pointer"
                >
                  <RotateCcw className="size-3" aria-hidden="true" />
                  <span className="hidden sm:inline">Retry</span>
                </button>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="space-y-0.5">{renderFormattedMarkdown(message.content, isStreaming)}</div>
      </div>

      {/* Action Buttons (single clean Lucide icon, no duplicate emoji) */}
      {message.actions && message.actions.length > 0 && !isStreaming ? (
        <div className="flex flex-wrap gap-1.5 mt-0.5">
          {message.actions.map((act, i) => (
            <button
              key={`${act.action || "link"}-${i}`}
              type="button"
              onClick={() => onActionClick?.(act)}
              className="group inline-flex min-h-8 items-center gap-1.5 rounded-xl border border-border/80 bg-surface px-3 py-1.5 font-mono text-xs font-medium text-foreground shadow-2xs transition-colors duration-200 hover:border-primary/50 hover:bg-primary/10 hover:text-primary active:scale-95 cursor-pointer"
            >
              {getActionIcon(act.action)}
              <span>{act.label}</span>
            </button>
          ))}
        </div>
      ) : null}

      {/* Suggestion Chips */}
      {message.suggestions && message.suggestions.length > 0 && !isStreaming ? (
        <div className="flex flex-wrap gap-1.5 mt-1">
          {message.suggestions.map((sug, i) => (
            <button
              key={`${sug}-${i}`}
              type="button"
              onClick={() => onSuggestionClick?.(sug)}
              className="group inline-flex min-h-7 items-center gap-1 rounded-full border border-border/70 bg-secondary/75 px-2.5 py-1 text-[11px] text-muted-foreground transition-colors duration-200 hover:border-primary/40 hover:bg-secondary hover:text-foreground active:scale-95 cursor-pointer text-left"
            >
              <ArrowUpRight
                className="size-2.5 text-primary shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
              <span>{sug}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
});
