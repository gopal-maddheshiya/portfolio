import { memo, useState } from "react";
import {
  ArrowUpRight,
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
    <div className="relative my-3 overflow-hidden rounded-xl border border-border/75 bg-surface font-mono text-xs">
      <div className="flex items-center justify-between border-b border-border/60 bg-muted/40 px-3 py-1.5 text-[11px] text-muted-foreground">
        <span className="font-medium text-foreground/80 uppercase tracking-wide">
          {language || "code"}
        </span>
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
            <span
              aria-hidden="true"
              className="inline-block w-[2px] h-3.5 bg-primary ml-0.5 align-middle rounded-full"
            />
          ) : null}
        </code>
      </pre>
    </div>
  );
}

/**
 * Stabilizes partial markdown while streaming so bold/code/link syntax never pops or
 * expands raw URLs across lines before collapsing once the closing delimiter arrives.
 */
function stabilizeStreamingMarkdown(raw: string): string {
  let text = raw;

  // Hide an incomplete trailing markdown URL `[Label](https://partial...` -> `Label`
  // so the paragraph never expands across extra lines and snaps back on `)`.
  text = text.replace(/\[([^\]\n]+)\]\([^)\n]*$/, "$1");
  // Hide a dangling `[Label` opening only at the very end if followed by no closing `]`
  text = text.replace(/\[([^\]\n]{1,40})$/, "$1");

  // Auto-close an odd trailing **bold segment so text renders bold immediately without raw `**`
  const boldCount = (text.match(/\*\*/g) || []).length;
  if (boldCount % 2 === 1) {
    text = text.endsWith("**") ? text.slice(0, -2) : `${text}**`;
  }

  // Strip a lone trailing `*` waiting for the next character
  if (/(?<!\*)\*$/.test(text)) {
    text = text.slice(0, -1);
  }

  // Auto-close an odd inline backtick outside fenced code blocks
  const nonFenced = text.replace(/```[\s\S]*?(?:```|$)/g, "");
  const tickCount = (nonFenced.match(/`/g) || []).length;
  if (tickCount % 2 === 1) {
    text = text.endsWith("`") ? text.slice(0, -1) : `${text}\``;
  }

  return text;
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
            className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline underline-offset-2"
          >
            <span>{label}</span>
            {isExternal ? (
              <ExternalLink className="size-2.5 inline-block ml-0.5 opacity-75 shrink-0" />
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
            className="rounded-md bg-muted/80 px-1.5 py-0.5 font-mono text-[11.5px] font-medium text-primary"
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
      const tail = isStreaming
        ? stabilizeStreamingMarkdown(text.slice(cursor))
        : text.slice(cursor);
      segments.push(renderTextLines(tail, segKey++, isStreaming));
      cursor = text.length;
      break;
    }

    if (fenceStart > cursor) {
      segments.push(renderTextLines(text.slice(cursor, fenceStart), segKey++, false));
    }

    const headerEnd = text.indexOf("\n", fenceStart + 3);
    if (headerEnd === -1) {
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

function StreamCaret() {
  return (
    <span
      aria-hidden="true"
      className="inline-block w-[2px] h-[0.95em] bg-primary ml-1 align-[-0.12em] rounded-full opacity-90"
    />
  );
}

function renderTextLines(rawText: string, groupKey: number, isStreaming?: boolean) {
  const lines = rawText.split("\n");

  return (
    <div key={`group-${groupKey}`} className="space-y-1.5">
      {lines.map((line, lineIdx) => {
        const trimmed = line.trim();
        const isLastLine = lineIdx === lines.length - 1;

        if (!trimmed) {
          return <div key={lineIdx} className="h-1" />;
        }

        // Headings (###, ##, #)
        if (trimmed.startsWith("### ")) {
          return (
            <h4
              key={lineIdx}
              className="font-display text-[13px] sm:text-sm font-semibold text-foreground pt-2 pb-0.5 tracking-tight"
            >
              {formatInline(trimmed.slice(4))}
            </h4>
          );
        }
        if (trimmed.startsWith("## ") || trimmed.startsWith("# ")) {
          const headingText = trimmed.replace(/^#+\s*/, "");
          return (
            <h3
              key={lineIdx}
              className="font-display text-sm sm:text-[15px] font-semibold text-foreground pt-2 pb-1 border-b border-border/45 tracking-tight"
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
              className="flex items-start gap-2.5 text-[13px] sm:text-[14px] leading-[1.6] text-foreground/92"
            >
              <span className="size-1.5 rounded-full bg-primary/85 mt-[0.58em] shrink-0" />
              <span className="flex-1 min-w-0">
                {formatInline(bulletText)}
                {isStreaming && isLastLine ? <StreamCaret /> : null}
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
              className="flex items-start gap-2.5 text-[13px] sm:text-[14px] leading-[1.6] text-foreground/92"
            >
              <span className="font-mono text-[11px] font-semibold text-primary shrink-0 mt-[0.18em] bg-primary/10 min-w-5 h-5 px-1 rounded-full inline-flex items-center justify-center tabular-nums">
                {numMatch[1]}
              </span>
              <span className="flex-1 min-w-0">
                {formatInline(numMatch[2])}
                {isStreaming && isLastLine ? <StreamCaret /> : null}
              </span>
            </div>
          );
        }

        return (
          <p key={lineIdx} className="text-[13px] sm:text-[14px] leading-[1.62] text-foreground/92">
            {formatInline(line)}
            {isStreaming && isLastLine ? <StreamCaret /> : null}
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
      <div className="flex justify-end w-full [contain:layout_style]">
        <div className="max-w-[84%] sm:max-w-[78%] rounded-2xl rounded-br-sm bg-primary text-primary-foreground px-3.5 py-2.5 text-[13px] sm:text-[14px] font-medium leading-relaxed shadow-2xs">
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-2 [contain:layout_style]">
      {/* Full-width Open Content Column (zero wasted left gutter) */}
      <div className="text-foreground break-words">
        {renderFormattedMarkdown(message.content, isStreaming)}
      </div>

      {/* Action Buttons + Subtle Copy/Retry Row (only after response finishes) */}
      {!isStreaming ? (
        <div className="space-y-2 pt-0.5">
          {message.actions && message.actions.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {message.actions.map((act, i) => (
                <button
                  key={`${act.action || "link"}-${i}`}
                  type="button"
                  onClick={() => onActionClick?.(act)}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-[11.5px] font-medium text-primary transition-colors hover:border-primary/45 hover:bg-primary/16 active:scale-95 cursor-pointer"
                >
                  {getActionIcon(act.action)}
                  <span>{act.label}</span>
                </button>
              ))}
            </div>
          ) : null}

          {message.suggestions && message.suggestions.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {message.suggestions.map((sug, i) => (
                <button
                  key={`${sug}-${i}`}
                  type="button"
                  onClick={() => onSuggestionClick?.(sug)}
                  className="group inline-flex min-h-7.5 items-center gap-1 rounded-full border border-border/75 bg-surface/60 px-2.5 py-1 text-[11.5px] text-muted-foreground transition-colors hover:border-primary/40 hover:bg-secondary/75 hover:text-foreground active:scale-95 cursor-pointer text-left"
                >
                  <ArrowUpRight
                    className="size-3 text-primary/85 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                  <span>{sug}</span>
                </button>
              ))}
            </div>
          ) : null}

          <div className="flex items-center gap-1 pt-0.5">
            <button
              type="button"
              onClick={handleCopyMessage}
              aria-label="Copy response"
              title="Copy response"
              className="inline-flex min-h-7 items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-mono text-muted-foreground hover:bg-secondary/80 hover:text-foreground transition-colors cursor-pointer"
            >
              {copiedMsg ? (
                <>
                  <Check className="size-3 text-primary" aria-hidden="true" />
                  <span className="text-primary">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="size-3" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>

            {canRetry && onRetry ? (
              <button
                type="button"
                onClick={() => onRetry(message)}
                aria-label="Regenerate response"
                title="Regenerate response"
                className="inline-flex min-h-7 items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-mono text-muted-foreground hover:bg-secondary/80 hover:text-foreground transition-colors cursor-pointer"
              >
                <RotateCcw className="size-3" aria-hidden="true" />
                <span>Retry</span>
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
});
