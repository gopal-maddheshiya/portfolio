import { ArrowUpRight, RefreshCw } from "lucide-react";
import { GITHUB_LANGUAGE_COLORS, type GitHubLanguageStat } from "@/lib/github-shared";

interface GitHubSummaryCardProps {
  username: string;
  profileUrl: string;
  totalContributions: number;
  publicRepos: number;
  totalStars: number;
  maxStreak: number;
  activeDays: number;
  topLanguages: GitHubLanguageStat[];
  isLive: boolean;
  isFetching: boolean;
  onRefresh: () => void;
}

/** Compact, airy GitHub activity summary matching LeetCodeSummaryCard height and typography. */
export function GitHubSummaryCard({
  username,
  profileUrl,
  totalContributions,
  publicRepos,
  totalStars,
  maxStreak,
  activeDays,
  topLanguages,
  isLive,
  isFetching,
  onRefresh,
}: GitHubSummaryCardProps) {
  const formattedTotal = new Intl.NumberFormat("en-US").format(totalContributions);
  const displayedLangs = topLanguages.slice(0, 5);

  return (
    <div className="h-full rounded-2xl border border-border/80 bg-card p-4 sm:p-5 text-card-foreground shadow-xs flex flex-col justify-between transition-colors hover:border-border-strong">
      <div>
        {/* Clean Minimal Header */}
        <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-border/70">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-display text-sm font-bold text-foreground">GitHub</span>
            <span className="text-xs text-muted-foreground font-mono truncate">@{username}</span>
            {isFetching ? (
              <span className="font-mono text-[10px] text-primary">Syncing…</span>
            ) : !isLive ? (
              <span className="font-mono text-[10px] text-muted-foreground/70">Snapshot</span>
            ) : null}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              disabled={isFetching}
              title="Refresh live GitHub stats"
              aria-label="Refresh GitHub stats"
              className="flex items-center justify-center size-7 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw
                className={`size-3.5 ${isFetching ? "animate-spin text-emerald-500" : ""}`}
              />
            </button>
            <a
              href={profileUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open GitHub profile"
              className="flex items-center justify-center size-7 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              <ArrowUpRight className="size-3.5" />
            </a>
          </div>
        </div>

        {/* Hero Metric + Clean Typography Stats (No nested heavy boxes) */}
        <div className="flex flex-wrap items-end justify-between gap-4 py-1">
          <div>
            <p className="font-display text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
              {formattedTotal}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Contributions across public repositories (past year)
            </p>
          </div>

          <div className="flex items-center gap-5 text-left font-mono">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Repos</p>
              <p className="text-base font-bold text-foreground">{publicRepos}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Streak</p>
              <p className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                {maxStreak}d
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Stars</p>
              <p className="text-base font-bold text-amber-600 dark:text-amber-400">{totalStars}</p>
            </div>
          </div>
        </div>

        {/* Thin Language Distribution Bar + Matching 1:1 Legend */}
        <div className="mt-4 space-y-2">
          <div className="h-1.5 w-full rounded-full bg-secondary dark:bg-muted overflow-hidden flex gap-0.5">
            {displayedLangs.map((lang) => (
              <div
                key={lang.name}
                title={`${lang.name} (${lang.percent}%)`}
                style={{
                  width: `${lang.percent}%`,
                  backgroundColor: GITHUB_LANGUAGE_COLORS[lang.name] || "var(--color-primary)",
                }}
                className="h-full first:rounded-l-full last:rounded-r-full"
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] font-mono">
            {displayedLangs.map((lang) => (
              <span key={lang.name} className="inline-flex items-center gap-1.5 text-foreground/90">
                <span
                  className="size-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: GITHUB_LANGUAGE_COLORS[lang.name] || "var(--color-primary)",
                  }}
                />
                <span>{lang.name}</span>
                <span className="text-muted-foreground">{lang.percent}%</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Single Clean Hairline Footer Matching LeetCodeSummaryCard */}
      <div className="mt-4 pt-3 border-t border-border/70 flex items-center justify-between gap-2 text-xs font-mono text-muted-foreground">
        <span className="truncate">Top {displayedLangs.length} Languages</span>

        <div className="flex items-center gap-3 text-[11px] shrink-0">
          <span>
            Streak <strong className="text-emerald-600 dark:text-emerald-400">{maxStreak}d</strong>
          </span>
          <span className="opacity-40">•</span>
          <span>
            Active <strong className="text-foreground">{activeDays}d</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
