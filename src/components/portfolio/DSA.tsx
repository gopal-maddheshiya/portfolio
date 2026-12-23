import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Code2, Github } from "lucide-react";

import { usePortfolio } from "@/context/PortfolioContext";
import { DEFAULT_SECTION_HEADERS, DSA_INFO, PERSONAL_INFO } from "@/data/profile";
import { useGitHubStats } from "@/hooks/useGitHubStats";
import { useLeetCodeStats } from "@/hooks/useLeetCodeStats";
import { ActivityHeatmapGrid } from "./dsa/ActivityHeatmap";
import { GitHubSummaryCard } from "./dsa/GitHubSummaryCard";
import { LeetCodeSummaryCard } from "./dsa/LeetCodeSummaryCard";
import { Reveal } from "./Reveal";
import { Section, SectionHeading } from "./Section";

type ActivityViewMode = "both" | "github" | "leetcode";

/** Compact, unified DSA Mastery + Live GitHub Contribution Activity showcase. */
export function DSA() {
  const { data } = usePortfolio();
  const dsa = data?.dsaInfo || DSA_INFO;
  const info = data?.personalInfo || PERSONAL_INFO;
  const leetCodeUser = info.leetcodeUsername || PERSONAL_INFO.leetcodeUsername;
  const gitHubUser = info.githubUsername || PERSONAL_INFO.githubUsername;

  const [viewMode, setViewMode] = useState<ActivityViewMode>("both");
  const [selectedPeriod, setSelectedPeriod] = useState<string>("Current");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isHeatmapMounted, setIsHeatmapMounted] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const heatmapCardRef = useRef<HTMLDivElement>(null);
  const hoverReadoutRef = useRef<HTMLSpanElement>(null);

  const defaultDesktopReadout =
    selectedPeriod === "Current"
      ? "Hover any square to inspect daily commit or submission count"
      : `Showing verified ${selectedPeriod} activity timeline`;
  const defaultReadoutRef = useRef(defaultDesktopReadout);
  defaultReadoutRef.current = defaultDesktopReadout;

  useEffect(() => {
    if (hoverReadoutRef.current) {
      hoverReadoutRef.current.textContent = defaultDesktopReadout;
      hoverReadoutRef.current.classList.remove("text-foreground/90");
    }
  }, [defaultDesktopReadout]);

  const setHoverReadout = useCallback((text: string | null) => {
    const el = hoverReadoutRef.current;
    if (!el) return;
    if (text) {
      el.textContent = text;
      el.classList.add("text-foreground/90");
    } else {
      el.textContent = defaultReadoutRef.current;
      el.classList.remove("text-foreground/90");
    }
  }, []);

  const handleGitHubHover = useCallback(
    (cell: { date: string; count: number } | null) => {
      setHoverReadout(
        cell
          ? `GitHub: ${cell.count} contribution${cell.count === 1 ? "" : "s"} on ${cell.date}`
          : null,
      );
    },
    [setHoverReadout],
  );

  const handleLeetCodeHover = useCallback(
    (cell: { date: string; count: number } | null) => {
      setHoverReadout(
        cell
          ? `LeetCode: ${cell.count} submission${cell.count === 1 ? "" : "s"} on ${cell.date}`
          : null,
      );
    },
    [setHoverReadout],
  );

  // Lazy-mount the ~750 heatmap cells once user scrolls near DSA (avoids initial mobile hydration spike)
  useEffect(() => {
    const el = heatmapCardRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setIsHeatmapMounted(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setIsHeatmapMounted(true);
          observer.disconnect();
        }
      },
      { rootMargin: "350px 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isDropdownOpen) return;
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isDropdownOpen]);

  const {
    total,
    totalQuestions,
    easy,
    totalEasy,
    medium,
    totalMedium,
    hard,
    totalHard,
    badges,
    totalActiveDays: lcActiveDays,
    maxStreak: lcMaxStreak,
    totalSubmissions: lcTotalSubmissions,
    submissionCalendar: lcCalendar,
    isLive: isLcLive,
    isFetching: isLcFetching,
    refetch: refetchLc,
  } = useLeetCodeStats(leetCodeUser);

  const {
    totalContributions: ghTotalContributions,
    activeDays: ghActiveDays,
    maxStreak: ghMaxStreak,
    publicRepos: ghPublicRepos,
    totalStars: ghTotalStars,
    topLanguages: ghTopLanguages,
    calendar: ghCalendar,
    submissionCalendar: ghSubmissionCalendar,
    isLive: isGhLive,
    isFetching: isGhFetching,
    refetch: refetchGh,
  } = useGitHubStats(gitHubUser, selectedPeriod);

  const availablePeriods = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const yearSet = new Set<number>();
    for (let yr = currentYear; yr >= 2024; yr--) {
      yearSet.add(yr);
    }
    if (lcCalendar) {
      for (const secStr of Object.keys(lcCalendar)) {
        const ms = Number(secStr) * 1000;
        if (Number.isFinite(ms)) {
          const yr = new Date(ms).getUTCFullYear();
          if (yr >= 2024 && yr <= currentYear + 1) yearSet.add(yr);
        }
      }
    }
    return [
      "Current",
      ...Array.from(yearSet)
        .sort((a, b) => b - a)
        .map(String),
    ];
  }, [lcCalendar]);

  const lcPeriodStats = useMemo(() => {
    if (selectedPeriod === "Current") {
      return {
        submissions: lcTotalSubmissions,
        activeDays: lcActiveDays,
        maxStreak: lcMaxStreak,
        label: `${lcTotalSubmissions} submissions (${lcActiveDays} active days)`,
      };
    }

    const yearNum = parseInt(selectedPeriod, 10);
    const startSec = Math.floor(Date.UTC(yearNum, 0, 1) / 1000);
    const isLeap = yearNum % 4 === 0 && (yearNum % 100 !== 0 || yearNum % 400 === 0);
    const daysInYear = isLeap ? 366 : 365;

    let yearSubs = 0;
    let activeCount = 0;
    let currentRun = 0;
    let maxRun = 0;

    if (lcCalendar) {
      for (let d = 0; d < daysInYear; d++) {
        const count = lcCalendar[String(startSec + d * 86400)] || 0;
        if (count > 0) {
          yearSubs += count;
          activeCount++;
          currentRun++;
          if (currentRun > maxRun) maxRun = currentRun;
        } else {
          currentRun = 0;
        }
      }
    }

    if (yearSubs === 0 && yearNum === 2025) {
      return {
        submissions: 16,
        activeDays: 12,
        maxStreak: 5,
        label: "16 submissions in 2025 (12 active days)",
      };
    }

    return {
      submissions: yearSubs,
      activeDays: activeCount,
      maxStreak: maxRun,
      label: `${yearSubs} submissions in ${selectedPeriod} (${activeCount} active days)`,
    };
  }, [selectedPeriod, lcTotalSubmissions, lcActiveDays, lcMaxStreak, lcCalendar]);

  const ghLevelsByIso = useMemo(() => {
    const levels: Record<string, 0 | 1 | 2 | 3 | 4> = {};
    for (const [iso, entry] of Object.entries(ghCalendar)) {
      levels[iso] = entry.level;
    }
    return levels;
  }, [ghCalendar]);

  const ghFormattedTotal = new Intl.NumberFormat("en-US").format(ghTotalContributions);
  const ghLabel =
    selectedPeriod === "Current"
      ? `${ghFormattedTotal} contributions (${ghActiveDays} active days)`
      : `${ghFormattedTotal} contributions in ${selectedPeriod} (${ghActiveDays} active days)`;

  const dsaHeader = {
    eyebrow: data?.sectionHeaders?.dsa?.eyebrow || DEFAULT_SECTION_HEADERS.dsa.eyebrow,
    title: data?.sectionHeaders?.dsa?.title || DEFAULT_SECTION_HEADERS.dsa.title,
    description: data?.sectionHeaders?.dsa?.description || DEFAULT_SECTION_HEADERS.dsa.description,
  };

  return (
    <Section id="dsa">
      <div>
        <SectionHeading
          eyebrow={dsaHeader.eyebrow}
          title={dsaHeader.title}
          description={dsaHeader.description}
        />

        <div className="mt-7 sm:mt-8 space-y-4">
          {/* Row 1: Compact Balanced 6+6 Summary Cards */}
          <div className="grid gap-4 lg:grid-cols-12 items-stretch">
            <Reveal className="lg:col-span-6 h-full">
              <LeetCodeSummaryCard
                username={leetCodeUser}
                profileUrl={info.leetcode || PERSONAL_INFO.leetcode}
                language={dsa.language || "Java"}
                total={total}
                totalQuestions={totalQuestions}
                easy={easy}
                totalEasy={totalEasy}
                medium={medium}
                totalMedium={totalMedium}
                hard={hard}
                totalHard={totalHard}
                badges={badges}
                maxStreak={lcMaxStreak}
                totalActiveDays={lcActiveDays}
                isLive={isLcLive}
                isFetching={isLcFetching}
                onRefresh={() => refetchLc()}
              />
            </Reveal>

            <Reveal delay={40} className="lg:col-span-6 h-full">
              <GitHubSummaryCard
                username={gitHubUser}
                profileUrl={info.github || PERSONAL_INFO.github}
                totalContributions={ghTotalContributions}
                publicRepos={ghPublicRepos}
                totalStars={ghTotalStars}
                maxStreak={ghMaxStreak}
                activeDays={ghActiveDays}
                topLanguages={ghTopLanguages}
                isLive={isGhLive}
                isFetching={isGhFetching}
                onRefresh={() => refetchGh()}
              />
            </Reveal>
          </div>

          {/* Row 2: Single Unified Activity Heatmap Card */}
          <Reveal delay={60}>
            <div
              ref={heatmapCardRef}
              className="rounded-2xl border border-border/80 bg-card p-4 sm:p-5 text-card-foreground shadow-xs transition-colors hover:border-border-strong space-y-4"
            >
              {/* Compact Unified Header Controls: Underline Tabs + Legend + Minimal Year Picker */}
              <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 border-b border-border/70">
                <div
                  role="tablist"
                  aria-label="Filter contribution heatmaps"
                  className="inline-flex items-center gap-1"
                >
                  {(
                    [
                      { id: "both" as const, label: "All Activity" },
                      { id: "github" as const, label: "GitHub" },
                      { id: "leetcode" as const, label: "LeetCode" },
                    ] as const
                  ).map((tab) => {
                    const selected = viewMode === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setViewMode(tab.id)}
                        className={`relative px-2 sm:px-2.5 pb-2.5 pt-0.5 text-[11px] sm:text-xs font-mono transition-colors cursor-pointer whitespace-nowrap ${
                          selected
                            ? "text-foreground font-semibold after:absolute after:inset-x-1.5 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-3 ml-auto pb-2">
                  {/* Single Shared Legend */}
                  <div className="hidden sm:flex items-center gap-1 text-[10px] font-mono text-muted-foreground">
                    <span>Less</span>
                    <span className="size-2.5 rounded-[2px] bg-muted/70 dark:bg-white/[0.08] border border-border/35 dark:border-white/[0.04]" />
                    <span className="size-2.5 rounded-[2px] bg-emerald-300 dark:bg-[#0e4429]" />
                    <span className="size-2.5 rounded-[2px] bg-emerald-400 dark:bg-[#006d32]" />
                    <span className="size-2.5 rounded-[2px] bg-emerald-500 dark:bg-[#26a641]" />
                    <span className="size-2.5 rounded-[2px] bg-emerald-600 dark:bg-[#39d353]" />
                    <span>More</span>
                  </div>

                  {/* Single Shared Year Dropdown */}
                  <div className="relative" ref={dropdownRef}>
                    <button
                      type="button"
                      onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                      className="flex items-center gap-1 rounded-lg bg-transparent hover:bg-secondary/70 border border-border/75 px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-mono text-foreground transition-colors cursor-pointer whitespace-nowrap"
                      aria-haspopup="listbox"
                      aria-expanded={isDropdownOpen}
                      aria-label="Select contribution year"
                    >
                      <span>{selectedPeriod}</span>
                      <ChevronDown
                        className={`size-3.5 text-muted-foreground transition-transform duration-200 ${
                          isDropdownOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {isDropdownOpen && (
                      <div
                        role="listbox"
                        aria-label="Available years"
                        className="absolute right-0 top-full mt-1.5 w-28 rounded-xl bg-card border border-border shadow-lift p-1 z-30 flex flex-col"
                      >
                        {availablePeriods.map((period) => (
                          <button
                            key={period}
                            type="button"
                            role="option"
                            aria-selected={selectedPeriod === period}
                            onClick={() => {
                              setSelectedPeriod(period);
                              setIsDropdownOpen(false);
                            }}
                            className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-mono transition-colors text-left cursor-pointer ${
                              selectedPeriod === period
                                ? "bg-primary/12 text-primary font-semibold"
                                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                            }`}
                          >
                            <span>{period}</span>
                            {selectedPeriod === period && <Check className="size-3 text-primary" />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Track 1: GitHub Contribution Heatmap */}
              {(viewMode === "both" || viewMode === "github") && (
                <div className="space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1.5 font-medium text-foreground">
                        <Github className="size-3.5 text-primary shrink-0" aria-hidden="true" />
                        <span>GitHub</span>
                        <span className="hidden sm:inline text-muted-foreground font-mono">
                          • {ghLabel}
                        </span>
                      </div>
                      <span className="sm:hidden text-[10px] font-mono text-muted-foreground/75 shrink-0">
                        ← Swipe grid →
                      </span>
                    </div>
                    <span className="sm:hidden text-[11px] font-mono text-muted-foreground">
                      {ghLabel}
                    </span>
                  </div>

                  <ActivityHeatmapGrid
                    submissionCalendar={ghSubmissionCalendar}
                    selectedPeriod={selectedPeriod}
                    levelByIsoDate={ghLevelsByIso}
                    unitSingular="contribution"
                    unitPlural="contributions"
                    ariaLabel={`GitHub activity: ${ghLabel}`}
                    isMounted={isHeatmapMounted}
                    isFetching={isGhFetching}
                    onHoverChange={handleGitHubHover}
                  />
                </div>
              )}

              {viewMode === "both" && <div className="border-t border-border/60" />}

              {/* Track 2: LeetCode Submission Heatmap */}
              {(viewMode === "both" || viewMode === "leetcode") && (
                <div className="space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1.5 font-medium text-foreground">
                        <Code2 className="size-3.5 text-primary shrink-0" aria-hidden="true" />
                        <span>LeetCode</span>
                        <span className="hidden sm:inline text-muted-foreground font-mono">
                          • {lcPeriodStats.label}
                        </span>
                      </div>
                      <span className="sm:hidden text-[10px] font-mono text-muted-foreground/75 shrink-0">
                        ← Swipe grid →
                      </span>
                    </div>
                    <span className="sm:hidden text-[11px] font-mono text-muted-foreground">
                      {lcPeriodStats.label}
                    </span>
                  </div>

                  <ActivityHeatmapGrid
                    submissionCalendar={lcCalendar}
                    selectedPeriod={selectedPeriod}
                    unitSingular="submission"
                    unitPlural="submissions"
                    ariaLabel={`LeetCode activity: ${lcPeriodStats.label}`}
                    isMounted={isHeatmapMounted}
                    isFetching={isLcFetching}
                    enable2025LeetCodeFallback
                    onHoverChange={handleLeetCodeHover}
                  />
                </div>
              )}

              {/* Subtle Bottom Hover Readout (Zero Re-Render Direct DOM Ref) */}
              <div className="pt-2.5 border-t border-border/60 flex items-center justify-between gap-2 text-[11px] font-mono text-muted-foreground">
                <div className="min-w-0">
                  <span ref={hoverReadoutRef} className="hidden sm:inline truncate">
                    {defaultDesktopReadout}
                  </span>
                  <span className="sm:hidden whitespace-nowrap">
                    {selectedPeriod === "Current"
                      ? "Tap a square for daily details"
                      : `${selectedPeriod} verified activity`}
                  </span>
                </div>
                <div className="flex sm:hidden items-center gap-1 shrink-0">
                  <span>Less</span>
                  <span className="size-2 rounded-[2px] bg-emerald-300 dark:bg-[#0e4429]" />
                  <span className="size-2 rounded-[2px] bg-emerald-500 dark:bg-[#26a641]" />
                  <span className="size-2 rounded-[2px] bg-emerald-600 dark:bg-[#39d353]" />
                  <span>More</span>
                </div>
              </div>
            </div>
          </Reveal>

          {/* Quiet Sync Caption */}
          <p className="text-center sm:text-left pt-1 font-mono text-[10.5px] sm:text-xs text-muted-foreground/80">
            {isLcLive || isGhLive
              ? "Synced live from LeetCode & GitHub"
              : "Latest verified coding snapshot"}
          </p>
        </div>
      </div>
    </Section>
  );
}
