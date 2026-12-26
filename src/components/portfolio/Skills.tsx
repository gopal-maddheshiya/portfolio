import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, FolderGit2, X } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { canHoverFinePointer, prefersReducedMotion } from "@/lib/motion";
import { usePortfolio } from "@/context/PortfolioContext";
import { useScrollEdgeFade } from "@/hooks/useScrollEdgeFade";
import {
  DEFAULT_SECTION_HEADERS,
  PROJECTS,
  SKILL_GROUPS,
  type Project,
  type SkillGroup,
} from "@/data/profile";
import { cn } from "@/lib/utils";
import { Section } from "./Section";
import { resolveTechIcon } from "./skills/TechBrandIcons";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const CORE_TAB = "__core__";

const CORE_PRIORITY_TOKENS = [
  "java",
  "react",
  "typescript",
  "tailwind",
  "node",
  "express",
  "mongo",
  "supabase",
];

/** Concise label helper for horizontal tab bar while supporting custom Admin category names. */
function getShortTabLabel(title: string): string {
  const lower = title.toLowerCase();
  if (lower.includes("programming") && lower.includes("dsa")) return "Java & DSA";
  if (lower.includes("frontend")) return "Frontend";
  if (lower.includes("backend")) return "Backend";
  if (lower.includes("database")) return "Cloud & DB";
  if (lower.includes("developer tools")) return "Tools";
  if (lower.includes("cs fundamentals")) return "CS Core";
  return title;
}

/** Concise 2-word role descriptor per technology so every card shares balanced rhythm. */
function getSkillSubtitle(skillName: string, fallbackCategory: string): string {
  const lower = skillName.toLowerCase();
  if (lower.includes("java") && !lower.includes("javascript")) return "OOP & Core";
  if (lower.includes("react")) return "UI · v19";
  if (lower.includes("typescript")) return "Strict Types";
  if (lower.includes("javascript")) return "ES6+ · Async";
  if (lower.includes("tailwind")) return "Design System";
  if (lower.includes("html")) return "Semantic Web";
  if (lower.includes("node")) return "Async Runtime";
  if (lower.includes("express")) return "REST Routing";
  if (lower.includes("rest")) return "HTTP · JSON";
  if (lower.includes("jwt")) return "Token Security";
  if (lower.includes("postman")) return "API Testing";
  if (lower.includes("mongo")) return "NoSQL · Atlas";
  if (lower.includes("mongoose")) return "Schema ODM";
  if (lower.includes("supabase")) return "Postgres · RLS";
  if (lower.includes("postgres")) return "Relational SQL";
  if (lower.includes("mysql")) return "ACID SQL";
  if (lower.includes("data structure")) return "Trees · Graphs";
  if (lower.includes("algorithm")) return "DP · Greedy";
  if (lower.includes("complexity")) return "Big-O Tuning";
  if (lower.includes("oop")) return "System Design";
  if (lower.includes("dbms")) return "Normalization";
  if (lower.includes("operating")) return "OS · Threads";
  if (lower.includes("network")) return "TCP/IP · HTTP";
  if (lower.includes("git") && !lower.includes("github")) return "Version Control";
  if (lower.includes("github")) return "Repos & CI";
  if (lower.includes("vercel")) return "Edge Deploy";
  if (lower.includes("render")) return "Cloud Host";
  if (lower.includes("leetcode")) return "DSA Arena";
  if (lower.includes("vs code")) return "Code Editor";
  if (lower.includes("intellij")) return "Java IDE";
  return getShortTabLabel(fallbackCategory);
}

/** Loose token matching between a skill name and a project's declared technology tags. */
function doesSkillMatchTech(skill: string, projectTech: string): boolean {
  const normalize = (val: string) =>
    val
      .toLowerCase()
      .replace(/\.js|\(es6\+\)|\(oop\)|\(dbms\)|atlas|odm|api testing|concepts/gi, "")
      .replace(/[^a-z0-9]/g, " ")
      .trim();

  const s = normalize(skill);
  const p = normalize(projectTech);
  if (!s || !p) return false;

  if (s === "java" && p.includes("javascript")) return false;
  if (s.includes("javascript") && p === "java") return false;

  const sTokens = s.split(/\s+/).filter((t) => t.length >= 2);
  return sTokens.some((token) => p.includes(token)) || p.includes(s);
}

function getMatchingProjects(skillNames: string[], projects: Project[]): Project[] {
  if (!skillNames.length || !projects.length) return [];
  return projects.filter((project) =>
    project.technologies.some((tech) =>
      skillNames.some((skill) => doesSkillMatchTech(skill, tech)),
    ),
  );
}

/** Choose symmetric grid columns by item count to avoid orphan gaps. */
function getSymmetricGridClasses(count: number): string {
  if (count === 5) return "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5";
  if (count === 3) return "grid-cols-2 sm:grid-cols-3";
  return "grid-cols-2 md:grid-cols-4";
}

interface CardItem {
  name: string;
  category: string;
}

/** Unique animated showcase card: conic aurora border trace, subtle desktop 3D tilt, and pointer spotlight. */
function AnimatedSkillCard({
  item,
  isSelected,
  spanFullOnLastOddMobile,
  onSelect,
}: {
  item: CardItem;
  isSelected: boolean;
  spanFullOnLastOddMobile: boolean;
  onSelect: () => void;
}) {
  const cardRef = useRef<HTMLButtonElement>(null);
  const quickRotXRef = useRef<gsap.QuickToFunc | null>(null);
  const quickRotYRef = useRef<gsap.QuickToFunc | null>(null);
  const quickYRef = useRef<gsap.QuickToFunc | null>(null);
  const { Icon, toneClass } = resolveTechIcon(item.name);
  const subtitle = getSkillSubtitle(item.name, item.category);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || !canHoverFinePointer()) return;

    const ctx = gsap.context(() => {
      gsap.set(el, { transformPerspective: 650 });
      quickRotXRef.current = gsap.quickTo(el, "rotationX", { duration: 0.25, ease: "power2.out" });
      quickRotYRef.current = gsap.quickTo(el, "rotationY", { duration: 0.25, ease: "power2.out" });
      quickYRef.current = gsap.quickTo(el, "y", { duration: 0.25, ease: "power2.out" });
    }, cardRef);

    return () => {
      quickRotXRef.current = null;
      quickRotYRef.current = null;
      quickYRef.current = null;
      ctx.revert();
    };
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    const el = cardRef.current;
    if (
      !el ||
      !quickRotXRef.current ||
      !quickRotYRef.current ||
      !quickYRef.current ||
      !canHoverFinePointer()
    ) {
      return;
    }

    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rotateY = (x / rect.width - 0.5) * 8;
    const rotateX = (y / rect.height - 0.5) * -8;

    el.style.setProperty("--spot-x", `${x}px`);
    el.style.setProperty("--spot-y", `${y}px`);
    quickRotXRef.current(rotateX);
    quickRotYRef.current(rotateY);
    quickYRef.current(-2);
  }, []);

  const handlePointerLeave = useCallback(() => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty("--spot-x", "-300px");
    el.style.setProperty("--spot-y", "-300px");
    if (canHoverFinePointer()) {
      quickRotXRef.current?.(0);
      quickRotYRef.current?.(0);
      quickYRef.current?.(0);
    }
  }, []);

  return (
    <div className={cn("skill-card-item h-full", spanFullOnLastOddMobile && "max-sm:col-span-2")}>
      <button
        ref={cardRef}
        type="button"
        onClick={onSelect}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        aria-pressed={isSelected}
        data-active={isSelected}
        title={item.name}
        className={cn(
          "group flex h-full w-full items-center gap-3 border-b px-2.5 py-2.5 sm:px-3 sm:py-3 text-left transition-[background-color,border-color,box-shadow] duration-200 cursor-pointer active:scale-[0.98]",
          "focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2",
          isSelected
            ? "rounded-lg border-primary/70 bg-primary/10 dark:bg-primary/14 shadow-2xs"
            : "rounded-t-lg border-border/75 bg-transparent hover:border-primary/45 hover:bg-surface/75 dark:hover:bg-surface/45",
        )}
        style={{
          backgroundImage:
            "radial-gradient(200px circle at var(--spot-x, -300px) var(--spot-y, -300px), color-mix(in oklch, var(--color-primary) 8%, transparent), transparent 72%)",
        }}
      >
        <span
          className={cn(
            "flex size-8 sm:size-9 shrink-0 items-center justify-center rounded-full bg-surface/85 dark:bg-surface/55 transition-transform duration-200 group-hover:scale-105",
            toneClass,
          )}
        >
          <Icon className="size-4.5 sm:size-5" aria-hidden="true" />
        </span>

        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-[13px] sm:text-sm font-semibold text-foreground leading-snug">
            {item.name}
          </span>
          <span className="block truncate font-mono text-[10.5px] sm:text-[11px] text-muted-foreground mt-0.5">
            {subtitle}
          </span>
        </span>
      </button>
    </div>
  );
}

export function Skills() {
  const { data } = usePortfolio();
  const skillGroups: SkillGroup[] = Array.isArray(data.skillGroups)
    ? data.skillGroups
    : SKILL_GROUPS;
  const projects: Project[] = Array.isArray(data.projects) ? data.projects : PROJECTS;

  const [activeTab, setActiveTab] = useState<string>(CORE_TAB);
  const [selectedSkill, setSelectedSkill] = useState<string | null>(null);

  const sectionRef = useRef<HTMLElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const tabsScrollRef = useScrollEdgeFade<HTMLDivElement>();
  const prevTabRef = useRef<string>(CORE_TAB);

  // Build balanced up-to-8-card Core Stack dynamically from Admin pins, Primary categories, or canonical tokens
  const coreCards: CardItem[] = useMemo(() => {
    const primaryItems: CardItem[] = [];
    const allItems: CardItem[] = [];
    skillGroups.forEach((group) => {
      (group.skills || []).forEach((name) => {
        const entry = { name, category: group.title };
        allItems.push(entry);
        if (group.primary) primaryItems.push(entry);
      });
    });

    const picked: CardItem[] = [];
    const seen = new Set<string>();

    const adminFeatured = (data.featuredSkills || []).map((s) => s.trim()).filter(Boolean);
    adminFeatured.slice(0, 8).forEach((skillName) => {
      const lower = skillName.toLowerCase();
      if (seen.has(lower)) return;
      seen.add(lower);
      const matched = allItems.find((item) => item.name.toLowerCase() === lower);
      picked.push(matched || { name: skillName, category: "Core Stack" });
    });

    const searchPools = primaryItems.length > 0 ? [primaryItems, allItems] : [allItems];

    if (picked.length < 8) {
      CORE_PRIORITY_TOKENS.forEach((token) => {
        if (picked.length >= 8) return;
        for (const pool of searchPools) {
          const match = pool.find((item) => {
            const lower = item.name.toLowerCase();
            if (token === "java" && lower.includes("javascript")) return false;
            return lower.includes(token) && !seen.has(lower);
          });
          if (match) {
            seen.add(match.name.toLowerCase());
            picked.push(match);
            break;
          }
        }
      });
    }

    if (picked.length < 8) {
      for (const pool of searchPools) {
        for (const candidate of pool) {
          if (picked.length >= 8) break;
          if (!seen.has(candidate.name.toLowerCase())) {
            seen.add(candidate.name.toLowerCase());
            picked.push(candidate);
          }
        }
      }
    }

    return picked.slice(0, 8);
  }, [skillGroups, data.featuredSkills]);

  const activeCategoryGroup = useMemo(() => {
    if (activeTab === CORE_TAB) return null;
    return skillGroups.find((g) => g.title === activeTab) || null;
  }, [activeTab, skillGroups]);

  const resolvedActiveTab = activeTab === CORE_TAB || activeCategoryGroup ? activeTab : CORE_TAB;

  const visibleCards: CardItem[] = useMemo(() => {
    if (resolvedActiveTab === CORE_TAB) return coreCards;
    if (!activeCategoryGroup) return coreCards;
    return (activeCategoryGroup.skills || []).map((name) => ({
      name,
      category: activeCategoryGroup.title,
    }));
  }, [resolvedActiveTab, coreCards, activeCategoryGroup]);

  const footerProjects = useMemo(() => {
    if (!selectedSkill) return [];
    return getMatchingProjects([selectedSkill], projects);
  }, [selectedSkill, projects]);

  const handleToggleSkill = useCallback((skillName: string) => {
    setSelectedSkill((prev) => (prev === skillName ? null : skillName));
  }, []);

  const handleTabSelect = useCallback((tabId: string, index: number) => {
    setActiveTab(tabId);
    setSelectedSkill(null);
    tabRefs.current[index]?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "nearest",
    });
  }, []);

  const tabIds = useMemo(() => [CORE_TAB, ...skillGroups.map((g) => g.title)], [skillGroups]);

  const handleTabKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
      let nextIndex: number | null = null;
      if (e.key === "ArrowRight") nextIndex = (currentIndex + 1) % tabIds.length;
      else if (e.key === "ArrowLeft")
        nextIndex = (currentIndex - 1 + tabIds.length) % tabIds.length;
      else if (e.key === "Home") nextIndex = 0;
      else if (e.key === "End") nextIndex = tabIds.length - 1;

      if (nextIndex !== null) {
        e.preventDefault();
        const targetId = tabIds[nextIndex];
        if (targetId) {
          handleTabSelect(targetId, nextIndex);
          tabRefs.current[nextIndex]?.focus();
        }
      }
    },
    [tabIds, handleTabSelect],
  );

  // Initial GSAP ScrollTrigger entrance (once on scroll into view; StrictMode safe)
  useEffect(() => {
    if (!gridRef.current || !sectionRef.current || prefersReducedMotion()) return;

    const cards = gridRef.current.querySelectorAll(".skill-card-item");
    if (!cards.length) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        cards,
        { opacity: 0, y: 16, scale: 0.97 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.45,
          stagger: 0.04,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 88%",
            once: true,
          },
        },
      );
    }, sectionRef);

    return () => {
      ctx.revert();
    };
  }, []);

  // Staggered card reveal only when activeTab changes interactively (StrictMode-safe)
  useEffect(() => {
    if (prevTabRef.current === resolvedActiveTab) return;
    prevTabRef.current = resolvedActiveTab;
    if (!gridRef.current || prefersReducedMotion()) return;

    const cards = gridRef.current.querySelectorAll(".skill-card-item");
    if (!cards.length) return;

    const tween = gsap.fromTo(
      cards,
      { opacity: 0, y: 10, scale: 0.97 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.3,
        stagger: 0.032,
        ease: "power2.out",
        clearProps: "transform,opacity",
      },
    );

    return () => {
      tween.kill();
    };
  }, [resolvedActiveTab]);

  const activeTabDomId =
    resolvedActiveTab === CORE_TAB
      ? "skills-tab-core"
      : `skills-tab-${Math.max(
          0,
          skillGroups.findIndex((g) => g.title === resolvedActiveTab),
        )}`;

  const sectionHeader = {
    eyebrow: data.sectionHeaders?.skills?.eyebrow || DEFAULT_SECTION_HEADERS.skills.eyebrow,
    title: data.sectionHeaders?.skills?.title || "Skills & Core Stack",
    description: data.sectionHeaders?.skills?.description || "",
  };

  return (
    <Section id="skills" ref={sectionRef} className="py-10 sm:py-14 lg:py-16">
      {/* ── Ultra-Clean Compact Header + Inline Tabs ── */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
            {sectionHeader.eyebrow}
          </p>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            {sectionHeader.title}
          </h2>
          {sectionHeader.description ? (
            <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground max-w-xl">
              {sectionHeader.description}
            </p>
          ) : null}
        </div>

        {/* Accessible Scrollable Domain Switcher */}
        <div className="border-b border-border/80 lg:border-none max-w-full">
          <div
            ref={tabsScrollRef}
            className="skills-edge-mask overflow-x-auto py-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <div
              role="tablist"
              aria-label="Filter skills by engineering category"
              className="skills-tablist inline-flex min-w-max items-center gap-1 pr-6 md:pr-0 pb-1.5"
            >
              <button
                ref={(el) => {
                  tabRefs.current[0] = el;
                }}
                type="button"
                role="tab"
                id="skills-tab-core"
                aria-selected={resolvedActiveTab === CORE_TAB}
                tabIndex={resolvedActiveTab === CORE_TAB ? 0 : -1}
                onClick={() => handleTabSelect(CORE_TAB, 0)}
                onKeyDown={(e) => handleTabKeyDown(e, 0)}
                className={cn(
                  "skills-tab-item shrink-0 rounded-lg px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer",
                  resolvedActiveTab === CORE_TAB
                    ? "text-foreground font-semibold"
                    : "text-muted-foreground hover:text-foreground hover:bg-card/60",
                )}
              >
                Core Stack
              </button>

              {skillGroups.map((group, idx) => {
                const tabIndex = idx + 1;
                const isSelected = resolvedActiveTab === group.title;
                return (
                  <button
                    key={`${group.title}-${idx}`}
                    ref={(el) => {
                      tabRefs.current[tabIndex] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`skills-tab-${idx}`}
                    aria-selected={isSelected}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => handleTabSelect(group.title, tabIndex)}
                    onKeyDown={(e) => handleTabKeyDown(e, tabIndex)}
                    className={cn(
                      "skills-tab-item shrink-0 rounded-lg px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer",
                      isSelected
                        ? "text-foreground font-semibold"
                        : "text-muted-foreground hover:text-foreground hover:bg-card/60",
                    )}
                  >
                    {getShortTabLabel(group.title)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ── Compact Open Grid (Tightly Grouped, Clear Column Separation) ── */}
      <div
        ref={gridRef}
        role="tabpanel"
        aria-labelledby={activeTabDomId}
        className={cn(
          "mt-5 grid gap-x-3.5 gap-y-2 sm:gap-x-5 sm:gap-y-2.5",
          getSymmetricGridClasses(visibleCards.length),
        )}
      >
        {visibleCards.length === 0 ? (
          <p className="col-span-full py-6 text-center font-mono text-xs text-muted-foreground">
            No skills added in this category yet.
          </p>
        ) : (
          visibleCards.map((item, index) => {
            const isLastOddMobile =
              visibleCards.length % 2 === 1 && index === visibleCards.length - 1;
            return (
              <AnimatedSkillCard
                key={`${item.category}-${item.name}-${index}`}
                item={item}
                isSelected={selectedSkill === item.name}
                spanFullOnLastOddMobile={isLastOddMobile}
                onSelect={() => handleToggleSkill(item.name)}
              />
            );
          })
        )}
      </div>

      {/* ── Minimal Contextual Project Evidence Strip (links appear only after selecting a skill) ── */}
      <div className="mt-5 pt-3.5 border-t border-border/55 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
          {selectedSkill ? (
            <>
              <span className="text-foreground font-medium">
                {footerProjects.length > 0
                  ? `Used in (${selectedSkill}):`
                  : `${selectedSkill} — Core Engineering Foundation`}
              </span>
              <button
                type="button"
                onClick={() => setSelectedSkill(null)}
                aria-label="Clear selected skill"
                className="inline-flex items-center gap-1 font-mono text-[11px] text-primary hover:underline cursor-pointer"
              >
                <X className="size-3" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </>
          ) : (
            <span>Tap a skill to see related projects</span>
          )}
        </div>

        {selectedSkill ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            {footerProjects.length > 0 ? (
              footerProjects.slice(0, 3).map((proj, idx) => (
                <span key={proj.title} className="inline-flex items-center gap-3">
                  {idx > 0 ? (
                    <span
                      aria-hidden="true"
                      className="text-muted-foreground/35 font-mono text-[10px]"
                    >
                      &middot;
                    </span>
                  ) : null}
                  <a
                    href={proj.liveUrl || proj.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-foreground hover:text-primary hover:underline underline-offset-4 transition-colors"
                  >
                    <FolderGit2 className="size-3 shrink-0 text-primary" aria-hidden="true" />
                    <span>{proj.title.split("—")[0]?.trim()}</span>
                    <ExternalLink
                      className="size-2.5 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </a>
                </span>
              ))
            ) : (
              <span className="font-mono text-[11px] text-muted-foreground">
                Applied across coursework &amp; engineering architecture
              </span>
            )}
          </div>
        ) : null}
      </div>
    </Section>
  );
}
