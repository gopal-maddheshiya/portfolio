import { ArrowUpRight, RotateCcw } from "lucide-react";
import { AskGopalIcon } from "@/components/ai/AskGopalIcon";
import { DEFAULT_AI_CONFIG, type AiConfig } from "@/data/profile";
import type { PortfolioData } from "@/lib/supabase";
import { TagListInput } from "@/components/admin/ui/TagListInput";

interface ChatbotTabProps {
  data: PortfolioData;
  updateData: (updater: Partial<PortfolioData> | ((prev: PortfolioData) => PortfolioData)) => void;
}

export function ChatbotTab({ data, updateData }: ChatbotTabProps) {
  const aiConfig: AiConfig = {
    enabled: data.aiConfig?.enabled ?? DEFAULT_AI_CONFIG.enabled,
    welcomeMessage: data.aiConfig?.welcomeMessage?.trim()
      ? data.aiConfig.welcomeMessage
      : DEFAULT_AI_CONFIG.welcomeMessage,
    starterQuestions:
      Array.isArray(data.aiConfig?.starterQuestions) && data.aiConfig.starterQuestions.length > 0
        ? data.aiConfig.starterQuestions
        : DEFAULT_AI_CONFIG.starterQuestions,
  };

  const patchConfig = (patch: Partial<AiConfig>) => {
    updateData({
      aiConfig: {
        ...aiConfig,
        ...patch,
      },
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-soft space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <h2 className="font-display font-bold text-lg text-foreground flex items-center gap-2">
              <AskGopalIcon className="size-5 text-primary" />
              <span>Ask Gopal AI Assistant</span>
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Toggle visibility, edit the welcome greeting, and pick starter prompt chips synced
              live with Supabase.
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={aiConfig.enabled}
            onClick={() => patchConfig({ enabled: !aiConfig.enabled })}
            className={`inline-flex min-h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer self-start sm:self-auto ${
              aiConfig.enabled
                ? "border-primary/40 bg-primary/10 text-primary"
                : "border-border bg-secondary text-muted-foreground"
            }`}
          >
            <span
              className={`size-2 rounded-full ${aiConfig.enabled ? "bg-primary" : "bg-muted-foreground/50"}`}
            />
            <span>{aiConfig.enabled ? "Enabled" : "Disabled"}</span>
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="ai-welcome-message"
                className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground"
              >
                Welcome Message
              </label>
              <button
                type="button"
                onClick={() =>
                  patchConfig({
                    welcomeMessage: DEFAULT_AI_CONFIG.welcomeMessage,
                    starterQuestions: DEFAULT_AI_CONFIG.starterQuestions,
                  })
                }
                className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-primary transition-colors cursor-pointer"
              >
                <RotateCcw className="size-3" />
                <span>Restore defaults</span>
              </button>
            </div>
            <textarea
              id="ai-welcome-message"
              name="ai-welcome-message"
              rows={4}
              value={aiConfig.welcomeMessage}
              onChange={(e) => patchConfig({ welcomeMessage: e.target.value })}
              placeholder="Write the greeting shown when a visitor opens Ask Gopal..."
              className="w-full rounded-lg border border-border-strong bg-card px-3.5 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none min-h-[100px]"
            />
            <p className="mt-1 text-[11px] text-muted-foreground">
              Supports basic Markdown like <code>**bold**</code> and blank lines between paragraphs.
            </p>
          </div>

          <TagListInput
            label="Starter Questions (up to 5)"
            tags={aiConfig.starterQuestions}
            onChange={(next) => patchConfig({ starterQuestions: next.slice(0, 5) })}
            placeholder="e.g. What projects has Gopal built?"
          />
        </div>
      </div>

      {/* Live Preview Card */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-soft space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Welcome Bubble Preview
          </h3>
          <span className="text-[11px] font-mono text-muted-foreground">
            {aiConfig.enabled ? "Visible on portfolio" : "Hidden on portfolio"}
          </span>
        </div>

        <div
          className={`rounded-2xl rounded-tl-xs border border-border/80 bg-surface/60 p-4 space-y-3 ${
            !aiConfig.enabled ? "opacity-50" : ""
          }`}
        >
          <div className="flex items-center gap-1.5 text-[11px] font-mono font-medium text-primary border-b border-border/50 pb-1.5">
            <AskGopalIcon className="size-4" />
            <span>Ask Gopal</span>
          </div>
          <p className="text-xs sm:text-sm text-foreground/90 whitespace-pre-line leading-relaxed">
            {aiConfig.welcomeMessage}
          </p>
          {aiConfig.starterQuestions.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {aiConfig.starterQuestions.map((q, idx) => (
                <span
                  key={`${q}-${idx}`}
                  className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-secondary/75 px-2.5 py-1 text-[11px] text-muted-foreground"
                >
                  <ArrowUpRight className="size-2.5 text-primary shrink-0" aria-hidden="true" />
                  <span>{q}</span>
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
