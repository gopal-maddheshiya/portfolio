import {
  ArrowUpRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Code,
  Code2,
  Cpu,
  Database,
  Github,
  Globe,
  GraduationCap,
  Layers,
  Linkedin,
  Star,
  Terminal,
  Trophy,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { usePortfolio } from "@/context/PortfolioContext";
import { DEFAULT_SECTION_HEADERS, PERSONAL_INFO } from "@/data/profile";
import { useGitHubStats } from "@/hooks/useGitHubStats";
import { useLeetCodeStats } from "@/hooks/useLeetCodeStats";
import { Reveal } from "./Reveal";
import { Section, SectionHeading } from "./Section";

type ProfileEntry = {
  name: string;
  handle?: string | undefined;
  description: string;
  url: string;
  stat?: string | undefined;
  Icon: LucideIcon;
};

const CODING_PROFILE_ICONS: Record<string, LucideIcon> = {
  code: Code2,
  terminal: Terminal,
  codechef: Code,
  trophy: Trophy,
  braces: Code,
  cpu: Cpu,
  zap: Zap,
  db: Database,
  award: Award,
  sparkles: Code2,
  grad: GraduationCap,
  globe: Globe,
  layers: Layers,
  book: BookOpen,
  briefcase: Briefcase,
  star: Star,
  check: CheckCircle2,
};

export function Profiles() {
  const { data } = usePortfolio();
  const info = data.personalInfo;
  const codingProfiles = data.codingProfiles || [];
  const { total: leetCodeTotal } = useLeetCodeStats(info.leetcodeUsername);
  const { publicRepos: gitHubReposCount, totalContributions: gitHubContribs } = useGitHubStats(
    info.githubUsername || PERSONAL_INFO.githubUsername,
  );

  const linkedInHandle = info.linkedin?.replace(/\/+$/, "").split("/").pop() || "gopal-maddheshiya";
  const profilesHeader = {
    eyebrow: data.sectionHeaders?.profiles?.eyebrow || DEFAULT_SECTION_HEADERS.profiles.eyebrow,
    title: data.sectionHeaders?.profiles?.title || DEFAULT_SECTION_HEADERS.profiles.title,
    description:
      data.sectionHeaders?.profiles?.description || DEFAULT_SECTION_HEADERS.profiles.description,
  };

  const visibleCodingProfiles = codingProfiles.filter((p) => Boolean(p.url) && !p.hidden);
  const leetCodeProfile = visibleCodingProfiles.find((p) => p.name.toLowerCase() === "leetcode");
  const otherCodingProfiles = visibleCodingProfiles.filter(
    (p) => p.name.toLowerCase() !== "leetcode",
  );

  // Primary Spotlight Pair: GitHub + LeetCode (live stats, no clashing green dot)
  const spotlightProfiles: ProfileEntry[] = [
    {
      name: "GitHub",
      handle: info.githubUsername,
      description: "Production repositories, REST APIs, open-source code, and DSA solutions.",
      url: info.github,
      stat: `${gitHubReposCount} Repos · ${gitHubContribs} Contribs`,
      Icon: Github,
    },
    ...(leetCodeProfile
      ? [
          {
            name: leetCodeProfile.name,
            handle: leetCodeProfile.username || info.leetcodeUsername,
            description: leetCodeProfile.description,
            url: leetCodeProfile.url,
            stat:
              leetCodeTotal > 0
                ? `${leetCodeTotal}+ Solved`
                : leetCodeProfile.highlight || "Java & DSA",
            Icon: CODING_PROFILE_ICONS[leetCodeProfile.icon] || Code2,
          },
        ]
      : []),
  ];

  // Unified Secondary Directory Rows: Other coding platforms + LinkedIn
  const secondaryProfiles: ProfileEntry[] = [
    ...otherCodingProfiles.map((profile) => ({
      name: profile.name,
      handle: profile.username,
      description: profile.description,
      url: profile.url,
      stat: profile.highlight,
      Icon: CODING_PROFILE_ICONS[profile.icon] || Code2,
    })),
    {
      name: "LinkedIn",
      handle: linkedInHandle,
      description: "Engineering updates, hackathon milestones, and direct recruiter network.",
      url: info.linkedin,
      stat: info.universityShort?.split("·")[0]?.trim() || "Professional",
      Icon: Linkedin,
    },
  ];

  return (
    <Section id="profiles">
      <SectionHeading
        eyebrow={profilesHeader.eyebrow}
        title={profilesHeader.title}
        description={profilesHeader.description}
      />

      {/* Primary Pair: GitHub & LeetCode (Flush Top-Bordered Spotlight) */}
      <div
        className={
          spotlightProfiles.length > 1
            ? "mt-6 sm:mt-7 grid gap-x-8 gap-y-5 md:grid-cols-2"
            : "mt-6 sm:mt-7 max-w-2xl"
        }
      >
        {spotlightProfiles.map((profile, index) => (
          <Reveal key={profile.name} delay={index * 45} className="h-full">
            <a
              href={profile.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${profile.name} profile (opens in a new tab)`}
              className="group flex h-full flex-col justify-between border-t-2 border-primary/70 pt-4 pb-4 transition-colors duration-200 hover:border-primary"
            >
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary transition-transform duration-200 group-hover:scale-105">
                    <profile.Icon className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-semibold text-foreground leading-tight truncate group-hover:text-primary transition-colors">
                      {profile.name}
                    </h3>
                    {profile.handle ? (
                      <p className="font-mono text-xs text-muted-foreground truncate mt-0.5">
                        @{profile.handle}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {profile.stat ? (
                    <span className="font-mono text-[11px] sm:text-xs font-medium tabular-nums text-primary whitespace-nowrap">
                      {profile.stat}
                    </span>
                  ) : null}
                  <ArrowUpRight
                    className="size-4 shrink-0 text-muted-foreground/70 transition-[transform,color] duration-200 group-hover:text-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <p className="mt-2.5 text-xs sm:text-[13px] leading-relaxed text-muted-foreground">
                {profile.description}
              </p>
            </a>
          </Reveal>
        ))}
      </div>

      {/* Secondary Directory: Clean 2-Column Hairline Rows (Flush Rail, Zero Redundant CTAs) */}
      {secondaryProfiles.length > 0 ? (
        <ul className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-x-8 border-t border-border/70">
          {secondaryProfiles.map((profile, index) => (
            <li key={profile.name} className="border-b border-border/70">
              <Reveal delay={(index + 2) * 35}>
                <a
                  href={profile.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${profile.name} profile (opens in a new tab)`}
                  className="group flex items-center justify-between gap-3 py-4 transition-colors duration-200"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface/90 dark:bg-surface/60 text-muted-foreground transition-colors duration-200 group-hover:bg-primary/10 group-hover:text-primary">
                      <profile.Icon className="size-4" aria-hidden="true" />
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <h3 className="font-display text-sm sm:text-[15px] font-semibold text-foreground leading-tight group-hover:text-primary transition-colors">
                          {profile.name}
                        </h3>
                        {profile.handle ? (
                          <span className="font-mono text-[11px] text-muted-foreground truncate">
                            @{profile.handle}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground truncate">
                        {profile.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    {profile.stat ? (
                      <span className="hidden sm:inline font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                        {profile.stat}
                      </span>
                    ) : null}
                    <ArrowUpRight
                      className="size-4 text-muted-foreground/65 transition-[transform,color] duration-200 group-hover:text-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </div>
                </a>
              </Reveal>
            </li>
          ))}
        </ul>
      ) : null}
    </Section>
  );
}
